const $=s=>document.querySelector(s),v=$('#viewer'),cards={'0':'Fool',I:'Magician',II:'High Priestess',III:'Empress',IV:'Emperor',V:'Hierophant',XVII:'Star',Lab:'Figure studies'}
let cat='',mode='All work',rows=[],pair=[],likes=[],timer,page=0,saved=false
try{likes=JSON.parse(localStorage.arcanaStars||'[]')}catch{}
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
 document.querySelectorAll('[data-save],[data-pin]').forEach(b=>{
  let saving='save'in b.dataset,i=Number(b.dataset.save??b.dataset.pin),on=saving?likes.includes(works[i].hash):pair.includes(i)
  b.classList.toggle('active',on);b.setAttribute('aria-pressed',on)
  b.title=saving?(on?'Remove from saved':'Save for later'):(on?'Remove from comparison':'Pin for comparison')
  b.ariaLabel=b.title+' · '+works[i].title
  b.textContent=saving?(on?'★':'☆'):b.closest('dialog')?(on?'Unpin':'Compare +'):(on?'✓':'+')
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
  return `<article><button class="art" data-open="${i}" aria-label="View ${w.title}"><img src="${w.thumb}" alt="" loading="lazy">${film?'<span class="badge">▶ Film</span>':''}</button><div class="meta"><b>${w.c}</b>${w.name} &nbsp; / &nbsp; ${w.state}</div><h3><button data-open="${i}">${w.title}</button></h3><div class="actions"><button data-save="${i}"></button>${film?'':`<button data-pin="${i}"></button>`}</div></article>`
 }).join('')||`<div class="empty">${saved&&!likes.length?'Use ☆ to keep works here on this device.':'No milestones match these filters.'} <button id="reset">Show all ↗</button></div>`
 sync()
}
let active,duo=false
function show(i,two=false){
 active=i;duo=two
 let w=works[i],idx=rows.indexOf(w),film=w.type==='Films'
 v.innerHTML=`<div class="row"><small>${two?'Side by side':w.name+' &nbsp; / &nbsp; '+(idx+1)+' of '+rows.length}</small><div class="buttons">${two?'<button data-clear>Clear comparison</button>':`<button data-save="${i}"></button>${film?'':`<button data-pin="${i}"></button>`}<a download="${esc(w.path.split('\\').pop())}" href="${w.file}">Download ↓</a>`}<button data-close class="circle" aria-label="Close">×</button></div></div>
 <div class="stage">${(two?pair:[i]).map(j=>`<figure>${works[j].type==='Films'?`<video controls playsinline autoplay muted loop src="${works[j].file}"></video>`:`<img src="${works[j].file}" alt="${works[j].title}">`}<figcaption>${works[j].title} &nbsp; · &nbsp; ${works[j].state}</figcaption></figure>`).join('')}</div>
 <div class="row">${two?'<small>Click either image to inspect at full size</small>':`<div class="info" title="Asset">${esc(w.source)}</div><div class="buttons"><button data-path>Copy asset link</button><button data-step="-1" class="circle" aria-label="Previous">←</button><button data-step="1" class="circle" aria-label="Next">→</button></div>`}</div>`
 if(!v.open)v.showModal();sync()
}
function step(n){show(id(rows[(rows.indexOf(works[active])+n+rows.length)%rows.length]))}
v.onclose=()=>{v.innerHTML='';if(saved)draw()}
function route(){
 let h=location.hash.slice(1);saved=h==='saved';cat=Object.hasOwn(cards,h)?h:''
 $('nav a').classList.toggle('sel',!saved);$('nav a:nth-child(2)').classList.toggle('sel',saved)
 mode='All work';$('#q').value='';$('#sort').value='featured';draw();window.scrollTo(0,0)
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
 if('pin'in d){let i=+d.pin;pair=pair.includes(i)?pair.filter(k=>k!==i):[...pair.slice(-1),i];sync();if(pair.length===2)show(pair[0],true);else if(pair.length&&!v.open)toast('Select + on another work to compare')}
 if('save'in d){let h=works[+d.save].hash;likes=likes.includes(h)?likes.filter(x=>x!==h):[...likes,h];try{localStorage.arcanaStars=JSON.stringify(likes)}catch{}if(saved&&!v.open)draw();else sync()}
 if('path'in d){try{await navigator.clipboard.writeText(new URL(works[active].file,location.href).href);b.textContent='Copied'}catch{let r=document.createRange();r.selectNodeContents(v.querySelector('.info'));getSelection().removeAllRanges();getSelection().addRange(r);b.textContent='Press Ctrl+C'}}
 if('close'in d)v.close()
 if('clear'in d){pair=[];v.close();sync()}
 if('step'in d)step(+d.step)
 if(b.id==='compare'){if(pair.length===2)show(pair[0],true);else toast('Choose + on a second image')}
 if(b.id==='reset'){history.replaceState(null,'','#home');route()}
})
document.addEventListener('keydown',e=>{
 if(v.open&&!duo&&e.target.tagName!=='VIDEO'&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}
 if(!v.open&&location.hash!=='#live'&&e.key==='/'&&e.target!==$('#q')){e.preventDefault();$('#q').focus()}
})
$('#q').oninput=draw;$('#sort').onchange=draw;onhashchange=route
$('footer').innerHTML=`<span>Hyperhuman &nbsp; / &nbsp; Archive</span><span>${works.length} milestones · ${Math.round(works.reduce((t,w)=>w.size+t,0)/1e6)} MB of studies</span>`
hero(0);route()

