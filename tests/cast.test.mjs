import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../src/three.module.js'
import {decodeCast} from '../src/cast.js'

const read=name=>readFileSync(new URL('../src/'+name,import.meta.url))
const {names,parents,bind,frames}=JSON.parse(read('rig.json'))
const clips=JSON.parse(read('work.json'))
const head=names.indexOf('head')
const data=read('cast.bin')
const models=decodeCast(data.buffer.slice(data.byteOffset,data.byteOffset+data.length))

test('every face, ear, hair and beard vertex belongs to the head, with a blended neck below the jaw',()=>{
 assert.equal(models.length,8)
 assert.ok(head>=0)
 for(const g of models){
  const {region,skinIndex,skinWeight,position}=g.attributes
  const parts=new Set(region.array)
  for(const id of [4,5,7,8,9,10,11,12,14])assert.ok(parts.has(id))
  for(let i=0;i<position.count;i++){
   const id=region.getX(i),z=position.getZ(i)
   let total=0,attached=0
   for(let j=0;j<4;j++){
    const joint=skinIndex.getComponent(i,j),weight=skinWeight.getComponent(i,j)
    assert.ok(joint<names.length)
    total+=weight
    if(joint===head)attached+=weight
   }
   assert.ok(Math.abs(total-1)<1e-6)
   if(z>=1.485||id===5||id>=7)assert.equal(attached,1)
  }
  for(const i of g.index.array)assert.ok(i<position.count)
 }
})

test('eye, brow, lip and hair landmarks stay in head space in all sampled walking and work poses',()=>{
 const bones=names.map(()=>new T.Bone())
 const pose=frame=>{
  bones.forEach((bone,i)=>{
   bone.position.fromArray(frame[i])
   bone.quaternion.fromArray(frame[i],3).normalize()
  })
  bones[0].updateMatrixWorld(true)
 }
 bones.forEach((bone,i)=>{if(i)bones[parents[i]].add(bone)})
 pose(bind)
 const skeleton=new T.Skeleton(bones)
 const meshes=models.map(g=>{
  const mesh=new T.SkinnedMesh(g)
  mesh.bind(skeleton,new T.Matrix4())
  const indices=[4,5,7,8,9,10,11,12,14,15].flatMap(id=>{
   const a=g.attributes.region.array
   return [a.indexOf(id),a.lastIndexOf(id)].filter(i=>i>=0&&g.attributes.position.getZ(i)>=1.485)
  })
  return {mesh,indices}
 })
 for(const sequence of [frames,...Object.values(clips)])for(const frame of sequence){
  pose(frame)
  const undo=skeleton.boneInverses[head].clone().invert().multiply(bones[head].matrixWorld.clone().invert())
  for(const {mesh,indices} of meshes)for(const i of indices){
   const atRest=new T.Vector3().fromBufferAttribute(mesh.geometry.attributes.position,i)
   const actual=mesh.applyBoneTransform(i,atRest.clone()).applyMatrix4(undo)
   assert.ok(actual.distanceTo(atRest)<1e-6)
  }
 }
})
