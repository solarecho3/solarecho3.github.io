const $=s=>document.querySelector(s),v=$('#viewer'),cards={'0':'Fool',I:'Magician',II:'High Priestess',III:'Empress',IV:'Emperor',V:'Hierophant',XVII:'Star',Lab:'Figure studies'}
let cat='',mode='All work',rows=[],pair=[],likes=[],timer,page=0,saved=false
likes=gallerySaves()
const mediaList=[...works]
const restore=document.createElement('button')
restore.id='restorePicks'
restore.textContent='Add missing curator picks'
restore.onclick=()=>{likes=[...new Set([...likes,...arcanaPicks])];storeLikes();draw()}
$('#title').after(restore)
function storeLikes(){try{localStorage.arcanaStars=JSON.stringify(likes)}catch{}}
function mediaIndex(file,title,state,movie=false){
 let i=mediaList.findIndex(w=>w.file===file)
 if(i===-1)i=mediaList.push({file,title,state,type:movie?'Films':'Art'})-1
 return i
}
function pinButton(i){
 const b=document.createElement('button')
 b.dataset.pin=i
 return b
}
function pin(i,ensure=false){
 if(!mediaList[i])return
 if(!pair.includes(i))pair=[...pair.slice(-1),i]
 else if(!ensure)pair=pair.filter(k=>k!==i)
 try{sessionStorage.setItem('compareWorks',JSON.stringify(pair.map(k=>mediaList[k].file)))}catch{}
 sync()
 if(pair.length===2){
  toast('')
  document.querySelectorAll('dialog[open]:not(#viewer)').forEach(d=>d.close())
  show(pair[0],true)
 }else if(pair.length&&!document.querySelector('dialog[open]'))toast('Select + on another work to compare')
}
try{
 const prior=JSON.parse(sessionStorage.getItem('compareWorks'))
 if(Array.isArray(prior))pair=prior.map(src=>works.findIndex(w=>w.file===src)).filter(i=>i>=0).slice(-2)
}catch{}
const shots=[
 ['III','Watershed','Her face becomes a landscape. Rivers of light begin at the corners of her eyes.'],
 ['II','First Light','The outline of a face appears in the light of a hidden star.'],
 ['I','The Fork','A single point of light divides the landscape into possible futures.'],
 ['III','The red throne','An early study in cobalt, vermilion and pomegranates.'],
 ['I','Registration','Two hands bring a hidden structure into focus.']
]
const at=(c,t)=>works.findIndex(x=>x.c===c&&x.title===t)
const id=x=>works.indexOf(x)
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
function hero(p){
 page=(p+shots.length)%shots.length
 const [c,t,copy]=shots[page],i=at(c,t)
 $('#hero').innerHTML=`<img src="${works[i].file}" alt=""><div class="story"><small>${c} &nbsp;/&nbsp; The ${cards[c]} &nbsp; · &nbsp; Selected study</small><h2>${t}</h2><p>${copy}</p><button data-open="${i}">View artwork &nbsp; ↗</button></div><div class="ctrl"><span>0${page+1} &nbsp; / &nbsp; 0${shots.length}</span><button aria-label="Previous feature" data-page="-1">←</button><button aria-label="Next feature" data-page="1">→</button></div>`
}
function toast(s){$('#toast').textContent=s;clearTimeout(timer);timer=setTimeout(()=>$('#toast').textContent='',2400)}
function sync(){
 $('#compare span').textContent=pair.length+'/2';$('#compare').disabled=!pair.length
 $('#count').textContent=likes.length||''
 restore.hidden=!saved||arcanaPicks.every(h=>likes.includes(h))
 document.querySelectorAll('[data-save],[data-pin]').forEach(b=>{
  let saving='save'in b.dataset,i=Number(b.dataset.save??b.dataset.pin),on=saving?likes.includes(works[i].hash):pair.includes(i)
  b.classList.toggle('active',on);b.setAttribute('aria-pressed',on)
  b.title=saving?(on?'Remove from saved':'Save for later'):(on?'Remove from comparison':'Pin for comparison')
  b.ariaLabel=b.title+' · '+mediaList[i].title
  b.textContent=saving?(on?'★':'☆'):b.closest('dialog,.shipbar')?(on?'Unpin':'Compare +'):(on?'✓':'+')
 })
}
const featured=['First Light','The Fork','Weave · Flat animation','The Emperor · Review','The Fool · Spine','The Star · Spine','The red throne','Nocturne','Portrait 05B','Registration','The orrery','Phase Zero','Portrait 05C','Portrait 06a']
function draw(){
 const q=$('#q').value.trim().toLowerCase(),order=$('#sort').value
 rows=works.filter(w=>(!cat||w.c===cat)&&(!saved||likes.includes(w.hash))&&[w.title,w.name,w.state,w.type,w.path].join(' ').toLowerCase().includes(q)&&(mode==='All work'||w.type===mode||mode===w.state))
 const rank=w=>featured.includes(w.title)?featured.indexOf(w.title):200
 rows.sort((x,y)=>order==='new'?y.time-x.time:order==='old'?x.time-y.time:order==='name'?x.title.localeCompare(y.title):cat?0:rank(x)-rank(y))
 $('#trail').textContent=`Collection  /  ${rows.length} ${rows.length===1?'milestone':'milestones'}`
 $('#title').textContent=saved?'Saved works':cat?cards[cat]:'Arcana archive'
 $('#hero').hidden=saved||!!cat||!!q||mode!=='All work'
 $('#filters').innerHTML=['',...Object.keys(cards)].map(c=>`<button data-c="${c}" class="${cat===c?'sel':''}">${c?`${c==='Lab'?'':`<b>${c}</b>`}${cards[c]}`:'All cards'}</button>`).join('')
 $('#modes').innerHTML=['All work','Art','Studies','Films','Covers','Deck','Screening room','Retired'].map(t=>`<button class="${mode===t?'sel':''}" data-mode="${t}">${t==='Art'?'Concept art':t}</button>`).join('')
 $('#results').innerHTML=rows.map(w=>{
  const i=id(w),film=w.type==='Films'
  return `<article><button class="art" data-open="${i}" aria-label="View ${w.title}"><img src="${w.thumb}" alt="" loading="lazy">${film?'<span class="badge">▶ Film</span>':''}</button><div class="meta"><b>${w.c}</b>${w.name} &nbsp; / &nbsp; ${w.state}</div><h3><button data-open="${i}">${w.title}</button></h3><div class="actions"><button data-save="${i}"></button><button data-pin="${i}"></button></div></article>`
 }).join('')||`<div class="empty">${saved&&!likes.length?'Use ☆ to keep works here on this device.':'No milestones match these filters.'} <button id="reset">Show all ↗</button></div>`
 sync()
}
let active,duo=false
function show(i,two=false){
 active=i;duo=two
 let w=mediaList[i],idx=rows.indexOf(w),film=w.type==='Films'
 v.innerHTML=`<div class="row"><small>${two?'Side by side':w.name+' &nbsp; / &nbsp; '+(idx+1)+' of '+rows.length}</small><div class="buttons">${two?'<button data-clear>Clear comparison</button>':`<button data-save="${i}"></button><button data-pin="${i}"></button><a download="${esc(w.path.split('\\').pop())}" href="${w.file}">Download ↓</a>`}<button data-close class="circle" aria-label="Close">×</button></div></div>
 <div class="stage">${(two?pair:[i]).map(j=>`<figure>${mediaList[j].type==='Films'?`<video controls playsinline ${matchMedia("(prefers-reduced-motion:reduce)").matches?"":"autoplay"} muted loop src="${esc(mediaList[j].file)}"></video>`:`<img src="${esc(mediaList[j].file)}" alt="${esc(mediaList[j].title)}">`}<figcaption>${esc(mediaList[j].title)} &nbsp; · &nbsp; ${esc(mediaList[j].state)}</figcaption></figure>`).join('')}</div>
 <div class="row">${two?'<small>Select an image to zoom. Films have separate playback controls.</small>':`<div class="info" title="Asset">${esc(w.source)}</div><div class="buttons"><button data-path>Copy asset link</button><button data-step="-1" class="circle" aria-label="Previous">←</button><button data-step="1" class="circle" aria-label="Next">→</button></div>`}</div>`
 if(!v.open)v.showModal();sync()
}
function step(n){show(id(rows[(rows.indexOf(works[active])+n+rows.length)%rows.length]))}
v.onclose=()=>{v.innerHTML='';if(saved)draw()}
function route(){
 let h=location.hash.slice(1);saved=h==='saved';cat=Object.hasOwn(cards,h)?h:''
 $('#archive').classList.toggle('sel',!saved);$('#savedLink').classList.toggle('sel',saved)
 mode='All work';$('#q').value='';$('#sort').value='featured';draw();window.scrollTo(0,0)
 if(/^pin-[0-9a-f]{18}$/.test(h)){
  const i=works.findIndex(w=>w.hash.slice(0,18)===h.slice(4))
  history.replaceState(null,'','#home')
  if(i>=0)pin(i,true)
 }
 if(h==='weave')show(at('III','Weave · Flat animation'))
 if(h==='faces'){pair=[at('Lab','Portrait 05B'),at('Lab','Portrait 05C')];show(pair[0],true)}
}
document.addEventListener('click',async e=>{
 if(e.target.closest('figure img')){e.target.closest('figure').classList.toggle('zoom');return}
 let b=e.target.closest('button');if(!b)return
 const d=b.dataset
 if('page'in d)hero(page+Number(d.page))
 if('open'in d)show(+d.open)
 if('c'in d){cat=d.c;mode='All work';if(!saved)history.replaceState(null,'','#'+(cat||'home'));draw()}
 if('mode'in d){mode=d.mode;draw()}
 if('pin'in d)pin(+d.pin)
 if('save'in d){let h=works[+d.save].hash;likes=likes.includes(h)?likes.filter(x=>x!==h):[...likes,h];storeLikes();if(saved&&!v.open)draw();else sync()}
 if('path'in d){try{await navigator.clipboard.writeText(new URL(works[active].file,location.href).href);b.textContent='Copied'}catch{let r=document.createRange();r.selectNodeContents(v.querySelector('.info'));getSelection().removeAllRanges();getSelection().addRange(r);b.textContent='Press Ctrl+C'}}
 if('close'in d)v.close()
 if('clear'in d){pair=[];try{sessionStorage.removeItem('compareWorks')}catch{}v.close();sync()}
 if('step'in d)step(+d.step)
 if(b.id==='compare'){if(pair.length===2)show(pair[0],true);else toast('Choose + on a second work')}
 if(b.id==='reset'){history.replaceState(null,'','#home');route()}
})
document.addEventListener('keydown',e=>{
 if(v.open&&!duo&&e.target.tagName!=='VIDEO'&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}
 if(!v.open&&!['#live','#shipped'].includes(location.hash)&&e.key==='/'&&e.target!==$('#q')){e.preventDefault();$('#q').focus()}
})
$('#q').oninput=draw;$('#sort').onchange=draw;onhashchange=route
$('footer').innerHTML=`<span>Hyperhuman &nbsp; / &nbsp; Archive</span><span>${works.length} milestones · ${Math.round(works.reduce((t,w)=>w.size+t,0)/1e6)} MB of studies</span>`
hero(0);route()

