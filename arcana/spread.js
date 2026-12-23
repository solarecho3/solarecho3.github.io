export function mount(cards,signal,listen,updateScene,bindWheel){
const $=id=>document.getElementById(id),n=cards.length,guide='motion.html#'
const fan=$('fan'), reduce=matchMedia('(prefers-reduced-motion: reduce)');
const loop=i=>(i%n+n)%n, initial=()=>cards.findIndex(c=>c.id===location.hash.slice(1));
let pos=initial()<0?3:initial(),goal=pos,focus=-1,W,H,extent,raf=0,last=0,drag=null,ignoreClicks=0;
const add=(parent,tag,cls,text)=>{
 const el=document.createElement(tag);
 el.className=cls;
 if(text!=null)el.textContent=text;
 parent.append(el);return el
};
for(const [i,c] of cards.entries()){
 const link=add(fan,'a','card');
 link.href=guide+c.id;link.draggable=false;link.tabIndex=-1;
 link.setAttribute('aria-label',c.id+' · '+c.name);link.dataset.num=i;
 const face=add(link,'div','ink');
 add(face,'div','numeral',c.id);
 const art=add(face,'div','art');
 if(c.art){
   const img=add(art,'img','');
   img.draggable=false;img.alt='';img.decoding='async';
   c.image=img;
 }else{
   add(art,'div','type','Card brief');
   add(art,'blockquote','',c.quote);
   add(art,'div','math',c.math);
 }
 const foot=add(face,'div','caption');
 add(foot,'span','',c.name);add(foot,'small','',c.theme);
 c.link=link;
}
function identify(i){
 if(focus===i)return;
 if(focus>=0){
   const c=cards[focus];c.link.removeAttribute('aria-current');
 }
 focus=i;const c=cards[i];
 c.link.setAttribute('aria-current','true');
 updateScene(c);
}
function render(){
 const front=loop(Math.round(pos));
 identify(front);
 for(const [i,c] of cards.entries()){
   const d=loop(i-pos+n/2)-n/2,r=Math.abs(d),el=c.link;
   if(r>extent+1){el.style.display='none';continue}
   if(c.image&&!c.image.hasAttribute('src')){
      c.image.fetchPriority=front===i?'high':r<2?'auto':'low';c.image.src=c.art;
   }
   if(r>extent){el.style.display='none';continue}
   const lift=Math.min(r,1),s=1-.07*lift-.017*r;
   // The selected card first clears the next one's edge. It then settles
   // under its neighbour. Both travel along the same shallow arc.
   const spread=.485*r+.273*Math.min(1,2*r);
   const x=W*spread*Math.sign(d),y=H*(.028*lift+.011*r*r);
   el.style.display='block';
   el.style.transform='translate(-50%,-50%) translate3d('+x+'px,'+y+'px,0) rotate('+d*4.7+'deg) scale('+s+')';
   el.style.zIndex=String(Math.round(1200-r*100));
   el.style.setProperty('--dim',Math.min(.72,.33*lift+.072*r));
 }
}
function resize(){
 W=Math.min(innerWidth*.693,fan.clientHeight*.83*.62);H=W/.62;
 fan.style.setProperty('--w',W+'px');fan.style.setProperty('--h',H+'px');
 extent=Math.min(n/2-1,Math.ceil(.5*fan.clientWidth/(W*.485))+.4);
 render();
}
function record(){recordCard(cards[loop(Math.round(goal))].id)}
function animate(t){
 const dt=Math.min(45,t-last||16);last=t;
 pos+=(goal-pos)*(1-Math.exp(-dt/71));
 if(Math.abs(pos-goal)<.002){pos=goal;raf=0;last=0}
 else raf=requestAnimationFrame(animate);
 render()
}
function select(target,instant=false){
 goal=Math.round(target);
 record();
 if(instant||reduce.matches){
   cancelAnimationFrame(raf);raf=0;last=0;pos=goal;render();return
 }
 if(!raf){last=performance.now();raf=requestAnimationFrame(animate)}
}
function jump(index,instant=false){select(pos+loop(index-pos+n/2)-n/2,instant)}
listen(window,'hashchange',()=>{if(initial()>=0)jump(initial(),true)});
$('prev').onclick=()=>select(goal-1);
$('next').onclick=()=>select(goal+1);
listen(document,'keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.key==='ArrowLeft'||e.key==='ArrowUp')select(goal-1);
 else if(e.key==='ArrowRight'||e.key==='ArrowDown')select(goal+1);
 else if(e.key==='Home')jump(0,true);
 else if(e.key==='End')jump(n-1,true);
 else if(e.key==='Enter'&&!e.target.closest('a,button'))location.href=guide+cards[focus].id;
 else if(e.key==='Escape')location.href='index.html#home';
 else return;
 e.preventDefault()
});
const recordCard=bindWheel({
 allow:()=>!drag,read:()=>goal,
 select:i=>{
   // Keep the visual gap short even if a flick spans the whole deck.
   pos=Math.max(i-1,Math.min(i+1,pos));
   select(i)
 }
});
fan.onpointerdown=e=>{
 if(e.button!==0||!e.isPrimary)return;
 cancelAnimationFrame(raf);raf=0;last=0;
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,start:pos,t:e.timeStamp,prev:pos,v:0};
};
fan.onpointermove=e=>{
 if(drag?.id!==e.pointerId)return;
 const dx=drag.x-e.clientX,dy=drag.y-e.clientY;
 if(!drag.moved){
    if(Math.max(Math.abs(dx),Math.abs(dy))<6)return;
    drag.axis=Math.abs(dx)>Math.abs(dy)?'x':'y';
    drag.moved=true;fan.setPointerCapture(e.pointerId);fan.classList.add('hold')
 }
 const delta=drag.axis==='x'?dx:dy;
 pos=drag.start+delta/(W*.78);
 drag.v=.35*drag.v+.65*(pos-drag.prev)/Math.max(8,e.timeStamp-drag.t);
 drag.prev=pos;drag.t=e.timeStamp;
 render()
};
function release(e){
 if(drag?.id!==e.pointerId)return;
 const d=drag;drag=null;fan.classList.remove('hold');
 if(d.moved){
   ignoreClicks=performance.now()+230;
   const momentum=e.timeStamp-d.t>100?0:Math.min(.6,Math.max(-.6,d.v*70));
   select(pos+momentum)
 }else select(Math.round(pos))
}
fan.onpointerup=fan.onpointercancel=release;fan.onlostpointercapture=e=>{if(e.target===fan)release(e)};
fan.onclick=e=>{
 if(performance.now()<ignoreClicks){e.preventDefault();return}
 const card=e.target.closest('.card');if(!card)return;
 const i=Number(card.dataset.num);
 if(i!==focus){e.preventDefault();jump(i)}
};
const observer=new ResizeObserver(resize)
observer.observe(fan);resize();record()
signal.addEventListener('abort',()=>{observer.disconnect();cancelAnimationFrame(raf)},{once:true});
return i=>jump(i,true)
}
