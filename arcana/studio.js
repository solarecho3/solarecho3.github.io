// Canonical navigation for the archive, studio ledger, screening room and art briefs.
;(()=>{
const q=s=>document.querySelector(s)
const offline=location.protocol==='file:',legacy=location.port==='18773'
const home='',gallery=!!q('#library'),studio=!!q('.tiles'),player=!!q('#book')
const target=gallery?'':home+'index.html',show=player?'':home+'motion.html'
if(!offline){
 let a=q('header .brand')
 if(!a&&q('header>b')){const b=q('header>b');a=document.createElement('a');b.before(a);a.append(b);a.className='brand';a.style.cssText='color:inherit;padding:0'}
 if(a)a.href='/'
}
const nav=q('header nav')
const slot=(url,title,id,sel=false)=>'<a id="'+id+'" href="'+url+'"'+(sel?' class="sel" aria-current="page"':'')+'>'+title+'</a>'
nav.innerHTML=slot(target+'#home','Archive','archive')+slot(target+'#saved','Saved <span id="count"></span>','savedLink')+
slot(show+'#0','Card guide','brief')+slot(home+'workflow.html','Workflow','ledger',studio)+slot(show+'#woven','Screening room','room')+
(offline?'':slot(target+'#live','Live <b></b>','arrivals'))+slot(target+'#shipped','Shipped','shipped')+(offline?'':slot(home+'activity.html','Activity','activity',!!q('#chart')))
const responsive=document.createElement('style')
responsive.textContent=`
body header nav a{white-space:nowrap}
body header nav{gap:clamp(12px,1.6vw,26px);font-size:14px}
@media(max-width:1250px){body header nav{gap:12px!important;font-size:13px!important}body header nav a{font-size:13px!important}}
@media(max-width:1040px){
 body header{height:auto!important;min-height:96px;display:flex;flex-wrap:wrap;align-content:center;row-gap:9px;padding-block:12px!important}
 body header .brand{font-size:15px;gap:9px}
 body header nav{order:5;display:flex!important;width:100%;justify-content:space-between;gap:5px!important;margin:0}
 body header nav a{padding:6px 0!important}
 body header nav a.sel:after{bottom:1px!important}
}
@media(max-width:740px){
 body header nav{display:grid!important;grid-template-columns:repeat(4,max-content)!important;gap:1px 5px!important;text-align:left}
 body header nav a,body header nav a :is(span,b){font-size:clamp(11px,3.15vw,14px)!important}
}
@media(max-width:350px){body header nav{grid-template-columns:repeat(3,max-content)!important}}
`
document.head.append(responsive)
nav.setAttribute('aria-label','Arcana workspace')
window.arcanaPicks=Object.freeze(["f4816c15f7e28128ec","2cf27a454cce3268f5","cc2faa5fa46fd50254","f8d767376b087cc1e6","9c35075e9ac4a11861","afb2c155a78a33b51c","ee9c4fa577a3c41c14","06ebacb01286547825","aca9be5227fc534159","a3847ab06f8fa28855","b8c1f74b78c739a844","2be5a70736acbfab5e","a42bf5c7878703f245"])
window.gallerySaves=()=>{
 try{
  const ids=JSON.parse(localStorage.getItem('arcanaStars'))
  if(Array.isArray(ids))return ids
 }catch{}
 return [...window.arcanaPicks]
}
if(!gallery){
 let count=gallerySaves().length
 q('#count').textContent=count||''
}
function markPage(){
 const id=gallery?({'#live':'arrivals','#shipped':'shipped','#saved':'savedLink'}[location.hash]||'archive'):studio?'ledger':player?(!q('#book').hidden?'brief':'room'):'activity'
 for(const a of nav.querySelectorAll('a')){
  a.classList.toggle('sel',a.id===id)
  if(a.id===id)a.setAttribute('aria-current','page')
  else a.removeAttribute('aria-current')
 }
}
window.addEventListener('hashchange',()=>setTimeout(markPage,0))
window.addEventListener('DOMContentLoaded',markPage)
if(studio){
 for(const [id,t] of [['animation','Weave · Flat animation'],['king','The orrery'],['faces','Portrait 05B']]){
  const work=works.find(w=>w.title===t)
  if(work)q('#'+id).src=work.thumb
 }
}
})()
