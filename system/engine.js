'use strict';
// Domain layer: dates and minutes are always Saudi local wall time.
// The demo adapter is local only. Production must authenticate each role,
// enforce ownership/permissions and recheck constraints in a server transaction.
const B = window.BRAND;
const DATE = () => new Date(Date.now()+10800000).toISOString();
const today = () => DATE().slice(0,10);
const add = (d,n) => new Date(Date.parse(d+'T12:00:00Z')+n*86400000).toISOString().slice(0,10);
const weekday = d => new Date(d+'T12:00:00Z').getUTCDay();
const mins = t => Number(t.slice(0,2))*60+Number(t.slice(3,5));
const clock = m => String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
const time = m => (Math.floor(m/60)%12||12)+':'+clock(m).slice(3)+(m<720?' ص':' م');
const uid = ()=> 'r'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const get = (arr,id) => arr.find(x=>x.id===id);
const states=['بانتظار التأكيد','مؤكد','قيد الخدمة','مكتمل','ملغي','لم تحضر'];
const week=['الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
function available(db,args,skip='',historical=false){
 const {date,start,staff,service}=args;
 const s=get(db.services,service),p=get(db.team,staff);
 if(!s?.active||!p?.active||!get(db.rooms,s.room)?.active||!p.days.includes(weekday(date)))return null;
 const a={date,start,staff,service,room:s.room,name:s.name,price:s.price,duration:s.duration,prep:s.prep};
 if(!historical&&(date<today()||date>add(today(),90)||date===today()&&start<=mins(DATE().slice(11,16))))return null;
 if(!Number.isInteger(start)||start%15||start<Math.max(db.open,p.from)||end(a)>Math.min(db.close,p.to))return null;
 if(db.bookings.some(b=>b.id!==skip&&b.date===date&&b.state<4&&(b.staff===staff||b.room===a.room)&&start<end(b)&&end(a)>b.start))return null;
 return a;
}
const end = a => a.start+a.duration+a.prep;
function seed(){
 const rooms=['الجناح الأول','الجناح الثاني','الجناح الثالث'].map((name,i)=>({id:'r'+i,name,active:true}));
 const team=['رُبى','لمى','سارة'].map((name,i)=>({name,id:'p'+i,from:[600,720,600][i],to:[1080,1260,1260][i],days:[0,1,2,3,4,5,6],active:true}));
 const services=B.services.map((name,i)=>({id:'s'+i,name,room:'r'+(i%3),duration:[45,60,75,90][i%4],prep:15,price:90+i*30,active:true}));
 services.push({id:'combo',name:'باقة العناية · '+services[0].name,duration:90,prep:15,price:170,room:'r0',bundle:true,active:true});
 const db={open:600,close:1260,rooms,team,services,clients:['عميلة تجريبية ١','عميلة تجريبية ٢','عميلة تجريبية ٣'].map((name,i)=>({id:'c'+i,name,points:0})),bookings:[],stock:['مناشف','قفازات','زيوت عناية'].map((name,i)=>({id:'m'+i,name,count:[24,9,3][i],limit:5}))};
 [[-1,600,0,0,3],[0,630,0,0,1],[0,780,1,1,0],[0,960,2,2,1],[1,690,2,0,1],[2,840,1,1,1],[4,930,0,2,0]].forEach(([n,start,k,i,state],j)=>{
 let a=available(db,{date:add(today(),n),start,staff:'p'+k,service:services[i%services.length].id},'',true);
 if(a)db.bookings.push({...a,id:'demo'+j,client:'c'+k,state,paid:state===3?'بطاقة':''});
 });return db;
}
const storageKey='waqe.scheduler.1.'+B.slug;
const store={
 load(){try{return JSON.parse(localStorage.getItem(storageKey))}catch{return null}},
 save(db){try{localStorage.setItem(storageKey,JSON.stringify(db));return true}catch{return false}}
};
function validateSchedule(db){
 if(db.open>=db.close)throw Error('يجب أن يسبق وقت الفتح وقت الإغلاق.');
 for(const p of db.team){
 if(p.from>=p.to||!p.days.length)throw Error('اختاري أيام العمل ووقت بداية يسبق نهاية الوردية.');
 }
 for(const a of db.bookings.filter(x=>x.state<3&&x.date>=today())){
 const p=get(db.team,a.staff);
 if(!p.active||!p.days.includes(weekday(a.date))||a.start<Math.max(db.open,p.from)||end(a)>Math.min(db.close,p.to)||!get(db.rooms,a.room).active)
 throw Error('يتعارض التغيير مع موعد مسجّل يوم '+a.date+' عند '+time(a.start)+'، عدّلي الموعد أولًا.');
 }
}
function reserve(db,pick,id=''){
 const prev=get(db.bookings,id);
 if(id&&(!prev||prev.state>1||prev.paid))throw Error('لا يمكن تعديل هذا الموعد.');
 const data=available(db,pick,id);
 if(!data)throw Error('الموعد خارج الدوام أو محجوز. اختاري وقتًا آخر.');
 const client=prev?.client||'guest';
 if(!get(db.clients,client))db.clients.push({id:client,name:'زائرة التجربة',points:0});
 const item={...data,client,id:id||uid(),state:0,paid:''};
 if(prev)Object.assign(prev,item);else db.bookings.push(item);
 return item;
}
function setStatus(db,id,state){
 const b=get(db.bookings,id);
 if(!b||b.state>3||!states[state]||state<b.state||(state>=4&&(b.paid||b.state>=3)))throw Error('راجعي حالة الموعد والمدفوعات قبل التعديل.');
 b.state=state;
}
function points(db,c){return c.points+db.bookings.filter(b=>b.client===c.id&&b.state===3&&b.paid).reduce((n,b)=>n+Math.floor(b.price/10),0)}