;(()=>{
const offline=location.protocol==='file:',api=""
const room='motion.html'
if(offline)return
const ui=document.createElement('section');ui.id='incoming';ui.hidden=true
ui.innerHTML=`<div class="line"><div><small id="connection" role="status">Connecting</small><h1>Live studies</h1></div><div><a class="outline" href="${room}#0">Card guide ↗</a></div></div>
<p>Follow the threads you want to see. Open a work to mark it viewed.</p>
<div class="streambar"><button data-tab="all">All threads</button><button data-tab="watch">Watching</button><button data-tab="new">Unseen</button><button id="ack">Mark visible as seen</button></div>
<div class="inbox"><div id="threads"></div><div id="incomingGrid"></div></div>`
$('main').after(ui)
let data=[],liveKey='',wasUp=false,viewerList=[],shown,tab='all',thread='',seen={},watch=[],loaded=false
const dlg=document.createElement('dialog');dlg.id='arrivalView';ui.after(dlg)
const get=k=>{try{return JSON.parse(localStorage['studio.'+k])}catch{return null}}
const put=(k,x)=>{try{localStorage['studio.'+k]=JSON.stringify(x)}catch{}}
watch=get('watch')||[];seen=get('seen')||{};tab=get('tab')||'all';thread=get('thread')||''
const interesting=x=>watch.includes(x.thread),unread=x=>seen[x.id]!==x.version
const relevant=x=>tab==='watch'?interesting(x):tab==='new'?unread(x):tab==='thread'?thread===x.thread:true
const rowsNow=()=>data.filter(relevant)
const time=x=>new Date(x.at).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})
function stamp(){
 const count=data.filter(x=>unread(x)&&(!watch.length||interesting(x))).length
 $('#arrivals b').textContent=count?count:''
 document.title=(count?'('+count+') ':'')+'Hyperhuman · Arcana Archive'
}
function receipt(x){
 const r=window.releaseBadge?.get(x.version)
 if(!r)return ''
 const date=new Date(r.at).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})
 return '<a href="#shipped" style="color:var(--accent)">Shipped · '+date+' ↗</a>'
}
function showConnection(){
 if(!wasUp)return
 const count=rowsNow().length
 const mode=tab==='thread'?thread:tab==='watch'?'Watching':tab==='new'?'Unseen':'All threads'
 const el=$('#connection')
 el.textContent='●  Snapshot  /  '+mode+'  /  '+count+(count!==data.length?' of '+data.length:'')+' works'
 if(tab!=='all'){
   const reset=document.createElement('button')
   reset.type='button'
   reset.textContent='Show all threads'
   reset.style.cssText='margin-left:1em;text-decoration:underline;color:inherit;font:inherit'
   reset.onclick=()=>pick('all')
   el.append(reset)
 }
}
function display(){
 showConnection()
 stamp();if(ui.hidden)return
 const focus=ui.contains(document.activeElement)?document.activeElement.dataset.keep:null
 const threads=[...new Set([...data.map(x=>x.thread),...watch])].sort((a,b)=>a.localeCompare(b))
 $('#threads').innerHTML=threads.map((t,i)=>{
 const n=data.filter(x=>x.thread===t&&unread(x)).length,w=watch.includes(t)
 return `<div class="topic"><button data-keep="star${i}" data-watch="${i}" aria-label="${w?'Unfollow':'Follow'} ${esc(t)}" aria-pressed="${w}">${w?'★':'☆'}</button><button data-keep="pick${i}" data-choose="${i}" aria-pressed="${tab==='thread'&&thread===t}">${esc(t)} <b>${n||''}</b></button></div>`
 }).join('')
 $('#threads').onclick=e=>{
  const b=e.target.closest('button');if(!b)return
  if(b.dataset.watch!==undefined){
   const t=threads[+b.dataset.watch];watch=watch.includes(t)?watch.filter(x=>x!==t):[...watch,t]
   put('watch',watch);display()
  }else pick('thread',threads[+b.dataset.choose])
 }
 for(const b of ui.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',b.dataset.tab===tab)
 const list=rowsNow()
 $('#ack').disabled=!list.some(unread)
 $('#incomingGrid').innerHTML=list.map((x,i)=>`<article><button class="art" data-choice="${i}" data-keep="x${x.id}" aria-label="Inspect ${esc(x.title)}"><img loading="lazy" src="${api+x.thumb}" alt="">${x.media==='video'?'<span class="badge">▶ Film</span>':''}</button><div class="meta">${esc(x.thread)} ${receipt(x)} ${unread(x)?'<b>NEW</b>':''}</div><h3><button data-choice="${i}">${esc(x.title)}</button></h3><p>${esc(x.note)}</p><div class="when">${time(x)}${x.link?' <a href="'+esc(x.link)+'" target="_blank" rel="noopener">Open study ↗</a>':''}</div></article>`).join('')||`<div class="empty">${!wasUp?'Waiting for the feed.':tab==='watch'?'Select a star beside any thread to follow it here.':tab==='new'?'Everything here has been viewed.':'Waiting for the first proof.'}</div>`
 $('#incomingGrid').querySelectorAll('article').forEach((a,i)=>{
   const x=list[i],actions=document.createElement('div')
   actions.className='actions'
   actions.append(pinButton(mediaIndex(api+x.src,x.title,x.thread,x.media==='video')))
   a.append(actions)
 })
 sync()
 if(focus)ui.querySelector('[data-keep="'+focus+'"]')?.focus({preventScroll:true})
 $('#incomingGrid').onclick=e=>{let el=e.target.closest('[data-choice]');if(!el)return;viewerList=list;inspect(+el.dataset.choice)}
}
function pick(t,s=''){tab=t;thread=s;put('tab',t);put('thread',s);display()}
for(const b of ui.querySelectorAll('[data-tab]'))b.onclick=()=>pick(b.dataset.tab)
$('#ack').onclick=()=>{for(const x of rowsNow())seen[x.id]=x.version;put('seen',seen);display()}
function inspect(i){
 shown=(i+viewerList.length)%viewerList.length
 const orig=viewerList[shown],x=data.find(y=>y.id===orig.id)||orig
 dlg.dataset.title=x.title;const url=api+x.src
 dlg.innerHTML=`<div class="row"><small>${esc(x.thread)} &nbsp; / &nbsp; ${time(x)}</small><div class="buttons">${x.link?'<a href="'+esc(x.link)+'" target="_blank" rel="noopener">Open study ↗</a>':''}<a href="${url}" target="_blank" rel="noopener">Full size ↗</a><button class="circle" aria-label="Close review" id="leave">×</button></div></div><div class="stage"><figure>${x.media==='video'?'<video controls '+(matchMedia('(prefers-reduced-motion:reduce)').matches?'':'autoplay')+' playsinline loop muted src="'+url+'"></video>':'<img alt="'+esc(x.title)+'" src="'+url+'">'}<figcaption>${esc(x.title)} &nbsp; · &nbsp; ${esc(x.note)}</figcaption></figure></div><div class="row"><small>${shown+1} of ${viewerList.length}</small><div class="buttons"><button class="circle" id="older" aria-label="Previous">←</button><button class="circle" id="newer" aria-label="Next">→</button></div></div>`
 dlg.querySelector('.buttons').prepend(pinButton(mediaIndex(url,x.title,x.thread,x.media==='video')))
 sync()
 if(!dlg.open)dlg.showModal()
 $('#leave').onclick=()=>dlg.close();$('#older').onclick=()=>inspect(shown-1);$('#newer').onclick=()=>inspect(shown+1)
 const media=dlg.querySelector('img,video')
 media.addEventListener(x.media==='video'?'loadeddata':'load',()=>{seen[x.id]=x.version;put('seen',seen);stamp()},{once:true})
}
dlg.onclose=()=>{dlg.innerHTML='';display()}
dlg.onkeydown=e=>{if(e.target.tagName!=='VIDEO'&&['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();inspect(shown+(e.key==='ArrowRight'?1:-1))}}
function change(){
 const open=location.hash==='#live'
 ui.hidden=!open;$('main').hidden=open;$('#compare').hidden=false
 if(open){$('nav a').classList.remove('sel');if(v.open)v.close()}else if(dlg.open)dlg.close()
 $('#arrivals').classList.toggle('sel',open);display()
}
addEventListener('hashchange',change);change()
addEventListener('storage',e=>{if(e.key==='studio.watch'||e.key==='studio.seen'){seen=get('seen')||{};watch=get('watch')||[];display()}})
let pending=false
async function refresh(){
 if(pending)return
 pending=true
 try{
 const res=await fetch(api+'updates.json?v=archive22c',{cache:'no-store',signal:AbortSignal.timeout(5000)})
 if(!res.ok)throw Error()
 const next=await res.json()
 const key=next.map(x=>x.id+x.version+x.title+x.note+x.thread+x.at).join('|')
 const arrivals=next.filter(x=>!data.some(y=>x.id===y.id&&x.version===y.version)&&(!watch.length||interesting(x))&&unread(x))

 if(liveKey!==key||!wasUp){
   data=next;liveKey=key;wasUp=true
   if(loaded&&arrivals.length&&!dlg.open&&!v.open)toast(arrivals[0].thread+'  ·  '+arrivals[0].title+(arrivals.length>1?'  +'+(arrivals.length-1):''))
   loaded=true
   let anchor=[...ui.querySelectorAll('article .art')].find(b=>b.getBoundingClientRect().top>=0)
   const keep=anchor?.dataset.keep,y=anchor?.getBoundingClientRect().top
   display()
   if(scrollY>200&&keep&&!dlg.open){let node=ui.querySelector('[data-keep="'+keep+'"]');if(node)scrollBy(0,node.getBoundingClientRect().top-y)}
 }
 }catch{wasUp=false;$('#connection').textContent='Snapshot unavailable · reload to retry'}
 finally{pending=false}
}
refresh();document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
})()
;
;
// Local release history, independently populated from successful Pages runs.
;(()=>{
 const el=document.createElement('section')
 el.id='shipments';el.hidden=true
 document.querySelector('footer').before(el)
 const css=document.createElement('style')
 css.textContent=`#shipments{padding:clamp(25px,5vw,72px) var(--space);font-family:"Hyperhuman Mono",monospace}
 #shipments h1{font-size:clamp(34px,4vw,64px);margin:6px 0 14px;line-height:1.05;letter-spacing:-.035em}
 #shipments small,#shipments time,#shipments p{color:var(--faint);font-size:13px;line-height:1.5}
 #shipments .signal,#shipments a{color:var(--accent)}
 #shipments a:hover{text-decoration:underline}
 #shipments .shipgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,355px),1fr));gap:28px 20px;margin:22px 0 55px}
 #shipments .shipgrid article{min-width:0}
 #shipments .shipdates{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,145px),1fr));gap:14px;margin:15px 0 0;padding-top:12px;border-top:1px solid var(--stroke)}
 #shipments .shipdates dt{font-size:11px;text-transform:uppercase;letter-spacing:.1em;color:var(--faint)}
 #shipments .shipdates dd{margin:5px 0 0;font-size:12px}
 #shipments .shipdates time{display:block;color:var(--fg);margin-bottom:4px;font-size:12px}
 #shipments .shipgrid img{width:100%;height:100%;display:block;object-fit:contain;background:#030509}
 #shipments .capture{display:block;width:100%;aspect-ratio:1.65;overflow:hidden;position:relative}
 #shipments .capture img{position:absolute;inset:0}
 #shipments h3{margin:14px 0 4px;font-size:20px}
 #shipments .shipbar{display:flex;flex-wrap:wrap;gap:7px;margin:17px 0}
 #shipments button:not(.capture),#shipments input,#shipments select{border:1px solid var(--stroke);padding:8px 12px;background:#101318;font:inherit;max-width:100%}
 #shipments .entryline{display:grid;grid-template-columns:minmax(155px,19%) 1fr auto;gap:20px;align-items:center;border-top:1px solid var(--stroke);padding:16px 0;overflow-wrap:anywhere}
 #shipments .entryline button{padding:3px 8px;margin:6px 8px 0 0;font-size:12px}
 #shipments .entryline time{display:block}
 #shipments button:hover{color:var(--accent)}
 #shipments .shipbar input{width:min(100%,400px)}
 #proofBox{padding:0;background:#080a0d;border:1px solid var(--stroke);width:fit-content;max-width:96vw;color:var(--fg)}
 #proofBox::backdrop{background:#000e}
 #proofBox img{max-width:94vw;max-height:78vh;display:block;object-fit:contain;margin:auto}
 #proofBox div{display:flex;justify-content:space-between;align-items:center;padding:12px 16px;gap:18px;flex-wrap:wrap}
 @media(max-width:760px){#shipments .entryline{grid-template-columns:1fr;gap:8px}#shipments .shipbar>*{font-size:14px}#shipments .shipgrid{margin-bottom:35px}}`
 document.head.append(css)
 el.innerHTML=`<small class="signal">GITHUB PAGES &nbsp; / &nbsp; PRODUCTION</small><h1>Shipped</h1>
 <p id="shippedAt"></p><div id="shipCurrent" class="shipgrid"></div>
 <div class="line"><h2>Release history</h2><a href="https://solarecho3.github.io/" target="_blank" rel="noopener">Open site ↗</a></div>
 <div class="shipbar"><select id="shipCard" aria-label="Filter by card"></select><input id="shipSearch" type="search" aria-label="Search releases" placeholder="Search change or commit"></div>
 <p id="shipCount"></p><div id="shipRows"></div>
 <dialog id="proofBox"><img alt=""><div><span></span><button type="button">Close ×</button></div></dialog>`
 const find=s=>el.querySelector(s),box=find('dialog'),link=document.querySelector('#shipped')
 const options={All:"All cards",0:"0 · Fool",I:"I · Magician",II:"II · High Priestess",III:"III · Empress",IV:"IV · Emperor",V:"V · Hierophant",XVII:"XVII · Star",Site:"Site"}
 const select=find('select'),search=find('input')
 for(const tag of ['All','0','I','II','III','IV','V','XVII','Site'])select.add(new Option(options[tag],tag))
 let data=JSON.parse(document.getElementById('releases').textContent)
 function receipts(){
   window.releaseBadge=new Map()
   for(const row of data)for(const view of row.views)for(const version of view.versions||[])window.releaseBadge.set(version,row)
 }
 receipts()
 const date=at=>new Date(at).toLocaleString('en-US',{year:'numeric',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'})
 const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const repo='https://github.com/solarecho3/solarecho3.github.io'
 const refs=r=>'<a target="_blank" rel="noopener" href="'+repo+'/commit/'+r.sha+'">'+r.sha.slice(0,7)+'</a> · <a target="_blank" rel="noopener" href="'+repo+'/actions/runs/'+r.run+'">Pages ↗</a>'
 function milestones(tag,latest){
   const first=data.findLast(row=>row.first?.includes(tag))
   const stamp=(label,r)=>'<div><dt>'+label+'</dt><dd>'+(r?'<time datetime="'+r.at+'">'+date(r.at)+'</time>'+refs(r):'Unverified')+'</dd></div>'
   return '<dl class="shipdates">'+stamp('First ship',first)+stamp('Last ship',latest)+'</dl>'
 }
 function watch(v){
   if(v.label==='Circuit II + Arc Light')return '<a href="motion.html#livewire">Circuit II ↗</a> <a href="motion.html#arc-light">Arc Light ↗</a>'
   const key={"Regalia in Motion":"regalia-motion","Harmonic Woven":"woven","Scintilla Outflow":"outflow"}[v.label]
   return key?'<a href="motion.html#'+key+'" style="margin:auto 6px">Watch ↗</a>':''
 }
 function preview(v){
   return ['wide','phone'].filter(k=>v[k]).map(k=>'<button data-shot="'+v[k]+'" data-caption="'+esc(v.label)+' · '+v.kind+'">'+(k==='wide'?'Desktop':'Phone')+'</button>').join('')
 }
 function render(){
   const seen=new Set()
   let current=''
   for(const r of data)for(const v of r.views){
     if(seen.has(v.tag)||v.tag==='Site')continue
     seen.add(v.tag)
     if(!v.wide&&!v.phone)continue
     const url=v.wide||v.phone
     current+='<article><button class="capture" data-shot="'+url+'" data-caption="'+esc(v.label)+' · '+v.kind+'"><img alt="'+esc(v.label)+'" src="'+url+'"></button><h3>'+options[v.tag]+'</h3><span class="signal">'+esc(v.label)+'</span>'+milestones(v.tag,r)+'<div class="shipbar">'+preview(v)+watch(v)+'</div></article>'
   }
   find('#shippedAt').textContent='Release snapshot · '+date(data[0].at)+' · '+data[0].sha.slice(0,7)+' · Local time'
   find('#shipCurrent').innerHTML=current
   rows()
   for(const a of find('#shipCurrent').querySelectorAll('article')){
    const b=a.querySelector('[data-shot]')
    a.querySelector('.shipbar').append(pinButton(mediaIndex(b.dataset.shot,b.dataset.caption+' · Desktop','Shipped')))
   }
   sync()
 }
 function rows(){
   const list=data.filter(r=>(select.value==='All'||r.tags.includes(select.value))&&[r.title,r.sha,...r.views.map(v=>v.label)].join(' ').toLowerCase().includes(search.value.toLowerCase().trim()))
   find('#shipCount').textContent=list.length+' successful deployments · Local time · Images shown where a release capture exists.'
   find('#shipRows').innerHTML=list.map(r=>'<div class="entryline"><div><small class="signal">'+r.tags.join(' / ')+'</small><time datetime="'+r.at+'">'+date(r.at)+'</time></div><div>'+esc(r.title)+'<div>'+r.views.map(v=>v.wide||v.phone?'<small>'+esc(v.label)+' · '+v.kind+'</small> '+preview(v):'').join(' ')+'</div></div><div>'+refs(r)+'</div></div>').join('')
 }
 el.onclick=e=>{
  const b=e.target.closest('[data-shot]')
  if(!b)return
  box.querySelector('img').src=b.dataset.shot
  box.querySelector('img').alt=box.querySelector('span').textContent=b.dataset.caption
  box.querySelector('[data-pin]')?.remove()
  const size=b.textContent==='Phone'?'Phone':'Desktop'
  box.querySelector('span').after(pinButton(mediaIndex(b.dataset.shot,b.dataset.caption+' · '+size,'Shipped')))
  sync()
  box.showModal()
 }
 box.querySelector('button').onclick=()=>box.close()
 box.onclick=e=>{if(e.target===box)box.close()}
 select.onchange=search.oninput=rows
 function route(){
   const open=location.hash==='#shipped'
   el.hidden=!open
   link.classList.toggle('sel',open)
   if(open){
    document.querySelector('main').hidden=true
    document.querySelector('#archive').classList.remove('sel')
    render()
   }else if(box.open)box.close()
 }
 addEventListener('hashchange',route);route();
})()
