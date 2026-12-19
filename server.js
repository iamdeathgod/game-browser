// Garden Game server — no npm install needed. Run: node server.js
const http=require('http'),fs=require('fs');
const PORT=process.env.PORT||3000,DBF=__dirname+'/data.json';
const L={
f:'Strawberry,Cherry,Grape,Plum,Apple,Pear,Peach,Apricot,Lemon,Lime,Orange,Banana,Fig,Kiwi,Pineapple,Mango,Papaya,Guava,Lychee,Pomegranate,Persimmon,Blueberry,Raspberry,Blackberry,Cranberry,Watermelon,Cantaloupe,Honeydew,Coconut,Passionfruit,Dragonfruit,Starfruit,Jackfruit,Durian,Mangosteen,Rambutan,Quince,Tangerine,Grapefruit,Nectarine,Mulberry,Gooseberry,Currant,Date,Olive,Avocado,Golden Apple,Crystal Pear,Moon Melon,Sun Mango,Dragon Heart,Cosmic Berry',
v:'Radish,Lettuce,Spinach,Carrot,Potato,Onion,Garlic,Cabbage,Beet,Turnip,Pea,Bean,Corn,Cucumber,Tomato,Zucchini,Celery,Leek,Kale,Broccoli,Cauliflower,Pumpkin,Squash,Eggplant,Bell Pepper,Chili,Okra,Asparagus,Artichoke,Brussels Sprout,Parsnip,Sweet Potato,Yam,Ginger,Turmeric,Fennel,Kohlrabi,Rhubarb,Bok Choy,Watercress,Horseradish,Wasabi,Truffle,Saffron,Golden Carrot,Crystal Cabbage,Ghost Pepper,Moon Pumpkin,Star Corn,Mythic Mushroom',
x:'Daisy,Dandelion,Clover,Poppy,Marigold,Pansy,Petunia,Violet,Primrose,Buttercup,Tulip,Daffodil,Crocus,Hyacinth,Zinnia,Cosmos,Aster,Sunflower,Lavender,Jasmine,Carnation,Snapdragon,Foxglove,Lily,Iris,Peony,Rose,Hibiscus,Dahlia,Camellia,Gardenia,Magnolia,Azalea,Orchid,Lotus,Anemone,Ranunculus,Chrysanthemum,Bluebell,Lilac,Wisteria,Bird of Paradise,Protea,Blue Rose,Golden Lotus,Moonflower,Starbloom,Ghost Orchid,Phoenix Lily,Cosmic Bloom'};
const CROPS=[],C={},M={f:1,v:.9,x:1.15};
for(const t in L)L[t].split(',').forEach((n,i)=>{const cost=Math.round(6*1.12**i*M[t]);const c={id:t+i,n,t,i,cost,sell:Math.round(cost*2.1),grow:Math.round(15+i**1.35*5)};CROPS.push(c);C[c.id]=c});
const PREM=37,PL=[0,44,49,52],TH=[300,2000,8000],PRICE={water:4,fert:40,mega:150,irr:500};
const lvl=p=>TH.filter(x=>p.favor>=x).length,cap=f=>(f.irr?450:150)*1000,upc=p=>Math.round(300*1.8**(p.fields.length-6));
const any=o=>Object.values(o).some(v=>v>0);
const UR=process.env.UPSTASH_REDIS_REST_URL,H={Authorization:'Bearer '+process.env.UPSTASH_REDIS_REST_TOKEN};
let DB={players:{},chat:[]},dirty=0;
const saveDB=()=>UR?fetch(UR,{method:'POST',headers:H,body:JSON.stringify(['SET','garden',JSON.stringify(DB)])}).catch(()=>{}):new Promise(r=>fs.writeFile(DBF,JSON.stringify(DB),r));
setInterval(()=>{if(dirty){dirty=0;saveDB()}},UR?15000:5000);
['SIGINT','SIGTERM'].forEach(g=>process.on(g,()=>saveDB().then(()=>process.exit())));

