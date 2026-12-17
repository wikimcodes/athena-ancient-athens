import * as T from './three.module.js'
export const discoveries={
 Gate:['The Propylaia','Entrance to the Acropolis','This monumental gateway divided the sacred hill from the city below. Imagine the challenge of building a columned entrance on a steep slope. Walk between the columns and follow the road downhill.'],
 Road:['Panathenaic Way','A festival route','During the Panathenaia, a procession crossed the Agora and climbed to Athena’s sanctuary. Participants carried offerings, including a new woven robe. You are walking the route in reverse.'],
 Artemis:['Sanctuary of Artemis','Family life','Near the gateway, families honoured Artemis Brauronia, protector of children and women in childbirth. Women could dedicate garments after a successful birth. This small portico suggests the enclosure.'],
 Market:['The Agora','A public square','The Agora brought traders, officials and passers-by together. A trip for provisions might also bring news of a court case. Explore the striped stalls and the covered colonnade across the square.'],
 Fruit:['The fruit seller','Food & trade','Fresh figs spoiled quickly. Drying them made them easier to store and carry. Grapes, olives and barley were familiar foods in Attica.'],
 Pots:['The potter’s stall','A vessel for every task','An amphora carried supplies, a hydria fetched water and a krater mixed wine and water. Painted pottery gives us clues about work, sport and celebrations.'],
 Cloth:['Woven cloth','Making a garment','Fleece had to be cleaned, spun and woven. A peplos was a large rectangle of cloth folded around the body and pinned at the shoulders.'],
 Stoa:['The Painted Stoa','Art in public','A stoa was a covered colonnade. People could meet here out of the sun and see paintings of both mythical events and historical battles. These wall panels are imagined.'],
 Fountain:['The fountain house','Water for the city','Public fountains supplied households without a convenient well. Water carriers brought hydriai, jars with two handles for lifting and another for pouring.'],
 Home:['A courtyard house','Behind the street wall','Many Athenian homes faced inward. Rooms opened onto a courtyard where people worked, cooked and gathered. The household could include relatives and enslaved people.'],
 Loom:['The loom','Textile workshop','The small weights pull vertical warp threads taut. A weaver passes another thread, the weft, across them, changing which warp threads lie above it.'],
 Shards:['Ostraka','A vote on pottery','In an ostracism vote, male citizens scratched a name onto a potsherd. The result could send a prominent man into exile for ten years. Women, enslaved people and resident foreigners could not vote.'],
 Olive:['The olive grove','Oil & identity','Athenians associated the olive with Athena. Oil lit lamps, flavoured food and was used by athletes. In myth, Athena gave the city an olive tree.'],
 Kiln:['Pottery kiln','Fire & clay','Potters controlled air entering the kiln during firing. Changing the oxygen supply helped create the striking black and red surfaces on Athenian pottery.'],
 Bread:['Bread stall','Grain & baking','Barley cakes and wheat breads were staples. Grinding grain by hand took time. Athens also relied on imported grain brought by sea.']
}
export const tasks={
 Fruit:['Pack a snack for a long voyage.',['Fresh figs','Dried figs'],1,'Drying removes moisture and helps preserve the fruit.'],
 Pots:['Which vessel would you take to the fountain?',['Hydria','Krater'],0,'Its side handles help you lift the full jar.'],
 Loom:['Which threads do the weights hold taut?',['Weft','Warp'],1,'The weft crosses the hanging warp.'],
 Shards:['Who could cast an ostrakon?',['Any resident','An adult male citizen'],1,'Athenian democracy excluded much of the population.'],
 Road:['What did the procession bring to Athena?',['A woven robe','A chariot for racing'],0,'The sacred garment was called a peplos.']
}
export const obstacles=[]
export const height=z=>Math.max(-8,Math.min(0,(z+34)*.25))
export const groves=[]
export function city(scene,parts,rand){
 const groups={},clay=0xbc5634,ivory=0xffe1b6,blue=0x204861,wood=0x874327,gold=0xec9d34,stone=0xdcae81
 function add(n,g,x,y,z,c,rot=0){
 g.rotateX(rot);g.translate(x,y,z);let a=groups[n]??={p:[],c:[]},v=g.attributes.position,col=new T.Color(c)
 for(let i=0;i<(g.index?.count??v.count);i++){let j=g.index?g.index.getX(i):i;a.p.push(v.getX(j),v.getY(j),v.getZ(j));a.c.push(col.r,col.g,col.b)}g.dispose()
 }
 function block(x,z,w,d){obstacles.push([x,z,w/2+.24,d/2+.24])}
 function box(n,x,y,z,w,h,d,c,solid=false){add(n,new T.BoxGeometry(w,h,d),x,y+h/2,z,c);if(solid)block(x,z,w,d)}
 function cyl(n,x,y,z,r,h,c,a=r){add(n,new T.CylinderGeometry(a,r,h,16),x,y+h/2,z,c)}
 function ball(n,x,y,z,w,h,d,c){add(n,new T.IcosahedronGeometry(1,1).scale(w,h,d),x,y,z,c)}
 function col(n,x,y,z,h){
 cyl(n,x,y,z,.29,h-.26,ivory,.218);cyl(n,x,y+h-.3,z,.23,.16,stone,.34);box(n,x,y+h-.14,z,.71,.14,.71,ivory);block(x,z,.53,.53)}
 function roof(n,x,y,z,w,d){
 box(n,x,y,z,w,.38,d,ivory);box(n,x,y+.38,z,w+.13,.12,d+.13,blue)
 box(n,x,y+.5,z,w+.28,.16,d+.28,clay)
 for(let j of [-1,1]){
 for(let i=0;i<w;i+=.42)box(n,x-w/2+i,y+.12,z+j*(d/2+.04),.12,.24,.12,blue)
 for(let k=0;k<7;k++)box(n,x,y+.65+k*.12,z+j*(d/2-k*d/14),w+.35,.135,d/14+.1,k%2?0xb24d2b:0xc46537)
 }
 for(let i=-w/2;i<w/2;i+=.32)box(n,x+i,y+.65,z,.07,.05,d+.3,0xe37c4b)
 }
 function jar(n,x,y,z,k){
 const pts=[[.11,0],[.09,.09],[.22,.34],[.2,.44],[.09,.52],[.09,.61],[.12,.61],[.12,.65],[.08,.65],[.08,.54]].map(([a,b])=>new T.Vector2(a*k,b*k))
 add(n,new T.LatheGeometry(pts,16),x,y,z,clay);cyl(n,x,y+.34*k,z,.222*k,.054*k,blue,.214*k)
 for(let [h,r,d] of [[.09,.094,.018],[.27,.189,.02],[.302,.207,.012],[.425,.205,.012],[.504,.116,.014],[.61,.124,.022]])cyl(n,x,y+h*k,z,r*k,d*k,0x301f22,(r+(h<.34?.009:0))*k)
 for(let i=0;i<14;i++){let a=i*Math.PI/7
 ball(n,x+Math.sin(a)*.222*k,y+.368*k,z+Math.cos(a)*.222*k,.014*k,.016*k,.014*k,0xc69752)}
 for(let i of [-1,1])add(n,new T.TorusGeometry(.102*k,.019*k,5,12),x+.158*i*k,y+.5*k,z,wood)
 }
 box('Road',0,-2.02,-28.45,31,2,12,stone)
 add('Road',new T.BoxGeometry(25,.25,Math.hypot(32,8)),10,-4.124,-50,0xe6bf92,-Math.atan(.25))
 for(let i=0;i<32;i++)for(let side of [-1,1]){
 let z=-34.5-i,x=10+side*11.8
 box('Road',x,height(z)-3,z,1,3.45,1.01,stone)
 if(i%4===0)box('Road',x,height(z)+.4,z,1,.15,1,ivory)
 }
 for(let z of [-29,-33])for(let x of [4,6,8,12,14,16])col('Gate',x,0,z,4.3)
 roof('Gate',10,4.3,-31,13.6,5.4)
 for(let x of [4,16])box('Gate',x,0,-31,.5,4.25,3.9,ivory,true)
 for(let x=-12;x<=-2;x+=2)col('Artemis',x,0,-26,2.9)
 roof('Artemis',-7,2.9,-28,12,5)
 box('Artemis',-7,0,-30,11,3,.35,ivory,true)
 for(let i=0;i<5;i++)box('Artemis',-11+i*2,1,-29.75,1.3,1.65,.08,[blue,clay,gold][i%3])
 box('Market',10,-15,-84,60,7,36,0xe3b789)
 for(let i=0;i<120;i++)box('Market',rand()*56-18,-8,-67-rand()*33,.05+rand()*.14,.008,.07,rand()<.5?stone:0xd5a077)
 for(let i=0;i<16;i++)col('Stoa',-5+i*2,-8,-94,3.65)
 roof('Stoa',10,-4.35,-97,32,7.1)
 box('Stoa',10,-8,-100,32,3.7,.4,ivory,true)
 for(let i=0;i<8;i++){
 let x=-4+i*4;box('Stoa',x,-7.25,-99.75,3.68,2.45,.12,blue)
 for(let j=0;j<5;j++){let a=x-1.34+j*.67;ball('Stoa',a,-6.18,-99.62,.29,.29,.04,clay);ball('Stoa',a,-5.73,-99.62,.13,.15,.04,gold);box('Stoa',a+.24,-6.7,-99.62,.028,1.55,.05,gold)}
 }
 for(let [n,x,z,c] of [['Fruit',6.85,-73,clay],['Pots',13.15,-73,blue],['Cloth',5,-82,blue],['Bread',15,-82,clay]]){
 for(let i of [-1,1])for(let j of [-1,1]){box(n,x+(j===1&&z===-73?1.03:1.9)*i,-8,z+1.42*j,.09,2.55,.09,wood,true)}
 let offset=n==='Fruit'?.51:n==='Pots'?-.48:0
 box(n,x+offset,-8,z+.72,3.65,.74,1.1,wood,true);box(n,x+offset,-7.26,z+.72,3.78,.07,1.2,stone)
 for(let i=0;i<6;i++){
 let a=x-1.48+i*.59
 
 if(n==='Cloth')box(n,a,-7.17,z+.7,.53,.13,1.22,[gold,blue,clay][i%3])
 if(n==='Bread')ball(n,a,-7.09,z+.72,.25,.12,.32,0xe89943)
 }
 }
 for(let x of [-11,-9,-7,-5])col('Fountain',x,-8,-76,3)
 roof('Fountain',-8,-5,-78,8,5)
 box('Fountain',-8,-8,-80,8,3,.3,stone,true)
 box('Fountain',-8,-8,-79,6,.56,1.55,ivory,true)
 box('Fountain',-8,-7.43,-79,5.75,.03,1.3,0x4babb7)
 for(let x of [-10,-8,-6]){ball('Fountain',x,-6.5,-79.7,.24,.24,.27,gold);cyl('Fountain',x,-7.4,-79.47,.05,.9,0x92d4e3)}
 for(let i=0;i<3;i++)jar('Fountain',-11+i*.55,-8,-77,1)
 for(let x of [22,33])box('Home',x,-8,-81,.32,3,13,ivory,true)
 box('Home',27.5,-8,-87.5,11,3,.34,stone,true)
 for(let x of [24,31])box('Home',x,-8,-74.5,4,3,.32,ivory,true)
 roof('Home',27.5,-5,-85.4,11.7,5)
 for(let x of [23,26,29,32])col('Home',x,-8,-83.4,3)
 for(let i of [-1,1])box('Loom',27.5+i,-8,-86,.1,2.32,.15,wood)
 box('Loom',27.5,-5.8,-86,2.25,.1,.15,wood);block(27.5,-86,2,.2)
 box('Loom',27.5,-7.77,-86.055,1.95,1.97,.045,0x744329)
 for(let i=0;i<18;i++){let x=26.65+i*.1;box('Loom',x,-7.68,-86,.018,1.88,.02,ivory);ball('Loom',x,-7.7,-86,.045,.1,.05,clay)}
 for(let i=0;i<13;i++)box('Loom',27.5,-5.91-i*.072,-85.96,1.79,.073,.03,i%4?clay:gold)
 for(let i=0;i<6;i++)jar('Home',23+i*.45,-8,-86,.8+rand())
 ball('Kiln',-9,-7.6,-88,1.65,1.6,1.65,clay);cyl('Kiln',-9,-6.7,-88,.54,1,wood);block(-9,-88,3,3)
 box('Kiln',-9,-8,-86.51,.86,.78,.2,0x451d15)
 for(let i=0;i<8;i++)jar('Kiln',-12+rand()*2,-8,-85+rand()*2,.8+rand()*.6)
 box('Shards',10,-8,-92,3,.83,1.2,wood,true)
 for(let i=0;i<24;i++)cyl('Shards',8.7+rand()*2.6,-7.17,-92.43+rand()*.86,.12,.04,clay)
 for(let [x,z] of [[7.12,-74.38],[7.28,-75.8],[4,-79],[6,-85],[2,-68],[18,-68],[1,-69],[19,-70],[-1,-81],[21,-79],[6,-91],[22,-92],[.3,-53],[19,-51],[-5,-70],[23,-70],[30,-91],[-13,-93],[27,-79],[1,-85],[20,-89],[3,-39],[17,-46],[4,-56],[17,-61]]){
 let y=height(z);cyl('Olive',x,y,z,.23,2.6,wood,.13);block(x,z,.4,.4)
 groves.push([x,y,z])
 for(let i=0;i<7;i++){
 let a=i*2.4
 add('Olive',new T.CylinderGeometry(.036,.105,1.5,8).rotateZ(.64).rotateY(a),x-.44*Math.cos(a),y+1.94+rand()*.44,z+.44*Math.sin(a),wood)
 }
 }
 const people=[
 ['Damon','Potter',11.42,-73.49,blue,'I turn the clay while it’s wet. The painter takes over once the surface is firm. Look at the handles on my jars. Which could you lift when full?'],
 ['Myrto','Fig seller',8.26,-73.15,clay,'My figs have come in from the countryside. Some are fresh for the table. I keep the dried ones for the months after harvest.'],
 ['Thaleia','Weaver',5,-82,0x518284,'See the bands of colour? The work starts long before the loom, with cleaning the wool and spinning the thread. There is a loom in the courtyard beyond the stalls.'],
 ['Philon','Baker',15,-82,gold,'Grain reaches Athens by sea as well as from nearby farms. If the ships are late, everyone in the market feels it.'],
 ['Kleio','Water carrier',-6,-77,blue,'I carry a jar to the fountain. Listen to the people who gather here. This is where news travels between households.'],
 ['Nikon','Citizen',8,-92,clay,'When the city votes on exile, we use pieces of broken pots. Look on the table. Imagine scratching a name into one of those.'],
 ['Simos','Painter',17,-97,blue,'A painted wall can bring a famous battle into the middle of town. Whose story would you tell if you had this much space?'],
 ['Doris','Festival participant',12,-47,0xa63e29,'During the festival we climb towards Athena. The road is part of the ceremony. Imagine the sound of pipes and the crowd moving uphill.'],
 ['Melitta','Spinner',25,-81,0x326965,'We use the light in this courtyard to sort and spin wool. Walk under the roof behind me to see how the threads become cloth.'],
 ['Theron','Olive grower',1,-72,0x687645,'The harvest is only the start. We crush the olives, press the pulp and separate the oil. A little oil in a lamp gives light after sunset.']
 ]
 for(let [n,title,x,z,color,story] of people){
 discoveries[n]=[n+' · '+title,'Imagined voice', '“'+story+'”']
 let y=height(z),skin=0xad6e4c,hair=0x3c251f
 const robe=new T.CylinderGeometry(.224,.34,1.23,48,5),v=robe.attributes.position
 for(let i=0;i<v.count;i++){let a=Math.atan2(v.getX(i),v.getZ(i)),q=1+.055*Math.sin(a*13+v.getY(i));v.setX(i,v.getX(i)*q);v.setZ(i,v.getZ(i)*q*.71)}
 add(n,robe,x,y+.72,z,color)
 cyl(n,x,y+.14,z,.342,.035,ivory)
 ball(n,x,y+1.29,z,.306,.15,.18,ivory)
 ball(n,x,y+1.51,z,.143,.195,.15,skin)
 ball(n,x,y+1.62,z-.038,.158,.134,.16,hair)
 ball(n,x,y+1.49,z+.145,.024,.042,.032,skin)
 for(let j of [-1,1]){
 ball(n,x+j*.054,y+1.53,z+.137,.014,.009,.011,hair)
 ball(n,x+j*.255,y+1.05,z+.05,.064,.26,.069,skin)
 ball(n,x+j*.23,y+.9,z+.129,.063,.08,.136,skin)
 ball(n,x+j*.123,y+.07,z+.038,.083,.067,.161,wood)
 }
 add(n,new T.BoxGeometry(.125,.7,.056).rotateZ(-.54),x,y+1.09,z+.176,ivory)
 block(x,z,.5,.46)
 }
 for(let [x,z] of [[2,-74],[17.8,-72],[3,-85],[21,-81],[-3,-82],[23,-94],[29,-84]]){
 for(let j=0;j<4;j++)jar('Pots',x+rand()*.64,-8,z+j*.52,.64+rand()*.69)
 block(x+.3,z+.78,1,2)
 }
 for(let j=0;j<20;j++){
 const z=-68-j*1.3
 for(let x of [7.8,12.2])box('Market',x,-8,z,.24,.015,1.25,0xc39872)
 }
 for(let [x,z] of [[6.85,-73],[13.15,-73],[5,-82],[15,-82]]){
 for(let j of [-1,1]){
 for(let i=0;i<9;i++)cyl('Market',x+j*(z===-73?1.03:1.9),-5.82+i*.023,z+1.42,.078,.019,stone)
 if(z!==-73)for(let i=0;i<6;i++){let y=-5.75-i*.087;ball('Market',x+j*1.7,y,z+1.38,.06,.088,.066,i%2?0x92361b:0xe0a652)}
 }
 }
 for(let j=0;j<10;j++)block(16.8,-75.2-j*2,.61,.61)
 block(19.4,-84.2,.18,20)
 for(let [n,a] of Object.entries(groups)){
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a.p,3));g.setAttribute('color',new T.Float32BufferAttribute(a.c,3));g.computeVertexNormals()
 let m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}));m.name=n;let person=people.find(a=>a[0]===n);if(person){const [name,,x,z]=person;m.userData.person={x,y:height(z),z,kind:['Myrto','Thaleia','Doris','Kleio','Melitta'].includes(name)?1:['Philon','Nikon','Theron'].includes(name)?2:0}}
 m.castShadow=m.receiveShadow=true;scene.add(m);parts.push(m)
 }
}
