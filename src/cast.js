import * as T from './three.module.js'

// Decode the eight single-draw, skinned meshes written by tools/citizens.py.
// Skin weights are exact multiples of 1/255. Derive the last to keep the sum 1.
export function decodeCast(buffer){
 const data=new DataView(buffer)
 if(data.getUint32(0)!==0x41544331)throw new Error('Unsupported character file')
 let offset=4
 const models=[]
 while(offset<data.byteLength){
  const count=data.getUint32(offset,true),indices=data.getUint32(offset+4,true)
  offset+=8
  const p=new Float32Array(3*count),uv=new Float32Array(2*count)
  const region=new Uint8Array(count),bones=new Uint8Array(4*count),weights=new Uint8Array(4*count)
  for(let i=0;i<count;i++,offset+=18){
   for(let j=0;j<3;j++)p[i*3+j]=data.getInt16(offset+2*j,true)/16384
   for(let j=0;j<2;j++)uv[i*2+j]=data.getInt16(offset+6+2*j,true)/4096
   region[i]=data.getUint8(offset+10)
   for(let j=0;j<4;j++)bones[i*4+j]=data.getUint8(offset+11+j)
   let remainder=255
   for(let j=0;j<3;j++){
    const w=data.getUint8(offset+15+j)
    weights[i*4+j]=w;remainder-=w
   }
   weights[i*4+3]=remainder
  }
  const g=new T.BufferGeometry()
  g.setIndex(new T.BufferAttribute(new Uint16Array(buffer,offset,indices),1))
  offset+=indices*2
  g.setAttribute('position',new T.BufferAttribute(p,3))
  g.setAttribute('uv',new T.BufferAttribute(uv,2))
  g.setAttribute('region',new T.BufferAttribute(region,1))
  g.setAttribute('skinWeight',new T.BufferAttribute(weights,4,true))
  g.setAttribute('skinIndex',new T.BufferAttribute(bones,4))
  g.computeVertexNormals()
  models.push(g)
 }
 if(models.length!==8)throw new Error('Incomplete character file')
 return models
}
