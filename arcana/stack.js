export function mount(cards,signal,listen,updateScene,bindWheel){
const $=s=>document.querySelector(s), deck=$('#deck'),stage=$('#stage')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const limit=cards.length-1, find=()=>cards.findIndex(r=>r.id===location.hash.slice(1))
  let index=find()<0?3:find(), stack=new Map(), drag=null, lock=0
  const href=i=>'motion.html?view=stack#'+cards[i].id
  function setText(){
    const info=cards[index]
    $('#roman').textContent=info.id
    $('#theme').textContent=info.theme
    $('h1').textContent=info.title
    $('#story').textContent=info.story
    updateScene(info)
    $('.links').hidden=!info.concept
    if(info.concept)$('#art').href=info.concept
    $('#prev').disabled=index===0;$('#next').disabled=index===limit
    recordCard(info.id)
  }
  function make(i){
    const row=cards[i], leaf=document.createElement('a')
    leaf.className='leaf';leaf.href=href(i);leaf.draggable=false;leaf.setAttribute('aria-label','Read '+row.title)
    if(row.cover){
      const img=new Image();img.alt='';img.draggable=false;img.src=row.cover
      leaf.append(img)
    }else{
      const panel=document.createElement('div'), n=document.createElement('b'), text=document.createElement('div'), formula=document.createElement('strong')
      panel.className='verse';n.textContent=row.id;formula.textContent=row.formula
      text.append(formula,row.meaning);panel.append(n,text);leaf.append(panel)
    }
    deck.append(leaf);return leaf
  }
  const rest=d=>'translate('+[0,1.8,2.3,2.9,3.6,3.3][d]+'%,'+[0,2.7,5.1,6.6,8.3,10][d]+'%) rotate('+[-.4,1.1,-1.6,1.6,-.4,.7][d]+'deg) scale('+(1-d*.008)+')'
  const release='translate(-16%,-115%) rotate(-9deg) rotateX(6deg) scale(1.03)'
  function draw(dir=0){
    const before=stack;stack=new Map()
    const anim=dir&&!reduced.matches
    for(let d=0;d<Math.min(6,cards.length-index);d++){
      const i=index+d,el=before.get(i)||make(i),was=before.has(i)
      const from=el.style.transform
      before.delete(i)
      el.style.zIndex=String(10-d)
      el.tabIndex=d?-1:0;el.setAttribute('aria-hidden',d?'true':'false')
      el.classList.toggle('front',d===0)
      const target=rest(d)
      el.style.transform=target
      el.style.filter=d?'brightness('+(.74-.08*d)+')':''
      if(anim){
        if(!d&&dir<0)el.animate([{transform:release,opacity:0},{transform:'translate(-5%,-42%) rotate(-6deg) scale(1.02)',opacity:1,offset:.47},{transform:target,opacity:1}],{duration:415,easing:'cubic-bezier(.23,.46,.22,1)'})
        else if(was)el.animate([{transform:from},{transform:target}],{duration:365,easing:'cubic-bezier(.2,.65,.18,1)'})
        else el.animate([{opacity:0},{opacity:1}],{duration:200})
      }
      stack.set(i,el)
    }
    before.forEach((leaf,i)=>{
      if(anim&&dir>0&&leaf.classList.contains('front')){
        leaf.style.zIndex=11;leaf.tabIndex=-1;leaf.removeAttribute('href');leaf.classList.remove('front');leaf.setAttribute('aria-hidden','true')
        const move=leaf.animate([{transform:leaf.style.transform,opacity:1},{transform:'translate(-6%,-48%) rotate(-6deg) rotateX(4deg) scale(1.04)',opacity:.98,offset:.51},{transform:release,opacity:0}],{duration:380,easing:'cubic-bezier(.38,.05,.31,1)',fill:'forwards'})
        move.onfinish=()=>leaf.remove()
      }else leaf.remove()
    })
    setText()
    if(anim)$('article').animate([{opacity:.34,transform:'translateY('+(dir*6)+'px)'},{opacity:1,transform:'none'}],{duration:275})
  }
  const warm=i=>{if(cards[i]?.cover){let img=new Image();img.src=cards[i].cover}}
  function change(i,force=false,instant=false){
    if(i<0||i>limit||i===index||drag&&!force)return
    const dir=Math.sign(i-index),focus=document.activeElement===stack.get(index)
    index=i;draw(instant?0:dir);warm(index-1)
    if(focus)stack.get(i).focus({preventScroll:true})
  }
  $('#prev').onclick=()=>change(index-1)
  $('#next').onclick=()=>change(index+1)
  listen(window,'keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey)return
    if(e.key==='Escape'){location.href='index.html#home';return}
    if(e.key==='Enter'&&!e.target.closest('button,a')){location.href=href(index);return}
    if(e.key===' '&&e.target.matches('button,a'))return
    const to={ArrowRight:index+1,ArrowDown:index+1,PageDown:index+1,ArrowLeft:index-1,ArrowUp:index-1,PageUp:index-1,Home:0,End:limit,' ':index+(e.shiftKey?-1:1)}[e.key]
    if(to==null)return
    e.preventDefault()
    if(!e.repeat||performance.now()>lock){change(to);lock=performance.now()+340}
  })
  const recordCard=bindWheel({
    allow:()=>!drag,
    read:()=>index,bound:i=>Math.max(0,Math.min(limit,i)),
    select:i=>{
      // Finish an interrupted turn before exposing the new top card.
      const turns=deck.getAnimations({subtree:true})
      for(const turn of turns)turn.cancel()
      for(const leaf of deck.querySelectorAll('.leaf:not([href])'))leaf.remove()
      for(const fade of $('article').getAnimations())fade.cancel()
      change(i,false,turns.length>0||Math.abs(i-index)>1)
    }
  })
  let preventTap=0
  stage.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||e.ctrlKey||e.metaKey)return
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now(),step:0}
    preventTap=0
  })
  listen(window,'pointermove',e=>{
    if(drag?.id!==e.pointerId)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(Math.max(Math.abs(dx),Math.abs(dy))<5&&!drag.step)return
    if(!stage.hasPointerCapture(e.pointerId))stage.setPointerCapture(e.pointerId)
    drag.step=Math.abs(dy)>Math.abs(dx)?-dy:-dx
    const blocked=index===0&&drag.step<0||index===limit&&drag.step>0
    const strength=Math.min(blocked?.12:.7,100/Math.max(1,Math.hypot(dx,dy)))
    if(!reduced.matches)stack.get(index).style.transform='translate('+dx*strength+'px,'+dy*strength+'px) rotate('+(-.4-drag.step*strength*.036)+'deg)'
  })
  function end(e){
    if(drag?.id!==e.pointerId)return
    const {step,t}=drag
    drag=null
    if(!step)return
    preventTap=performance.now()+300
    const ni=index+Math.sign(step),top=stack.get(index)
    if(e.type==='pointerup'&&ni>=0&&ni<=limit&&Math.abs(step)>(performance.now()-t<215?18:37)){change(ni);return}
    const prev=top.style.transform;top.style.transform=rest(0)
    if(!reduced.matches)top.animate([{transform:prev},{transform:rest(0)}],{duration:180,easing:'ease-out'})
  }
  listen(window,'pointerup',end)
  listen(window,'pointercancel',end)
  stage.addEventListener('click',e=>{if(performance.now()<preventTap)e.preventDefault()},true)
  listen(window,'hashchange',()=>change(find(),true))
  draw();warm(index-1)
  return i=>change(i,false,true)
}