function roll(p){const q=Math.random,lk=.8+q()*.5,l=lvl(p),r={},pr={};
 for(const c of CROPS){
  if(c.i<PREM){if(q()<(c.i<8?.85:Math.max(.05,.75-c.i*.018))*lk)r[c.id]={q:q()<.15?0:1+(q()*(c.i<10?6:3)|0),m:+(.85+q()*.4).toFixed(2)}}
  else if(c.i<PL[l]&&q()<.4*lk)pr[c.id]={q:q()<.2?0:1+(q()*2|0),m:+(.9+q()*.4).toFixed(2)}}
 p.shop={r,pr,at:Date.now()+180000,mkt:+(.75+q()*.6).toFixed(2)}}
function newP(name,pin){const p={name,pin,slot:Object.keys(DB.players).length%12,coins:60,fields:[...Array(6)].map((_,i)=>({name:'Field '+(i+1),st:0})),inv:{s:{f0:3,v0:3},c:{},i:{water:4,fert:0,mega:0,irr:0}},favor:0,friends:[],reqs:[],seen:0,hcd:0,st:{h:0,e:0}};roll(p);return p}
const need=f=>C[f.crop].grow*1000*(f.fert==2?.5:f.fert==1?.75:1);
function adv(p,t){for(const f of p.fields){if(f.st!==1)continue;const dt=t-f.last;if(rainAt(t)&&dt<10000)f.wetUntil=Math.max(f.wetUntil,t+60000);f.last=t;
 const wet=Math.max(0,Math.min(dt,f.wetUntil-(t-dt)));f.grown+=wet;
 if(f.grown>=need(f)){f.st=2;continue}
 if(dt-wet>0)f.dry+=dt-wet;else f.dry=0;
 if(f.dry>120000)f.st=3}}
const fv=f=>({name:f.name,st:f.st,crop:f.crop,pct:f.st==1?Math.min(1,f.grown/need(f)):f.st==2?1:0,wet:f.st==1?Math.max(0,Math.min(1,(f.wetUntil-Date.now())/cap(f))):0,fert:f.fert|0,irr:f.irr|0});
const fr=(p,n)=>p.friends.includes(n)?DB.players[n]:null;
const add=(o,k,n)=>o[k]=(o[k]||0)+n;
const rainAt=t=>{const b=Math.floor(t/300000);let x=Math.sin(b*12.9898)*43758.5453;x-=Math.floor(x);return x<.3};
const POS={},slot=o=>o.slot==null?(o.slot=Object.keys(DB.players).indexOf(o.name)%12):o.slot;