;(()=>{
const offline=location.protocol==='file:',api=""
const room='motion.html'
if(offline)return
const ui=document.createElement('section');ui.id='incoming';ui.hidden=true
ui.innerHTML=`<div class="line"><div><small id="connection" role="status">Connecting</small><h1>Live studies</h1></div><div><a class="outline" href="${room}#VI">Art briefs ↗</a></div></div>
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
function display(){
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
 $('#incomingGrid').innerHTML=list.map((x,i)=>`<article><button class="art" data-choice="${i}" data-keep="x${x.id}" aria-label="Inspect ${esc(x.title)}"><img loading="lazy" src="${api+x.thumb}" alt="">${x.media==='video'?'<span class="badge">▶ Film</span>':''}</button><div class="meta">${esc(x.thread)} ${unread(x)?'<b>NEW</b>':''}</div><h3><button data-choice="${i}">${esc(x.title)}</button></h3><p>${esc(x.note)}</p><div class="when">${time(x)}${x.link?' <a href="'+esc(x.link)+'" target="_blank" rel="noopener">Open study ↗</a>':''}</div></article>`).join('')||`<div class="empty">${!wasUp?'Waiting for the feed.':tab==='watch'?'Select a star beside any thread to follow it here.':tab==='new'?'Everything here has been viewed.':'Waiting for the first proof.'}</div>`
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
 if(!dlg.open)dlg.showModal()
 $('#leave').onclick=()=>dlg.close();$('#older').onclick=()=>inspect(shown-1);$('#newer').onclick=()=>inspect(shown+1)
 const media=dlg.querySelector('img,video')
 media.addEventListener(x.media==='video'?'loadeddata':'load',()=>{seen[x.id]=x.version;put('seen',seen);stamp()},{once:true})
}
dlg.onclose=()=>{dlg.innerHTML='';display()}
dlg.onkeydown=e=>{if(e.target.tagName!=='VIDEO'&&['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();inspect(shown+(e.key==='ArrowRight'?1:-1))}}
function change(){
 const open=location.hash==='#live'
 ui.hidden=!open;$('main').hidden=open;$('#compare').hidden=open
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
 const res=await fetch(api+'updates.json',{cache:'no-cache',signal:AbortSignal.timeout(5000)})
 if(!res.ok)throw Error()
 const next=await res.json()
 const key=next.map(x=>x.id+x.version).join('|')
 const arrivals=next.filter(x=>!data.some(y=>x.id===y.id&&x.version===y.version)&&(!watch.length||interesting(x))&&unread(x))
 $('#connection').textContent='●  Live   /   '+next.length+' works'
 if(liveKey!==key||!wasUp){
   data=next;liveKey=key;wasUp=true
   if(loaded&&arrivals.length&&!dlg.open&&!v.open)toast(arrivals[0].thread+'  ·  '+arrivals[0].title+(arrivals.length>1?'  +'+(arrivals.length-1):''))
   loaded=true
   let anchor=[...ui.querySelectorAll('article .art')].find(b=>b.getBoundingClientRect().top>=0)
   const keep=anchor?.dataset.keep,y=anchor?.getBoundingClientRect().top
   display()
   if(scrollY>200&&keep&&!dlg.open){let node=ui.querySelector('[data-keep="'+keep+'"]');if(node)scrollBy(0,node.getBoundingClientRect().top-y)}
 }
 }catch{wasUp=false;$('#connection').textContent='Live updates paused · reconnecting'}
 finally{pending=false}
}
refresh();setInterval(()=>{if(!document.hidden&&location.hash==="#live")refresh()},60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
})()
