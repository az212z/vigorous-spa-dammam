'use strict';
const $=s=>document.querySelector(s),app=$('#app'),dlg=$('#dialog');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
document.title=B.name+' | المواعيد التجريبية';
$('#brand').textContent=B.name;
for(const [k,v] of Object.entries({ink:B.primary,accent:B.accent,paper:B.paper}))document.body.style.setProperty('--'+k,v);
let db=store.load()||seed(),edit='',timer,day=today(),worker=db.team[0].id;
if(!store.save(db))$('#demo').textContent+=' تعذّر الحفظ الدائم في هذا المتصفح.';
const query=new URLSearchParams(location.search).get('service');
const pick={service:db.services.find(s=>s.name===query&&s.active)?.id||db.services.find(s=>s.active)?.id,staff:db.team.find(p=>p.active)?.id,date:today(),start:null};
function slots(){const list=[];for(let start=db.open;start<db.close;start+=15)if(available(db,{...pick,start},edit))list.push(start);return list}
function nextDate(){pick.date=today();pick.start=null;for(let i=0;i<91;i++){pick.date=add(today(),i);if(slots().length)return}pick.date=today()}
nextDate();
const admin={admin:'اليوم',week:'الأسبوع',clients:'العميلات',services:'الخدمات',team:'الموظفات',rooms:'الغرف',packages:'الباقات',loyalty:'الولاء',payments:'المدفوعات',stock:'المخزون',reports:'التقارير'};
const page=()=>location.hash.slice(1)||'book';
const short=d=>week[weekday(d)]+' '+d.slice(8)+' / '+d.slice(5,7);
const pair=(l,v)=>'<div class="pair"><span>'+esc(l)+'</span><b>'+esc(v)+'</b></div>';
const metric=(l,v)=>'<div class="card metric"><small>'+esc(l)+'</small><strong>'+esc(v)+'</strong></div>';
const empty=t=>'<div class="empty">'+esc(t)+'</div>';
const btn=(text,act,id='',cl='')=>'<button type="button" class="'+cl+'" data-'+act+'="'+esc(id)+'">'+esc(text)+'</button>';
const select=(label,id,list,value)=>'<label>'+esc(label)+'<select id="'+id+'" name="'+id+'" required>'+list.map(v=>'<option value="'+esc(v.id)+'" '+(String(v.id)===String(value)?'selected':'')+'>'+esc(v.name)+'</option>').join('')+'</select></label>';
const input=(label,id,value='',type='text',extra='')=>'<label>'+esc(label)+'<input id="'+id+'" name="'+id+'" type="'+type+'" value="'+esc(value)+'" '+extra+' required></label>';
const num=(l,k,v,min=0,max=99999,step=1)=>input(l,k,v,'number','min="'+min+'" max="'+max+'" step="'+step+'"');
const timeField=(l,k,m)=>input(l,k,clock(m),'time','step="900"');
const actions=(...items)=>'<div class="actions">'+items.join('')+'</div>';
const active=x=>x.active;
const showDate=(d)=>short(d)+' · '+d.slice(0,4);
const title=t=>'<div class="intro"><small class="eyebrow">'+esc(B.latin)+'</small><h1>'+esc(t)+'</h1></div>';
function toast(s){clearTimeout(timer);$('#toast').textContent=s;timer=setTimeout(()=>$('#toast').textContent='',3200)}
function go(p){if(page()===p)render();else location.hash=p}
function modal(label,content,fn,submit='حفظ'){
 dlg.innerHTML='<form><div class="row"><h2 id="dialog-title">'+esc(label)+'</h2>'+btn('إغلاق','dismiss')+'</div>'+content+'<div role="alert" class="danger"></div><button type="submit" class="primary">'+esc(submit)+'</button></form>';
 dlg.querySelector('form').onsubmit=e=>{
 e.preventDefault();const fd=new FormData(e.target),copy=JSON.parse(JSON.stringify(store.load()||db));
 try{
  const dest=fn(copy,Object.fromEntries(fd),fd);
  if(!store.save(copy))throw Error('الحفظ غير متاح. تحققي من إعدادات التخزين في متصفحك.');
  db=copy;dlg.close();if(dest==='mine')edit='';
  if(dest)go(dest);else render();
  toast(dest==='mine'?'تم حفظ موعدكِ التجريبي':'تم تحديث التجربة');
 }catch(ex){dlg.querySelector('[role=alert]').textContent=ex.message}
 };dlg.showModal()
}
function book(){
 const ss=db.services.filter(s=>s.active&&get(db.rooms,s.room)?.active),pp=db.team.filter(active);
 if(!ss.length||!pp.length)return title('المواعيد')+empty('لا توجد خدمات أو أخصائيات متاحات. راجعي إعدادات الإدارة.');
 if(!get(ss,pick.service))pick.service=ss[0].id;
 if(!get(pp,pick.staff))pick.staff=pp[0].id;
 if(pick.date<today())nextDate();
 const s=get(ss,pick.service),p=get(pp,pick.staff),times=slots();
 if(!times.includes(pick.start))pick.start=null;
 const chosen=pick.start!==null;
 return title(edit?'تعديل موعدكِ':'اختاري موعدكِ')+'<div class="split"><section class="card"><h2>١　الخدمة والأخصائية</h2><div class="grid">'+select('الخدمة أو الباقة','service',ss,pick.service)+select('الأخصائية','specialist',pp,pick.staff)+'</div><hr><h2>٢　اليوم والوقت</h2><div class="grid">'+input('تاريخ الزيارة','date',pick.date,'date','min="'+today()+'" max="'+add(today(),90)+'"')+'<div><small>وردية '+esc(p.name)+'</small>'+time(p.from)+' – '+time(p.to)+'<small>جميع الأوقات بتوقيت السعودية</small></div></div><p class="mt">'+showDate(pick.date)+'</p><div class="slots">'+times.map(t=>btn(time(t),'time',t,pick.start===t?'active':'')).join('')+'</div>'+(!times.length?empty('لا توجد مواعيد متاحة في هذا اليوم. اختاري تاريخًا آخر أو غيّري الأخصائية.')+btn('أقرب يوم متاح','nearest'):'')+'</section><section class="card dark" id="summary"><small>ملخص الزيارة التجريبية</small><h2>'+esc(s.name)+'</h2>'+pair('الأخصائية',p.name)+pair('التاريخ',short(pick.date))+pair('الوقت',chosen?time(pick.start)+' – '+time(pick.start+s.duration):'اختاري وقتًا')+pair('مدة الخدمة',s.duration+' دقيقة')+pair('التجهيز بعدها',s.prep+' دقيقة')+pair('السعر المقترح',s.price+' ر.س')+'<button id="reserve" '+(chosen?'':'disabled')+'>'+(edit?'حفظ التعديل':'تأكيد الحجز التجريبي')+'</button><small>بدون حساب أو رقم هاتف. يمكنكِ التعديل والإلغاء من مواعيدي.</small>'+(edit?btn('ترك التعديل','abandon'):'')+'</section></div>';
}
function card(a,role){
 const mine=role==='mine',can=a.state<2&&!a.paid;
 const manage=a.state<3?btn('تحديث الحالة','status',a.id):'';
 const controls=mine?(can?btn('تعديل','edit-booking',a.id)+btn('إلغاء','cancel-booking',a.id,'danger'):''):role==='staff'?manage:manage+(can?btn('تعديل','edit-booking',a.id)+btn('إلغاء','cancel-booking',a.id,'danger'):'')+(a.state<4?btn(a.paid?'ردّ المبلغ':'تسجيل دفع','pay',a.id):'');
 return '<div class="row line"><div><span class="pill s'+a.state+'">'+states[a.state]+'</span><h3>'+esc(a.name)+' · '+time(a.start)+'</h3><span>'+showDate(a.date)+' · '+esc(get(db.team,a.staff).name)+' · '+esc(get(db.rooms,a.room).name)+'</span><small>'+(mine?'':esc(get(db.clients,a.client).name)+' · ')+a.duration+' د خدمة + '+a.prep+' د تجهيز · '+a.price+' ر.س '+(a.paid?' · مدفوع':'')+'</small></div>'+actions(controls)+'</div>';
}
const byTime=(a,b)=>a.date.localeCompare(b.date)||a.start-b.start;
const listing=(arr,role)=>arr.length?arr.sort(byTime).map(b=>card(b,role)).join(''):empty('لا توجد مواعيد لعرضها.');
function calendar(v){
 if(v==='staff')return title('جدولي اليوم')+'<div class="card"><div class="grid">'+select('الموظفة','worker',db.team,worker)+'<div><small>'+showDate(today())+'</small>'+time(get(db.team,worker).from)+' – '+time(get(db.team,worker).to)+'</div></div>'+listing(db.bookings.filter(a=>a.date===today()&&a.staff===worker),v)+'</div>';
 const weekly=v==='week',start=weekly?add(day,-weekday(day)):day;
 const dates=Array.from({length:weekly?7:1},(_,i)=>add(start,i));
 const arr=db.bookings.filter(a=>dates.includes(a.date)),group=d=>arr.filter(a=>a.date===d);
 return '<section class="card"><div class="row"><h2>'+(weekly?'تقويم الأسبوع':'تقويم اليوم')+'</h2><div class="actions dayfilter">'+btn('السابق','move',-dates.length)+'<input aria-label="تاريخ التقويم" type="date" id="calendar" value="'+day+'">'+btn('التالي','move',dates.length)+'</div>'+btn('اليوم','move',0)+'</div><hr>'+(weekly?'<div class="days">'+dates.map(d=>'<button data-day="'+d+'">'+short(d)+'<small>'+group(d).length+' مواعيد</small></button>').join('')+'</div>':'')+dates.filter(d=>group(d).length||!weekly).map(d=>'<h3 class="bookday">'+showDate(d)+'</h3>'+listing(group(d),v)).join('')+(!arr.length&&weekly?empty('الأسبوع خالٍ من المواعيد.'):'')+'</section>';
}
const entities={services:'خدمة',team:'موظفة',rooms:'غرفة',packages:'باقة',stock:'صنف'};
const table=(data,v)=>data[v==='packages'?'services':v];
function manage(v){
 const arr=table(db,v).filter(x=>v==='services'?!x.bundle:v==='packages'?x.bundle:true);
 return '<section class="card"><div class="row"><h2>'+admin[v]+'</h2>'+actions(v==='team'?btn('الدوام العام','hours'):'',btn('إضافة '+entities[v],'entry','','primary'))+'</div>'+arr.map(x=>{
 const details=v==='team'?time(x.from)+' – '+time(x.to)+' · '+x.days.map(n=>week[n]).join('، '):v==='rooms'?db.services.filter(s=>s.room===x.id).map(s=>s.name).join('، ')||'لم ترتبط بخدمة':v==='stock'?'المتوفر '+x.count+' · حد التنبيه '+x.limit+(x.count<=x.limit?' · يلزم التوريد':''):x.price+' ر.س · '+x.duration+' د + '+x.prep+' د تجهيز · '+get(db.rooms,x.room).name;
 return '<div class="line row"><div><h3>'+esc(x.name)+(x.active===false?' · موقوفة':'')+'</h3><small>'+esc(details)+'</small></div>'+actions(btn('تعديل','entry',x.id),v==='stock'?btn('صرف وحدة','consume',x.id):btn(x.active?'إيقاف':'تفعيل','toggle',x.id))+'</div>';
 }).join('')+'</section>';
}
function adminView(v){
 const paid=db.bookings.filter(a=>a.paid),sum=arr=>arr.reduce((acc,x)=>acc+x.price,0);
 if(v==='reports')return '<div class="grid stats">'+metric('إجمالي المواعيد',db.bookings.length)+metric('المبالغ المحصّلة',sum(paid)+' ر.س')+metric('الخدمات المكتملة',db.bookings.filter(x=>x.state===3).length)+metric('أصناف قرب النفاد',db.stock.filter(x=>x.count<=x.limit).length)+'</div><div class="card mt"><h2>توزيع المواعيد لكل الفترات</h2>'+states.map((s,i)=>{const n=db.bookings.filter(x=>x.state===i).length;return pair(s,n)+'<progress aria-label="'+s+'" value="'+n+'" max="'+db.bookings.length+'"></progress>'}).join('')+'<h2 class="mt">إيراد الموظفات</h2>'+db.team.map(p=>pair(p.name,sum(paid.filter(b=>b.staff===p.id))+' ر.س')).join('')+'</div>';
 if(v==='clients'||v==='loyalty')return '<section class="card"><h2>'+admin[v]+'</h2><small>تُضاف نقطة عن كل ١٠ ريالات من قيمة كل خدمة مكتملة ومدفوعة.</small>'+db.clients.map(c=>'<div class="line row"><div>'+esc(c.name)+'<small>'+db.bookings.filter(a=>a.client===c.id).length+' مواعيد · '+points(db,c)+' نقطة</small></div>'+btn(v==='clients'?'سجل العميلة':'تعديل الرصيد',v==='clients'?'history':'points',c.id)+'</div>').join('')+'</section>';
 if(v==='payments')return '<div class="card"><h2>المحصّل '+sum(paid)+' ر.س</h2><p>تسجيل محاسبي تجريبي فقط. لا تُنفّذ عمليات دفع حقيقية.</p>'+db.bookings.filter(b=>b.state<4).sort(byTime).map(b=>'<div class="row line"><div>'+esc(b.name)+' · '+b.price+' ر.س<small>'+esc(get(db.clients,b.client).name)+' · '+showDate(b.date)+' · '+(b.paid||'غير مدفوع')+'</small></div>'+btn(b.paid?'ردّ المبلغ':'تسجيل دفع','pay',b.id)+'</div>').join('')+'</div>';
 return entities[v]?manage(v):calendar(v)
}
function render(){
 const v=page(),role=v==='staff'?'staff':Object.hasOwn(admin,v)?'admin':'book';
 document.querySelectorAll('#tabs a').forEach(a=>a.classList.toggle('active',a.hash==='#'+role));
 const menu=role==='admin'?admin:role==='book'?{book:'حجز جديد',mine:'مواعيدي'}:{};
 app.innerHTML=(role==='admin'?title('إدارة المواعيد'):'')+(role!=='staff'?'<nav id="subnav">'+Object.entries(menu).map(([id,l])=>'<a href="#'+id+'" class="'+(v===id?'active':'')+'">'+l+'</a>').join('')+'</nav>':'')+(role==='staff'?calendar(v):role==='admin'?adminView(v):v==='mine'?title('مواعيدي')+'<div class="card">'+listing(db.bookings.filter(a=>a.client==='guest'),v)+'<a class="action mt" href="#book">حجز جديد</a></div>':book());
}
function entry(v,id){
 const x=get(table(db,v),id)||{active:true,price:120,duration:60,prep:15,room:db.rooms[0].id,from:db.open,to:db.close,days:[0,1,2,3,4,5,6],count:10,limit:3};
 let fields=input('الاسم','name',x.name||'','text','maxlength="80"');
 if(v==='team')fields+='<div class="grid">'+timeField('بداية الوردية','from',x.from)+timeField('نهاية الوردية','to',x.to)+'</div><div class="actions">'+week.map((n,i)=>'<label class="check"><input type="checkbox" value="'+i+'" name="days" '+(x.days.includes(i)?'checked':'')+'>'+n+'</label>').join('')+'</div>';
 if(v==='stock')fields+=num('الكمية المتوفرة','count',x.count)+num('حد التنبيه','limit',x.limit);
 if(['services','packages'].includes(v))fields+=num('السعر بالريال','price',x.price)+'<div class="grid">'+num('المدة بالدقائق','duration',x.duration,5,600)+num('التجهيز بالدقائق','prep',x.prep,0,180)+'</div>'+select('الغرفة','room',db.rooms.filter(active),x.room)+'<small>التغييرات للمواعيد الجديدة فقط. تُحجز الغرفة والأخصائية حتى نهاية التجهيز.</small>';
 modal((id?'تعديل ':'إضافة ')+entities[v],fields,(data,f,fd)=>{
  if(!f.name.trim())throw Error('أدخلي اسمًا.');
  const arr=table(data,v),item=id?get(arr,id):{id:uid(),active:true};
  if(arr.some(x=>x.id!==id&&x.name===f.name.trim()))throw Error('الاسم مستخدم بالفعل.');
  item.name=f.name.trim();
  if(v==='team')Object.assign(item,{from:mins(f.from),to:mins(f.to),days:fd.getAll('days').map(Number)});
  if(v==='stock')Object.assign(item,{count:+f.count,limit:+f.limit});
  if(['services','packages'].includes(v))Object.assign(item,{duration:+f.duration,prep:+f.prep,price:+f.price,room:f.room,bundle:v==='packages'});
  if(!id)arr.push(item);validateSchedule(data)
 })
}
function editBooking(id){
 const a=get(db.bookings,id);
 if(!a||a.state>1||a.paid)return;
 edit=id;Object.assign(pick,{service:a.service,staff:a.staff,date:a.date,start:a.start});go('book')
}
app.onchange=e=>{
 const {id,value}=e.target;
 if(id==='service'){pick.service=value;pick.start=null}
 else if(id==='specialist'){pick.staff=value;pick.start=null}
 else if(id==='date'){pick.date=value>=today()&&value<=add(today(),90)?value:today();pick.start=null}
 else if(id==='calendar')day=value||today();
 else if(id==='worker')worker=value;
 else return;
 render();
};
app.onclick=e=>{
 const el=e.target.closest('button');if(!el)return;
 const d=el.dataset,v=page();
 if(d.time!==undefined){pick.start=+d.time;render();if(innerWidth<741)$('#summary').scrollIntoView({block:'nearest'})}
 if('nearest' in d){nextDate();render()}
 if('abandon' in d){edit='';pick.start=null;go('mine')}
 if(el.id==='reserve'){
  const b=available(db,pick,edit);if(!b){toast('اختاري وقتًا متاحًا.');render();return}
  const target=edit&&get(db.bookings,edit)?.client!=='guest'?'admin':'mine';
  modal(edit?'تأكيد تعديل الموعد':'تأكيد الموعد',pair('الخدمة',b.name)+pair('الأخصائية',get(db.team,b.staff).name)+pair('التاريخ',showDate(b.date))+pair('البداية',time(b.start))+pair('التكلفة التجريبية',b.price+' ر.س')+'<small>تجربة محلية فقط. لا يُرسل أي طلب أو مبلغ.</small>',data=>{reserve(data,pick,edit);day=pick.date;return target},'تأكيد')
 }
 if(d.editBooking)editBooking(d.editBooking);
 if(d.cancelBooking)modal('إلغاء الموعد',pair('الخدمة',get(db.bookings,d.cancelBooking).name),(data)=>setStatus(data,d.cancelBooking,4),'تأكيد الإلغاء');
 if('move' in d){day=+d.move?add(day,+d.move):today();render()}
 if(d.day){day=d.day;go('admin')}
 if('entry' in d)entry(v,d.entry);
 if(d.status){
  const b=get(db.bookings,d.status);
  const list=states.map((name,id)=>({name,id})).filter(s=>s.id>=b.state&&(!b.paid||s.id<4));
  modal('حالة الموعد',pair('الخدمة',b.name)+select('الحالة','state',list,b.state),(data,f)=>setStatus(data,b.id,+f.state));
 }
 if(d.pay){
  const b=get(db.bookings,d.pay);
  modal(b.paid?'ردّ مبلغ تجريبي':'تسجيل دفعة تجريبية',pair(b.name,b.price+' ر.س')+(b.paid?'هل تريدين عكس تسجيل الدفعة؟':select('الطريقة','method',['نقدًا','بطاقة','تحويل'].map(name=>({name,id:name})),'')),(data,f)=>{
   const x=get(data.bookings,b.id);if(x.paid!==b.paid||x.state>=4)throw Error('تغيّرت حالة الموعد. راجعيه من جديد.');
   const c=get(data.clients,x.client);x.paid=f.method||'';if(points(data,c)<0)throw Error('راجعي رصيد الولاء أولًا.')
  })
 }
 if(d.history)modal('سجل العميلة',db.bookings.filter(a=>a.client===d.history).map(a=>pair(a.name,showDate(a.date)+' · '+states[a.state])).join(''),()=>{},'إغلاق');
 if(d.points)modal('رصيد الولاء',num('الرصيد الجديد','balance',points(db,get(db.clients,d.points))),(data,f)=>{const c=get(data.clients,d.points);c.points+=+f.balance-points(data,c)});
 if(d.toggle){
  const x=get(table(db,v),d.toggle);
  modal((x.active?'إيقاف ':'تفعيل ')+x.name,'يؤثر التغيير في خيارات الحجز المتاحة.',data=>{
   const item=get(table(data,v),x.id);item.active=!x.active;validateSchedule(data)
  },'تأكيد')
 }
 if(d.consume)modal('تسجيل صرف وحدة',pair('الصنف',get(db.stock,d.consume).name),data=>{const x=get(data.stock,d.consume);if(!x.count)throw Error('الكمية غير كافية.');x.count--});
 if('hours' in d)modal('الدوام العام',timeField('يفتح','open',db.open)+timeField('يغلق','close',db.close)+'<small>يُعرض تقاطع الدوام العام مع وردية الموظفة.</small>',(data,f)=>{data.open=mins(f.open);data.close=mins(f.close);validateSchedule(data)})
};
dlg.onclick=e=>{if(e.target.closest('[data-dismiss]'))dlg.close()};
$('#reset').onclick=()=>modal('إعادة ضبط التجربة','ستعود بيانات هذا النموذج في المتصفح إلى الأمثلة الافتراضية.',data=>{Object.assign(data,seed());edit='';worker=data.team[0].id;day=today();pick.service=data.services[0].id;pick.staff=worker;pick.start=null;pick.date=today();return 'book'},'إعادة الضبط');
window.addEventListener('hashchange',()=>{if(dlg.open)dlg.close();if(page()!=='book'){pick.start=null;edit=''}render();window.scrollTo(0,0)});
window.addEventListener('storage',e=>{if(e.key===storageKey){db=store.load()||seed();if(!get(db.team,worker))worker=db.team[0].id;if(dlg.open)dlg.close();render();toast('تحدّثت بيانات النموذج من نافذة أخرى.')}});
render();
