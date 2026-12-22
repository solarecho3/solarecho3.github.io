// Canonical navigation for the archive, studio ledger, screening room and art briefs.
;(()=>{
const q=s=>document.querySelector(s)
const offline=location.protocol==='file:',legacy=location.port==='18773'
const home='',gallery=!!q('#library'),studio=!!q('.tiles'),player=!!q('#book')
const target=gallery?'':home+'index.html',show=player?'':home+'motion.html'
const nav=q('header nav')
const slot=(url,title,id,sel=false)=>'<a id="'+id+'" href="'+url+'"'+(sel?' class="sel" aria-current="page"':'')+'>'+title+'</a>'
nav.innerHTML=slot(target+'#home','Archive','archive')+slot(target+'#saved','Saved <span id="count"></span>','savedLink')+
slot(home+'workflow.html','Studio','ledger',studio)+slot(show+'#bishop','Screening room','room')+slot(show+'#0','Art briefs','brief')+
(offline?'':slot(target+'#live','Live <b></b>','arrivals')+slot(home+'activity.html','Activity','activity',!!q('#chart')))
const responsive=document.createElement('style')
responsive.textContent='@media(max-width:800px){header nav{gap:9px!important;font-size:12px!important}}@media(max-width:600px){body header{height:auto!important;min-height:118px;display:flex;flex-wrap:wrap;align-content:center;row-gap:10px;padding-block:12px!important}body header nav{order:5;width:100%;display:grid!important;grid-template-columns:repeat(4,auto)!important;gap:0 5px!important;justify-content:space-between;text-align:left}body header nav a{padding:6px 0!important}header nav a.sel:after{bottom:2px!important}}'
document.head.append(responsive)
nav.setAttribute('aria-label','Arcana workspace')
if(!gallery){
 let count=0
 try{count=JSON.parse(localStorage.arcanaStars||'[]').length}catch{}
 q('#count').textContent=count||''
}
if(studio){
 for(const [id,t] of [['animation','Weave · Flat animation'],['king','The orrery'],['faces','Portrait 05B']])document.getElementById(id).src=works.find(w=>w.title===t).thumb
 for(const row of document.querySelectorAll('.entry')){
  if(row.querySelector('small').textContent==='Brief only'){
    const n=row.querySelector('b').textContent
    const cell=row.querySelector('span')
    const a=document.createElement('a');a.href=show+'#'+n;a.textContent=cell.textContent+' ↗';cell.replaceChildren(a)
  }
 }
}
})()