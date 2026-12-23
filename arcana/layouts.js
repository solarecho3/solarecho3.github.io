import {mount as spread} from './spread.js?v=back61'
import {mount as stack} from './stack.js?v=frame31'
const layouts={spread,stack}
const buttons=document.querySelectorAll('#layout button')
// The edition stays fixed in both views, outside the 22 selectable cards.
const edition=deckEditions[currentEdition]
const sample=document.createElement('div')
sample.className='editionBack'
sample.dataset.edition=currentEdition
sample.setAttribute('role','img')
sample.setAttribute('aria-label',edition.name+' · '+edition.label+' · Edition '+edition.edition+' · v'+edition.version+' · Card back')
sample.append(deckBack(edition))
let current,controller

// One detent is normally 100 CSS pixels in Chrome, 120 on some mice,
// three lines, or one page. Count coalesced detents and retain fractional
// motion. Neither elapsed time nor flick speed can generate a step.
function bindWheel(listen,signal,{allow,read,select,bound=i=>i}){
  let last=-Infinity,axis,dir,remainder=0,frame=0,target
  // Browsers rate-limit replaceState. Publish the first selection and the
  // settled hash without ever rate-limiting the cards themselves.
  let pending='',timer=0,written=-Infinity
  function publish(){
    clearTimeout(timer)
    if(pending&&pending!==location.hash){
      history.replaceState(null,'',pending)
      written=performance.now()
    }
    pending=''
  }
  function record(id){
    pending='#'+id
    if(!frame||performance.now()-written>=400)return publish()
    clearTimeout(timer)
    timer=setTimeout(publish,75)
  }
  function flush(){
    cancelAnimationFrame(frame)
    if(target!==read())select(target)
    frame=0
  }
  function reset(){
    if(frame)flush()
    publish()
    remainder=0
  }
  listen(window,'pointerdown',reset,{capture:true})
  listen(window,'keydown',reset,{capture:true})
  listen(window,'click',reset,{capture:true})
  listen(window,'pagehide',reset)
  signal.addEventListener('abort',reset,{once:true})
  listen(window,'hashchange',()=>{
    cancelAnimationFrame(frame)
    clearTimeout(timer)
    pending=''
    frame=remainder=0
  })
  listen(window,'wheel',e=>{
    const mode=e.deltaMode,horizontal=Math.abs(e.deltaX)>Math.abs(e.deltaY)
    const d=horizontal?e.deltaX:e.deltaY
    if(!d||e.ctrlKey||e.metaKey||!allow(e,horizontal))return
    e.preventDefault()
    const sign=Math.sign(d),amount=Math.abs(d)
    if(e.timeStamp-last>230||dir!==sign||axis!==horizontal)remainder=0
    dir=sign;axis=horizontal;last=e.timeStamp
    const unit=mode===2?1:mode===1?3:amount%120===0&&amount%100!==0?120:100
    const from=frame?target:read()
    if(bound(from+dir)===from){remainder=0;return}
    remainder+=amount/unit
    // A little play near the detent. Keep the signed difference so a
    // sustained stream of small deltas still costs a full unit per card.
    const steps=Math.floor(remainder+.1)
    if(!steps)return
    remainder-=steps
    target=bound(from+steps*dir)
    if(bound(target+dir)===target)remainder=0
    // Move on the first click. Combine extra clicks within the same paint
    // into one render, applying bounds in order even on rapid reversals.
    if(!frame){
      frame=requestAnimationFrame(flush)
      select(target)
    }
  },{passive:false})
  return record
}

// Keep the frame and the slider mounted while the cards change layout.
const markers=document.getElementById('markers')
const read=document.getElementById('read')
const ticks=deckCards.map(c=>{
  const tick=document.createElement('span')
  const icon=document.createElementNS('http://www.w3.org/2000/svg','svg')
  icon.setAttribute('viewBox','0 0 40 40')
  const stroke=document.createElementNS(icon.namespaceURI,'path')
  stroke.setAttribute('d',sigils[c.id])
  icon.append(stroke)
  tick.append(icon,c.id)
  tick.title=c.title
  tick.setAttribute('aria-hidden','true')
  markers.append(tick)
  return tick
})
markers.setAttribute('aria-valuemax',ticks.length)
function identify(c){
  const ordinal=c.index+1
  document.title=c.title+' · Major Arcana · Hyperhuman'
  document.getElementById('count').textContent=String(ordinal).padStart(2,'0')+' / '+ticks.length
  markers.setAttribute('aria-valuenow',ordinal)
  markers.setAttribute('aria-valuetext',c.id+' '+c.title)
  ticks.forEach((tick,i)=>tick.classList.toggle('on',i===c.index))
  read.href='motion.html'+(current==='stack'?'?view=stack':'')+'#'+c.id
  read.textContent='Read '+c.name.replace(/^The /,'the ')
  cardDestination(document.getElementById('openScene'),c)
}
function switchView(mode){
  if(mode===current)return
  controller?.abort()
  controller=new AbortController()
  const {signal}=controller
  const listen=(object,type,fn,options)=>object.addEventListener(type,fn,{...options,signal})
  current=mode
  const url=new URL(location)
  if(mode==='stack')url.searchParams.set('view',mode)
  else url.searchParams.delete('view')
  history.replaceState(null,'',url)
  for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.layout===mode))
  for(const id of ['prev','next'])document.getElementById(id).disabled=false
  const view=document.getElementById('view')
  view.replaceChildren(sample,document.getElementById(mode).content.cloneNode(true))
  scrollTo(0,0)
  const seek=layouts[mode](deckCards.map(card=>({...card})),signal,listen,identify,
    options=>bindWheel(listen,signal,options))
  let last=-1
  function scrub(e){
    const b=markers.getBoundingClientRect()
    const i=Math.max(0,Math.min(ticks.length-1,Math.floor((e.clientX-b.x)*ticks.length/b.width)))
    if(last!==i)seek(i)
    last=i
  }
  listen(markers,'pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return
    markers.setPointerCapture(e.pointerId)
    last=-1
    scrub(e)
  })
  listen(markers,'pointermove',e=>{if(markers.hasPointerCapture(e.pointerId))scrub(e)})
}
buttons.forEach(b=>b.onclick=()=>switchView(b.dataset.layout))
switchView(new URL(location).searchParams.get('view')==='stack'?'stack':'spread')
