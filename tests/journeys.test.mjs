import test from 'node:test'
import assert from 'node:assert/strict'

globalThis.location={search:'?demo=1'}
globalThis.window={get localStorage(){throw new Error('Demo touched the normal save')}}
const {progress,quests,select,goal,record,earned,bonus}=await import('../src/quests.js')
test('a quest needs each event in order and a duplicate cannot award more points',()=>{
 assert.equal(progress.guided,true)
 assert.equal(record('give'),false)
 assert.equal(record('talk0'),true)
 assert.equal(record('talk0'),false)
 select(1)
 assert.equal(record('talk2'),true)
 select(0)
 assert.equal(goal()[0],'solvePots')
 for(const event of ['solvePots','fill','give'])assert.equal(record(event),true)
 assert.equal(record('give'),false)
 assert.equal(earned(),1)
 select(1)
 assert.equal(goal()[0],'solveLoom')
 for(let i=1;i<quests.length;i++){
  select(i)
  for(const [event] of quests[i].steps.slice(progress.steps[i]))assert.equal(record(event),true)
 }
 assert.equal(earned()*bonus,120)
 assert.equal(goal(),undefined)
})
