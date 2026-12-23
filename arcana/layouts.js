import {mount as spread} from './spread.js?v=frame31'
import {mount as stack} from './stack.js?v=frame31'
const layouts={spread,stack}
const buttons=document.querySelectorAll('#layout button')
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
// Spine paths keyed by card numeral, shared by both layouts.
const sigils={"0":"M3 30H15V37M11 26L19 16L28 18M17 15L12 9M30 5V15M25 10H35M25 32H26M31 28H32","I":"M20 20C-2 -8 -2 48 20 20C42 -8 42 48 20 20ZM20 3V12M20 28V37M16 33H24","II":"M5 6V34M9 6V34M31 6V34M35 6V34M24 10A11 11 0 1 0 24 30A15 15 0 0 1 24 10Z","III":"M20 37V17M20 26Q4 25 5 10Q20 10 20 26ZM20 31Q36 29 35 15Q20 15 20 31ZM20 17L15 10L20 3L25 10Z","IV":"M6 34V15L20 5L34 15V34ZM6 15H34M11 18V30M17 18V30M23 18V30M29 18V30M4 34H36","V":"M20 3V37M14 9H26M10 15H30M6 21H34M6 26L20 34L34 26M6 31L16 37M34 31L24 37","VI":"M26 20A11 11 0 1 0 4 20A11 11 0 1 0 26 20M36 20A11 11 0 1 0 14 20A11 11 0 1 0 36 20M20 5V35","VII":"M4 32L20 5L36 32L20 24ZM11 34L20 29L29 34M20 5V24M3 20L10 8M37 20L30 8","VIII":"M3 20H9L13 13L17 29L22 6L27 25L31 20H37M7 11Q20 -3 33 11M7 29Q20 43 33 29","IX":"M12 13H28L31 32H9ZM12 13L20 4L28 13M20 16L24 23L20 29L16 23ZM6 36H34","X":"M35 20A15 15 0 1 0 5 20A15 15 0 1 0 35 20M20 5V35M5 20H35M9 9L31 31M9 31L31 9M27 20A7 7 0 1 0 13 20A7 7 0 1 0 27 20","XI":"M20 4V35M5 11H35M9 11L3 25H15L9 11M31 11L25 25H37L31 11M12 35H28","XII":"M4 5H36M20 5V27M10 13L20 23L30 13M25 31A5 5 0 1 0 15 31A5 5 0 1 0 25 31","XIII":"M6 5H34L6 35H34L6 5ZM13 10H27M13 30H27M20 23V25M20 15V17","XIV":"M3 6H19L15 15H7ZM21 25H37L33 34H25ZM11 15Q11 25 21 25M29 25Q29 15 19 15M11 17L29 23","XV":"M5 5L11 12H29L35 5M10 12L20 35L30 12M4 25L20 5L36 25ZM20 12V24","XVI":"M9 35L12 12L18 16L24 10L28 15L31 35ZM23 3L16 21H23L18 32M4 12L8 16M36 12L32 16","XVII":"M20 1L23 16L39 20L23 23L20 39L17 23L1 20L17 16ZM7 7L15 15M25 25L33 33M7 33L15 25M25 15L33 7","XVIII":"M25 4A16 16 0 1 0 25 36A19 19 0 0 1 25 4ZM25 20H37M31 14V26","XIX":"M29 20A9 9 0 1 0 11 20A9 9 0 1 0 29 20M20 2V8M20 32V38M2 20H8M32 20H38M7 7L11 11M29 29L33 33M7 33L11 29M29 11L33 7","XX":"M20 37V5M14 11L20 5L26 11M9 18Q20 29 31 18M5 23Q20 38 35 23M3 12Q20 3 37 12","XXI":"M36 20A16 16 0 1 0 4 20A16 16 0 1 0 36 20M4 20H36M20 4Q3 20 20 36Q37 20 20 4ZM7 11Q20 18 33 11M7 29Q20 22 33 29"}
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
  view.replaceChildren(document.getElementById(mode).content.cloneNode(true))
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