const A={
sync(){},
buy(p,b){const s=(b.pr?p.shop.pr:p.shop.r)[b.id],c=C[b.id],n=Math.max(1,b.n|0);if(!s||!c)return'!Not in stock';if(s.q<n)return'!Sold out';const t=Math.round(c.cost*s.m)*n;if(p.coins<t)return'!Not enough coins';p.coins-=t;s.q-=n;add(p.inv.s,b.id,n);return`Bought ${n}x ${c.n} seeds`},
item(p,b){const k=b.k,n=Math.max(1,b.n|0);if(!PRICE[k])return'!?';if(p.coins<PRICE[k]*n)return'!Not enough coins';p.coins-=PRICE[k]*n;add(p.inv.i,k,n);return`Bought ${n}x ${k}`},
upg(p){if(p.fields.length>=12)return'!Max fields reached';const c=upc(p);if(p.coins<c)return'!Need '+c+' coins';p.coins-=c;p.fields.push({name:'Field '+(p.fields.length+1),st:0});return'New field unlocked!'},
ren(p,b){const f=p.fields[b.f];if(!f)return'!?';f.name=String(b.name||'').slice(0,16)||f.name;return'Renamed'},
plant(p,b){const f=p.fields[b.f];if(!f||f.st)return'!Field is busy';if(!(p.inv.s[b.id]>0))return'!No seed';p.inv.s[b.id]--;Object.assign(f,{st:1,crop:b.id,last:Date.now(),grown:0,wetUntil:0,dry:0,fert:0});return'Planted '+C[b.id].n+' — water it soon!'},
water(p,b){const f=p.fields[b.f];if(!f||f.st!==1)return'!Nothing to water';if(!p.inv.i.water)return'!No water left';p.inv.i.water--;f.wetUntil=Date.now()+cap(f);return'Watered'},
fert(p,b){const f=p.fields[b.f],k=b.k=='mega'?'mega':'fert',v=k=='mega'?2:1;if(!f||f.st!==1)return'!Plant something first';if(f.fert>=v)return'!Already fertilized';if(!p.inv.i[k])return'!None left';p.inv.i[k]--;f.fert=v;return'Fertilized'},
irr(p,b){const f=p.fields[b.f];if(!f)return'!?';if(f.irr)return'!Already irrigated';if(!p.inv.i.irr)return'!None left';p.inv.i.irr--;f.irr=1;return'Irrigation installed (3x water time)'},
harvest(p,b){const f=p.fields[b.f];if(!f||f.st!==2)return'!Not ready';const c=C[f.crop],r=Math.random(),q=f.fert;
 const n=r<.1-.03*q?0:r>.97?4:r>.8-.05*q?2:1;f.st=0;f.crop=null;
 if(!n)return'!Blight! The '+c.n+' crop was ruined';add(p.inv.c,c.id,n);p.st.h++;return`Harvested ${n}x ${c.n}`+(n>1?' 🎉':'')},
clear(p,b){const f=p.fields[b.f];if(!f||f.st!==3)return'!?';f.st=0;f.crop=null;return'Field cleared'},
look(p,b){p.look={c:Math.max(0,Math.min(7,b.c|0)),h:Math.max(0,Math.min(4,b.h|0))};return'Outfit saved'},
sell(p,b){let t=0;for(const id in p.inv.c){if(b.id&&b.id!=id)continue;t+=Math.round(C[id].sell*p.shop.mkt)*p.inv.c[id];delete p.inv.c[id]}if(!t)return'!Nothing to sell';p.coins+=t;p.st.e+=t;return'Sold for '+t+' coins'},
give(p,b){const c=C[b.id],n=Math.min(p.inv.c[b.id]||0,Math.max(1,b.n|0));if(!c||!n)return'!Nothing to give';p.inv.c[b.id]-=n;if(!p.inv.c[b.id])delete p.inv.c[b.id];const o=lvl(p);p.favor+=c.sell*n;
 if(lvl(p)>o){roll(p);return'Barnaby is impressed! Rare seed level '+lvl(p)+' unlocked!'}return`Barnaby smiles (+${c.sell*n} favor)`},
friend(p,b){const o=DB.players[b.name];if(!o||o===p)return'!No such player';if(p.friends.includes(o.name))return'!Already friends';if(p.reqs.includes(o.name)){return A.accept(p,{name:o.name})}if(!o.reqs.includes(p.name))o.reqs.push(p.name);return'Friend request sent'},
accept(p,b){const o=DB.players[b.name];if(!o||!p.reqs.includes(b.name))return'!?';p.reqs=p.reqs.filter(x=>x!=b.name);p.friends.push(o.name);o.friends.push(p.name);return'You are now friends with '+o.name},
visit(p,b,out){const o=fr(p,b.name);if(!o)return'!Not your friend';adv(o,Date.now());out.visit={name:o.name,coins:o.coins,fields:o.fields.map(fv)}},
help(p,b,out){const o=fr(p,b.name),f=o&&o.fields[b.f];if(!f)return'!?';adv(o,Date.now());if(f.st!==1)return'!Nothing to water';if(Date.now()<p.hcd)return'!Wait a few seconds';f.wetUntil=Date.now()+cap(f);p.hcd=Date.now()+20000;p.coins+=3;A.visit(p,b,out);return'You watered their plant (+3 coins)'},
gift(p,b){const o=fr(p,b.name),k=b.k;if(!o||!['c','s','i'].includes(k))return'!?';const n=Math.min(Math.max(1,b.n|0),p.inv[k][b.id]||0);if(!n)return'!Nothing to gift';p.inv[k][b.id]-=n;add(o.inv[k],b.id,n);
 DB.chat.push({n:'🎁',m:`${p.name} gave ${n}x ${C[b.id]?C[b.id].n:b.id} to ${o.name}`,t:Date.now()});return'Gift sent'},
chat(p,b){const m=String(b.m||'').trim().slice(0,120);if(!m)return'';DB.chat.push({n:p.name,m,t:Date.now()});DB.chat=DB.chat.slice(-40)}};

