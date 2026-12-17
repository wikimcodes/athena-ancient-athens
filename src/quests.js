import {state,demo} from './session.js'
// A completed step is an event in the world. Reopening field notes cannot
// deliver an item. Replaying a discovery still works for returning visitors.
export const quests=[
 {name:'Water for the potter',reward:'A potter’s mark',
  brief:'Damon needs water to work his clay. Two shoppers know which jar to use.',
  steps:[
   ['talk0',18,'Listen to the shoppers','Follow all three lines of the conversation.'],
   ['solvePots',7,'Choose a water jar','Inspect the painted jars and choose a vessel for the fountain.'],
   ['fill',10,'Fill your hydria','Inspect the fountain, then fill the empty jar.','Fill the hydria'],
   ['give',16,'Bring water to Damon','Select the potter at his wheel and offer him the water.','Give Damon the water']],
  ending:'Damon wets his hands and draws the clay upward. You used the hydria’s side handles to lift it and the third to pour.'},
 {name:'A robe for Athena',reward:'A woven border',
  brief:'Trace the path of a festival robe from the weavers’ conversation to the procession.',
  steps:[
   ['talk2',20,'Find the weavers','Follow the conversation about keeping threads straight.'],
   ['solveLoom',13,'Set the loom','Inspect the hanging threads and identify the weighted ones.'],
   ['solveRoad',4,'Join the procession','Inspect the sloping road and choose the offering.']],
  ending:'The peplos is ready for the procession. The weights on the loom held the warp taut while the weft crossed it.'},
 {name:'A name in clay',reward:'A painted potsherd',
  brief:'A broken pot can become a ballot. Find out how the people of Athens made a decision about exile.',
  steps:[
   ['talk1',19,'Listen under the colonnade','Follow the exchange about a broken pot.'],
   ['solveShards',14,'Examine the voting table','Inspect the potsherds and identify who could vote.'],
   ['report',15,'Visit the Painted Stoa','Inspect the colonnade and record what you learned.','Record the story']],
  ending:'You traced a potsherd from household waste to a vote. Public decisions affected many people who had no right to cast a ballot.'}
]
export const bonus=40
const key='athena.journeys.v1'
const initial={selected:0,steps:quests.map(()=>0),guided:demo}
export const progress=JSON.parse(state[key]||'null')||initial
const save=()=>{state[key]=JSON.stringify(progress)}
export const completed=i=>progress.steps[i]===quests[i].steps.length
export const earned=()=>quests.filter((_,i)=>completed(i)).length
export const goal=()=>quests[progress.selected].steps[progress.steps[progress.selected]]
export function select(i,guided=true){
 progress.selected=i;progress.guided=guided;save()
}
export function record(event){
 const i=progress.selected
 if(goal()?.[0]!==event)return false
 progress.steps[i]++
 progress.guided=!completed(i)
 save()
 return true
}
