const one=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
const mobile=one('#mobile'),nav=one('nav')
function toggle(open){mobile.setAttribute('aria-expanded',String(open));nav.classList.toggle('shown',open)}
mobile.onclick=()=>toggle(!nav.classList.contains('shown'))
nav.onclick=()=>toggle(false)
document.addEventListener('keydown',e=>{if(e.key==='Escape')toggle(false)})
const entries=all('.entry')
function filter(fn){entries.forEach(e=>e.hidden=!fn(e));one('#empty').hidden=entries.some(e=>!e.hidden)}
const input=one('#query')
if(input)input.oninput=()=>filter(e=>e.querySelector('h3').textContent.includes(input.value.trim()))
all('.choose').forEach((a,i)=>a.onclick=()=>{if(input){input.value=['الشعر','البشرة','الجسم'][i];input.oninput()}else filter(e=>e.textContent.includes('مساج'))})
all('[data-max]').forEach(a=>a.onclick=()=>{all('[data-max]').forEach(b=>b.classList.toggle('on',a===b));filter(e=>+a.dataset.max?+e.dataset.time<=+a.dataset.max:+e.dataset.time>60)})
const modal=one('dialog');all('.photo').forEach(p=>p.onclick=()=>{modal.querySelector('img').src=p.querySelector('img').src;modal.showModal()})
modal.onclick=e=>{if(e.target.tagName!=='IMG')modal.close()}
const salon=one('.s7 .choices a:first-child')
if(salon)salon.onclick=()=>{one('[data-max="999"]').click();filter(e=>!e.textContent.includes('مساج'))}