const srv=http.createServer((rq,rs)=>{
 if(rq.method=='GET'){rs.writeHead(200,{'Content-Type':'text/html;charset=utf-8'});return rs.end(fs.readFileSync(__dirname+'/index.html'))}
 let d='';rq.on('data',x=>{d+=x;if(d.length>1e5)rq.destroy()});
 rq.on('end',()=>{let b={};try{b=JSON.parse(d)}catch{}const out={};
  try{const nm=String(b.name||'').trim(),pin=String(b.pin||'');
   if(!/^\w{2,14}$/.test(nm))throw'Name: 2-14 letters/numbers';if(pin.length<3)throw'PIN needs 3+ characters';
   let p=DB.players[nm];if(!p){if(b.a!='login')throw'Please log in';p=DB.players[nm]=newP(nm,pin)}
   if(p.pin!==pin)throw'Wrong PIN';
   if(b.a=='pos'){p.seen=Date.now();POS[nm]={x:+b.x||0,z:+b.z||0,r:+b.r||0,t:p.seen};out.pos=Object.entries(POS).filter(([k,v])=>k!=nm&&p.seen-v.t<6000).map(([k,v])=>({n:k,x:v.x,z:v.z,r:v.r,l:(DB.players[k]||{}).look||null}));rs.writeHead(200,{'Content-Type':'application/json'});return rs.end(JSON.stringify(out))}
   const t=Date.now();p.seen=t;adv(p,t);if(t>=p.shop.at)roll(p);
   const f=A[b.a];let m=f?f(p,b,out):'';adv(p,Date.now());
   if(p.coins<8&&!any(p.inv.s)&&!any(p.inv.c)&&!p.fields.some(f=>f.st==1||f.st==2)){p.coins+=15;m='A traveler tipped you 15 coins'}
   if(m&&m[0]=='!')out.e=m.slice(1);else if(m)out.m=m;
   out.me={name:p.name,slot:slot(p),look:p.look||null,coins:p.coins,fields:p.fields.map(fv),inv:p.inv,shop:p.shop,favor:p.favor,lvl:lvl(p),next:TH[lvl(p)]||0,upc:p.fields.length<12?upc(p):0,st:p.st,reqs:p.reqs,friends:p.friends.map(n=>({n,on:t-DB.players[n].seen<8000}))};
   out.chat=DB.chat.slice(-30);out.now=t;out.others=Object.values(DB.players).filter(o=>o!==p).map(o=>{adv(o,t);return{n:o.name,slot:slot(o),fr:p.friends.includes(o.name),f:o.fields.map(fv)}});
   out.lb=Object.values(DB.players).sort((a,b)=>b.st.e-a.st.e).slice(0,10).map(x=>({n:x.name,e:x.st.e,h:x.st.h}));
   if(b.a=='login')out.crops=CROPS;dirty=1}
  catch(e){out.e=typeof e=='string'?e:'Server error';if(typeof e!='string')console.error(e)}
  rs.writeHead(200,{'Content-Type':'application/json'});rs.end(JSON.stringify(out))})
});
(async()=>{try{if(UR){const j=await(await fetch(UR+'/get/garden',{headers:H})).json();if(j.result)DB=JSON.parse(j.result)}else if(fs.existsSync(DBF))DB=JSON.parse(fs.readFileSync(DBF))}catch(e){console.error('load failed',e);if(UR)process.exit(1)}
srv.listen(PORT,'0.0.0.0',()=>console.log('Garden running on port '+PORT))})();
