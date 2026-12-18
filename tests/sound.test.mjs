import test from 'node:test'
import assert from 'node:assert/strict'
import {district,strides} from '../src/sound.js'

test('the Agora, the hill and the aerial view have distinct mixes',()=>{
 const market=district(10,-76,false)
 const high=district(7,20,false)
 assert.ok(high.wind>market.wind&&high.echo>market.echo)
 assert.equal(high.crowd,0)
 assert.ok(market.crowd>district(10,-76,true).crowd)
 assert.ok(market.crowd>district(32,-76,false).crowd)
 assert.equal(district(10,-42,false).grit,true)
 assert.equal(market.grit,false)
 assert.equal(high.grit,false)
})

test('only displacement on foot triggers steps, irrespective of frame rate',()=>{
 for(const fps of [20,30,60,90]){
  const step=strides()
  assert.equal(step(0,0,false),false)
  let count=0
  for(let i=1;i<=fps*3;i++)if(step(i*4.8/fps,0,false))count++
  assert.equal(count,8)
  assert.equal(step(10,-76,false),false)
  assert.equal(step(10,-76,false),false)
  assert.equal(step(10,-76.1,false),true)
  assert.equal(step(10,-76.2,true),false)
  assert.equal(step(10,-76.3,false),false)
 }
})
