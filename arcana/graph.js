const $=s=>document.querySelector(s),el=(tag,s='',cls='')=>{let e=document.createElement(tag);e.textContent=s;e.className=cls;return e}
const lanes=['Archive','Saved','Workflow','Media','Deck','Live','Shipped'],tints=['#e8c88f','#efac9a','#b1b0ef','#7cc6ee','#b6cca9','#5cdbbd']

let state,latest='',limit=24,selected=null,posting=false
function format(s){return new Date(s.at).toTimeString().slice(0,8)}
function desc(s){return [...new Set([s.item,s.action,s.position].filter(Boolean))].join('   ·   ')}
// Resolve captured IDs only against known gallery items. Never fetch an event field.
const artwork=new Map()
function indexArt(src,preview){
 if(!src||!preview)return
 const name=src.split('/').pop()
 artwork.set(name,preview)
 artwork.set(preview.split('/').pop(),preview)
}
function activityArt(row,entry){
 const key=entry?.asset?.split(',')[0]?.split('?')[0]
 const src=artwork.get(key)||''
 const old=row.querySelector(':scope > .logArt')
 if(old?.getAttribute('src')===src)return
 old?.remove()
 if(!src)return
 const pic=el('img','','logArt')
 pic.alt='';pic.loading=row.id==='cursor'?'eager':'lazy';pic.decoding='async'
 pic.onerror=()=>pic.remove()
 pic.src=src
 row.prepend(pic)
}
function current(){
 const c=state.current,d=c?Math.floor((Date.now()-c.at)/1000):0,active=c&&c.event!=='background'&&d<=8
 $('#at').textContent=state.paused?'Paused':(active?'● Now viewing':'Latest update')+(c?'    /    '+c.page:'')
 $('#age').textContent=c?d<60?Math.max(0,d)+'s ago':new Date(c.at).toLocaleString():''
 $('#now').textContent=c?.item||(state.paused?'Activity paused':'No recent update')
 $('#meta').textContent=c?[c.position,c.over?'Over '+c.over:'',c.action].filter(Boolean).join('   ·   ')||c.page:'Return to the archive to explore.'
}
function mark(s){
 selected=s
 $('#readout').textContent=format(s)+'   /   '+s.event+'   /   '+desc(s)
 document.querySelectorAll('#history button').forEach(b=>b.classList.toggle('sel',b.entry===s))
}
const periods=[['5m',5],['15m',15],['30m',30],['1h',60],['3h',180],['6h',360],['12h',720],['Today',-1],['24h',1440],['7d',10080],['30d',43200],['All',0],['Custom',-2]]
const spans=[1,5,10,15,30,60,120,300,600,900,1800,3600,7200,10800,21600,43200,86400,604800]
const label=n=>n<60?n+'s':n<3600?n/60+'m':n<86400?n/3600+'h':n/86400+'d'
const actions={Releases:['release'],Artifacts:['artifact'],Pages:['page']}
const hues=[...tints,'#e795bb','#a6bbff','#e7de9d','#80cdd1','#ca987f']
const modeButtons=[...document.querySelectorAll('[data-mode]')]
const localTime=t=>new Date(t-new Date(t).getTimezoneOffset()*60000).toISOString().slice(0,16)
const stamp=(t,long=false)=>new Date(t).toLocaleString([], {month:long?'short':undefined,day:long?'numeric':undefined,hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false})
const roman=['0','I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV','XVI','XVII','XVIII','XIX','XX','XXI']
const names=['Fool','Magician','High Priestess','Empress','Emperor','Hierophant','Lovers','Chariot','Strength','Hermit','Wheel','Justice','Hanged Man','Death','Temperance','Devil','Tower','Star','Moon','Sun','Judgement','World']
function series(s){
 if(group==='page')return s.page||'Archive'
 if(group==='event')return s.event
 if(group==='total')return 'Events'
 const a=(s.item||'').trim(),token=a.split(/[\s·/]/)[0],num=roman.indexOf(token)
 if(num>=0)return roman[num]+' · '+names[num]
 if(/^Portrait lab/i.test(a))return 'Portrait lab'
 const n=names.findIndex(k=>a.replace(/^The /,'')===k)
 return n<0?'Other':roman[n]+' · '+names[n]
}
let mode='bars',period=180,group='page',focusName='',picked=null,custom=null
let chartTick=0,refreshMs=30000
const localKey='arcana-history-views-v1'
try{
 const p=JSON.parse(localStorage.getItem(localKey))
 if(p&&modeButtons.some(b=>b.dataset.mode===p.mode)&&periods.some(a=>a[1]===p.period&&a[1]!==-2)){
  mode=p.mode;period=p.period
  if(['page','card','total','event'].includes(p.group))group=p.group
 }
}catch{}
$('#group').value=group
$('#bin').add(new Option('Auto',0))
for(let n of spans)$('#bin').add(new Option(label(n),n))
for(let n of [12,24,48,64,120,240,500,1000,2500,5000])$('#range').add(new Option(n,n))
$('#range').value=64
function resetGraph(){
 limit=24;picked=null;focusName=''
 if(period!==-2)try{localStorage.setItem(localKey,JSON.stringify({mode,period,group}))}catch{}
 if(state)draw()
}
for(const [title,value] of periods){
 let b=el('button',title);b.dataset.time=value
 b.onclick=()=>{
  $('#warning').textContent=''
  if(value===-2){
   $('#from').value=localTime(custom?.[0]??(state?.entries[0]?.at??Date.now())-3600000)
   $('#until').value=localTime(custom?.[1]??(state?.entries[0]?.at??Date.now())+60000)
   if(!custom)custom=[$('#from'),$('#until')].map(c=>new Date(c.value).getTime())
  }
  period=value;resetGraph()
 }
 $('#periods').append(b)
}
$('#apply').onclick=()=>{
 const [l,r]=[$('#from'),$('#until')].map(c=>new Date(c.value).getTime())
 if(!(l<r)){$('#warning').textContent='Choose an end after the start.';return}
 custom=[l,r];$('#warning').textContent='';resetGraph()
}
modeButtons.forEach(b=>b.onclick=()=>{mode=b.dataset.mode;resetGraph()})
for(let id of ['range','group','kind','bin'])$('#'+id).onchange=()=>{group=$('#group').value;resetGraph()}
$('#filter').oninput=resetGraph
$('#clearPick').onclick=()=>{picked=null;limit=24;draw()}
function draw(){
 const path=mode==='path',box=$('#chart'),w=Math.max(box.clientWidth,245),small=w<540
 const now=state.entries[0]?.at??Date.now(),first=state.entries.at(-1)?.at??now-3600000
 let [start,end]=period===-2?custom:[period===-1?new Date(now).setHours(0,0,0,0):period?now-period*60000:Math.min(first,now-1000),now+1]
 const span=end-start
 const matches=actions[$('#kind').value],f=$('#filter').value.trim().toLowerCase()
 const screen=state.entries.filter(s=>s.at>=start&&s.at<end&&(!matches||matches.includes(s.event))&&(!f||(s.page+' '+s.event+' '+desc(s)).toLowerCase().includes(f)))
 let totals=new Map()
 for(const e of screen)totals.set(series(e),1+(totals.get(series(e))||0))
 let keys=[...totals.keys()].sort((a,b)=>group==='page'?lanes.indexOf(a)-lanes.indexOf(b):totals.get(b)-totals.get(a))
 if(!keys.includes(focusName))focusName=''
 const color=k=>hues[(group==='page'?Math.max(0,lanes.indexOf(k)):keys.indexOf(k))%hues.length]
 let active=focusName?[focusName]:keys
 let entries=focusName?screen.filter(s=>series(s)===focusName):screen
 const toggle=(b,yes)=>{b.classList.toggle('sel',yes);b.setAttribute('aria-pressed',yes)}
 modeButtons.forEach(b=>toggle(b,b.dataset.mode===mode))
 for(const b of $('#periods').children)toggle(b,+b.dataset.time===period)
 $('#binLabel').hidden=path;$('#pathLabel').hidden=!path;$('#dates').hidden=period!==-2
 const legend=$('#legend')
 let sig=JSON.stringify([keys,Array.from(totals),focusName,group])
 if(legend.dataset.signature!==sig){
  legend.dataset.signature=sig;legend.replaceChildren()
  for(const k of keys){
   const button=el('button'),dot=el('i')
   dot.style.setProperty('--tint',color(k));button.append(dot,k,el('b',totals.get(k)))
   button.classList.toggle('dim',!!focusName&&focusName!==k);toggle(button,focusName===k)
   button.onclick=()=>{focusName=k===focusName?'':k;picked=null;limit=24;draw()}
   legend.append(button)
  }
 }
 const left=path?(small?93:150):37,right=w-15,bottom=232,top=19,dx=right-left
 const minBin=span/1000/Math.max(1,Math.floor(dx/(small?4:3)))
 const step=spans.find(v=>v>=Math.max(minBin,+$('#bin').value||span/1000/(small?36:82)))||Math.ceil(minBin/86400)*86400
 const dt=step*1000,origin=Math.floor(start/dt)*dt
 const count=Math.ceil((end-origin)/dt)
 const data=path?entries.slice(0,+$('#range').value).reverse():entries
 refreshMs=Math.max(3000,Math.min(30000,dt));chartTick=Math.floor(now/refreshMs)
 const summary=path?data.length+' of '+entries.length+' events':entries.length+' events · '+label(step)+' intervals'+(+$('#bin').value&&step!==+$('#bin').value?' (fit to width)':'')
 $('#summary').textContent=summary+(state.entries.length>=5000&&first>start?' · retained history only':'')
 const rows=Math.max(1,active.length),h=path?Math.max(270,rows*35+38):270
 $('#readout').textContent=''
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 function add(tag,props,root=svg){let e=document.createElementNS(svg.namespaceURI,tag);for(let k in props)e.setAttribute(k,props[k]);root.append(e);return e}
 svg.setAttribute('height',h);svg.style.height=h+'px';svg.setAttribute('aria-label',summary+', earliest at left')
 if(!data.length){box.replaceChildren(el('p',state.entries.length?'No matching activity in this window.':'No project updates in this snapshot.'));picked=null}
 else if(path){
  box.replaceChildren(svg)
  const dataKeys=active.filter(k=>data.some(s=>series(s)===k))
  const y=k=>25+(h-57)*(dataKeys.indexOf(k)+.5)/dataKeys.length
  for(const k of dataKeys){
   add('line',{x1:left-5,y1:y(k),x2:right,y2:y(k),stroke:'#282e39'})
   add('text',{x:small?5:12,y:y(k)+4}).textContent=small?k.slice(0,12):k
  }
  let prev
  data.forEach((s,i)=>{
   let key=series(s),x=left+dx*i/Math.max(1,data.length-1),v=y(key),m=prev?(x+prev.x)/2:x
   if(prev)add('path',{d:'M'+prev.x+' '+prev.v+'C'+m+' '+prev.v+','+m+' '+v+','+x+' '+v,stroke:'#8299b1','stroke-width':1.2,fill:'none',opacity:.58})
   prev={x,v}
   let g=add('g',{tabindex:i===data.length-1?0:-1,role:'button','aria-label':format(s)+' '+desc(s)})
   add('circle',{cx:x,cy:v,r:(s.event==='view'?5:3)*(data.length>dx/8?.58:1),fill:color(key)},g)
   add('circle',{cx:x,cy:v,r:Math.min(12,Math.max(2,dx/data.length*.52)),fill:'transparent',style:'stroke:none'},g)
   g.onclick=g.onfocus=g.onmouseenter=()=>mark(s)
   g.onkeydown=e=>{
    if(e.key==='Enter')mark(s)
    if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();svg.querySelectorAll('g')[i+(e.key==='ArrowRight'?1:-1)]?.focus()}
   }
  })
  selected=data.includes(selected)?selected:data.at(-1)
 }else{
  const bins=Array.from({length:count},()=>({total:0,values:new Map()}))
  for(const s of entries){
   const b=bins[Math.floor((s.at-origin)/dt)],k=series(s)
   b.total++;b.values.set(k,(b.values.get(k)||0)+1)
  }
  let previous=new Map(),peak=1
  for(const b of bins){
   for(const k of active){
    const v=(b.values.get(k)||0)+(mode==='sum'?previous.get(k)||0:0)
    b.values.set(k,v);peak=Math.max(peak,mode==='bars'?b.total:v)
   }
   previous=b.values
  }
  const x=i=>left+dx*i/count,unit=dx/count
  const inc=Math.max(1,Math.ceil(peak/4)),ticks=Math.ceil(peak/inc)
  const y=n=>bottom-(bottom-top)*n/(inc*ticks)
  for(let j=0;j<=ticks;j++){
   add('line',{x1:left,y1:y(j*inc),x2:right,y2:y(j*inc),stroke:'#262e38'})
   add('text',{x:left-9,y:y(j*inc)+4,'text-anchor':'end'}).textContent=j*inc
  }
  if(mode==='bars'){
   bins.forEach((b,i)=>{
    let sum=0
    for(const k of active){
     const n=b.values.get(k)
     if(n)add('rect',{x:x(i)+unit*.09,y:y(sum+n),width:unit*.82,height:y(sum)-y(sum+n),fill:color(k),opacity:.9})
     sum+=n
    }
   })
  }else for(const k of active){
   let line=bins.map((b,i)=>(i?'L':'M')+x(i+.5)+' '+y(b.values.get(k))).join('')
   add('path',{d:line,fill:'none',stroke:color(k),'stroke-width':1.8,'stroke-linejoin':'round'})
   bins.forEach((b,i)=>{if(b.values.get(k)&&(mode==='line'||!i||b.values.get(k)!==bins[i-1].values.get(k)))add('circle',{cx:x(i+.5),cy:y(b.values.get(k)),r:2.5,fill:color(k)})})
  }
  const nt=small?2:Math.min(7,Math.floor(dx/105))
  const tm=t=>span>86400000?new Date(t).toLocaleString([],{month:'short',day:'numeric',...(span<604800000&&!small?{hour:'2-digit',hour12:false}:{})}):format({at:t}).slice(0,step<60?8:5)
  for(let j=0;j<=nt;j++){
   const i=Math.round(j*count/nt)
   add('text',{x:x(i),y:256,'text-anchor':!j?'start':j===nt?'end':'middle'}).textContent=tm(Math.min(end,Math.max(start,origin+i*dt)))
  }
  let ix=Math.floor((picked-origin)/dt)
  if(picked===null||ix<0||ix>=count)picked=null
  const last=bins.findLastIndex(b=>b.total)
  const marker=add('rect',{y:top,height:bottom-top,width:unit,fill:'#fff',opacity:.105})
  const inspect=i=>{
   const b=bins[i],from=Math.max(origin+i*dt,start),to=Math.min(end,origin+(i+1)*dt)
   const parts=active.filter(k=>b.values.get(k)).map(k=>k+' '+b.values.get(k))
   marker.setAttribute('x',x(i))
   $('#readout').textContent=stamp(from,true)+' – '+stamp(to,span>=86400000)+'   /   '+b.total+(b.total===1?' event':' events')+(parts.length?'   /   '+(mode==='sum'?'Running totals · ':'')+parts.join(' · '):'')
   ix=i
  }
  const choose=i=>{picked=picked===origin+i*dt?null:origin+i*dt;limit=24;draw()}
  inspect(picked===null?last:ix)
  if(picked!==null)entries=entries.filter(s=>s.at>=picked&&s.at<picked+dt)
  const at=e=>Math.min(count-1,Math.max(0,Math.floor((e.clientX-svg.getBoundingClientRect().x-left)/unit)))
  svg.onpointermove=e=>{if(picked===null&&e.pointerType==='mouse')inspect(at(e))}
  svg.onpointerleave=()=>{if(picked===null)inspect(last)}
  svg.onclick=e=>choose(at(e))
  svg.tabIndex=0;svg.style.cursor='crosshair'
  svg.onkeydown=e=>{
   if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();inspect(Math.min(count-1,Math.max(0,ix+(e.key==='ArrowLeft'?-1:1))))}
   if(e.key==='Enter'){choose(ix);$('#chart svg')?.focus()}
   if(e.key==='Escape')$('#clearPick').click()
  }
  box.replaceChildren(svg)
 }
 $('#clearPick').hidden=picked===null
 const list=$('#history');list.replaceChildren()
 for(let s of entries.slice(0,limit)){
  const button=el('button'),lane=el('span',s.page)
  lane.style.color=color(series(s))
  button.append(el('span',stamp(s.at,span>86400000),'stamp'),lane,el('span',s.event,'phase'),el('span',desc(s)))
  button.title=new Date(s.at).toLocaleString();button.entry=s;button.onclick=()=>{mark(s);$('#chart').scrollIntoView({block:'center'})}
  activityArt(button,s)
  list.append(button)
 }
 if(data.length&&path)mark(selected)
 $('#moreLog').hidden=entries.length<=limit
}
$('#moreLog').onclick=()=>{limit+=50;draw()}
addEventListener('resize',()=>state&&draw())
fetch('activity.json?v=realm21-6245742',{cache:'no-store'}).then(r=>r.json()).then(d=>{state=d;current();activityArt($('#cursor'),d.current);$('#at').textContent='Latest project update';draw()})
// Project changes from this static publication only.
;(()=>{
 const list=$('#inRows'),filters=['All','New','Live','Archive','Shipped','Cards','Pages']
 const storageKey='arcana.inbox.read.1'
 function read(){try{return new Set(JSON.parse(localStorage.getItem(storageKey)||'[]'))}catch{return new Set()}}
 let seen=read(),lane='All',take=36,shown=[],changes=[],pending=false
 const sources={Live:[],Archive:[],Shipped:[],Pages:[]},unavailable=new Set()
 const styleDate=new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})
 const remember=ids=>{
  for(const id of ids)seen.add(id)
  try{localStorage.setItem(storageKey,JSON.stringify([...seen].slice(-4500)))}catch{}
 }
 const thumb=(s)=>s==='deck/13.webp'||/^plates\/(?:[a-f0-9]{18}(-sm)?|scene-(?:0|2|3|4|17))\.(jpg|png)$/.test(s)?s:''
 function compile(){
   const records=[]
   const ids=new Map(sources.Archive.map(x=>[x.file,x.hash]))
   artwork.clear()
   for(const x of [...sources.Archive,...Object.values(window.conceptSeries||{}).flatMap(g=>g.items).filter(x=>!ids.has(x.file))]){
     indexArt(x.file,thumb(x.thumb))
     const r={key:'a'+x.hash,pick:x.hash,at:(x.added||x.time||1797975919)*1000,title:x.title,group:'Archive',label:x.name,note:x.series?"Added · "+x.source:/^screening room$/i.test(x.state)?'Media':x.state,img:thumb(x.thumb),url:'index.html?work='+x.hash+'#home'}
     if(x.realm&&x.c==='XIII'){
       r.label='XIII · Death'
       r.url='motion.html#XIII'
       r.note=x.note
     }
     records.push(r)
   }
   for(const x of sources.Shipped){
     for(const v of x.views)for(const image of [v.wide,v.phone]){
       indexArt(image,thumb(image))
       const file=image?.match(/^plates\/([a-f0-9]{18})\.(?:jpg|png)$/)
       if(file&&!ids.has(image))ids.set(image,'ship-'+file[1])
     }
     for(const v of x.shots||[])indexArt(v.file,thumb(v.preview))
     const r={key:'r'+x.sha,at:Date.parse(x.at),title:x.views.map(v=>v.label).join(' · ')||x.title,card:x.first?.some(t=>t!=='Arcana'&&t!=='Site'),group:'Shipped',label:x.tags.join(' + '),note:x.sha.slice(0,7)+' · '+x.title,img:thumb(x.shots?.[0]?.preview||x.views[0]?.wide),url:'index.html?release='+x.sha+'#shipped'}
     const media=x.shots?.find(v=>v.preview===r.img)?.file||x.views.find(v=>v.wide===r.img)?.wide
     const plate=media?.match(/^plates\/([a-f0-9]{18})\.(?:jpg|png)$/)
     if(plate)r.pick=ids.get(media)||'ship-'+plate[1]
     records.push(r)
   }
   for(const x of sources.Live){
     indexArt(x.src,thumb(x.thumb))
     const r={key:'l'+x.version,pick:ids.get(x.src)||'live-'+x.id,at:x.at,title:x.title,group:'Live',label:x.thread,note:x.note,img:thumb(x.thumb),url:'index.html?post='+x.id+'#live'}
     records.push(r)
   }
   if(state){
     activityArt($('#cursor'),state.current)
     for(const row of document.querySelectorAll('#history button'))activityArt(row,row.entry)
   }
   records.push(...sources.Pages)
   changes=records.sort((a,b)=>b.at-a.at)
   drawList()
 }
 const tabs=$('#inTabs')
 for(const f of filters){
   const b=el('button',f);b.onclick=()=>{lane=f;take=36;list.scrollTop=0;drawList()};tabs.append(b)
 }
 function syncPicks(){
   const likes=gallerySaves(),pins=galleryPins()
   updateTools(likes.length,pins.length)
   for(const b of list.querySelectorAll('.inPicks button')){
     const save='save' in b.dataset
     markPick(b,save,(save?likes:pins).includes(b.dataset.save||b.dataset.pin),b.parentNode.dataset.work,true)
   }
 }
 function inboxRow(row,r){
   if(!r.pick)return row
   const box=el('div','','inItem'),tools=el('span','','inPicks')
   tools.dataset.work=r.title
   for(const action of ['save','pin']){
     const b=el('button')
     b.type='button';b.dataset[action]=r.pick
     b.onclick=()=>{
       const save=action==='save'
       if(writeIDs(save?'arcanaStars':'arcanaPins',nextIDs(save?gallerySaves():galleryPins(),r.pick)))syncPicks()
       else $('#inInfo').textContent='Device storage unavailable'
     }
     tools.append(b)
   }
   box.append(row,tools)
   return box
 }
 addEventListener('storage',e=>{if(e.key==='arcanaStars'||e.key==='arcanaPins')syncPicks()})
 function drawList(){
   const needle=$('#findIn').value.toLowerCase().trim().split(/\s+/)
   const fresh=x=>x.key&&!seen.has(x.key)
   const all=changes.filter(x=>(lane==='All'||(lane==='Cards'&&x.card)||(lane==='New'?fresh(x):x.group===lane))&&needle.every(s=>[x.title,x.group===lane?'':x.group,x.label,x.note].join(' ').toLowerCase().includes(s)))
   shown=all.slice(0,take)
   ;[...tabs.children].forEach((b,i)=>{b.setAttribute('aria-pressed',filters[i]===lane);if(i===1)b.textContent='New · '+changes.filter(fresh).length})
   $('#inInfo').textContent=all.length.toLocaleString()+' updates'+(unavailable.size?' · Reconnecting to '+[...unavailable].join(', '):'')
   $('#inMore').hidden=all.length<=take
   $('#inRead').disabled=!shown.some(fresh)
   const prior=list.scrollTop,focused=document.activeElement.closest('#inRows a')?.href, focusedKey=document.activeElement.closest('#inRows .inPicks button')?.dataset
   const fragment=document.createDocumentFragment()
   for(const r of shown){
     const row=el('a','',r.group.toLowerCase().split(' ')[0]+(fresh(r)?' fresh':''))
     row.href=r.url;row.setAttribute('aria-label',r.group+' · '+r.title+' · '+styleDate.format(r.at))
     const time=el('time',styleDate.format(r.at));time.dateTime=new Date(r.at).toISOString();time.title=new Date(r.at).toLocaleString()
     const name=el('strong',r.title)
     if(r.note)name.append(el('small',r.note))
     const mark=el('span',r.group==='Pages'?'↗':'·','sign')
     let art=mark
     if(r.img){art=el('img','','logArt');art.alt='';art.loading='lazy';art.onerror=()=>art.replaceWith(mark);art.src=r.img}
     row.append(el('i'),art,el('small',(r.card?'New card':r.group)+(r.label?' / '+r.label:''),'lane'),name,time)
     row.addEventListener('click',()=>{if(r.key){remember([r.key]);row.classList.remove('fresh')}})
     fragment.append(inboxRow(row,r))
   }
   if(!shown.length)fragment.append(el('p',lane==='New'?'No new proofs, milestones or releases.':'No matching updates.'))
   list.replaceChildren(fragment);list.scrollTop=prior
   syncPicks()
   if(focusedKey)[...list.querySelectorAll('.inPicks button')].find(b=>focusedKey.save?b.dataset.save===focusedKey.save:b.dataset.pin===focusedKey.pin)?.focus({preventScroll:true})
   if(focused)[...list.querySelectorAll('a')].find(a=>a.href===focused)?.focus({preventScroll:true})
 }
 $('#inRead').onclick=()=>{remember(shown.map(x=>x.key).filter(Boolean));drawList()}
 $('#inMore').onclick=()=>{take+=48;drawList()}
 $('#findIn').oninput=()=>{take=36;list.scrollTop=0;drawList()}
 let refreshAt=0

 // Track individual page revisions instead of treating each Pages rebuild as a change to every file.
 const pages=[["Archive","index.html#home","index.html"],["Deck","deck.html#0","guide-art.js"],["Media","index.html#films","motion.html"],["Workflow","workflow.html","workflow.html"],["Activity","activity.html#inbox","activity.html"],["Arcana navigation","index.html#home","studio.js"],["Roadmap","roadmap.html","roadmap.html"],["Workshop","workshop.html","workshop.html"]]
 const revisions={"index.html":1798524964000,"guide-art.js":1798467050000,"motion.html":1798590862000,"workflow.html":1798467050000,"activity.html":1798524964000,"studio.js":1798467050000,"roadmap.html":1798467050000,"workshop.html":1798467050000}
 sources.Pages=pages.map(([title,url,file])=>({key:'p'+file+revisions[file],at:revisions[file],title,url,group:'Pages',note:'Page revision'}))
 async function update(){
  if(document.hidden||pending||Date.now()<refreshAt)return
  pending=true
  let changed=false
  async function collect(name,url,parse){
    try{
     const res=await fetch(url,{cache:'no-cache',signal:AbortSignal.timeout(6500)})
     if(!res.ok)throw Error()
     const arr=parse(await res.text())
     if(!Array.isArray(arr))throw Error()
     if(unavailable.delete(name)||JSON.stringify(arr)!==JSON.stringify(sources[name])){sources[name]=arr;changed=true}
    }catch{changed=changed||!unavailable.has(name);unavailable.add(name)}
  }
  await Promise.all([collect('Live','updates.json?v=realm21-6245742',JSON.parse),
   collect('Archive','milestones.js?v=realm21-6245742',s=>JSON.parse(s.slice(s.indexOf('=')+1).trim().replace(/;$/,''))),
   collect('Shipped','index.html?v=realm21-6245742',s=>JSON.parse(s.split('<script id="releases" type="application/json">')[1].split('</script>')[0]))
  ])
  pending=false
  refreshAt=Date.now()+(unavailable.size?30000:180000)
  if(changed)compile()

 }
 addEventListener('storage',e=>{if(e.key==='arcanaPins'||e.key==='arcanaStars')syncPicks();if(e.key===storageKey){seen=read();drawList()}})
 addEventListener('pageshow',()=>{seen=read();drawList();update()})
 document.addEventListener('visibilitychange',update)
 update();setInterval(update,30000)
})()
