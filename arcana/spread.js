const $=id=>document.getElementById(id);
const cards=[{"id":"0","name":"The Fool","theme":"Quantum uncertainty","quote":"He knows the distance to the ledge.","math":"Δx Δp ≥ ℏ/2","art":"deck/0.webp"},{"id":"I","name":"The Magician","theme":"Information theory","quote":"He can answer almost any question the table will let him ask.","math":"H(X) = −Σ pᵢ log₂ pᵢ","art":"deck/1.webp"},{"id":"II","name":"The High Priestess","theme":"Hidden states","quote":"She waits for the star to disappear.","math":"P(x|y) = P(y|x)P(x)/P(y)","art":"deck/2.webp"},{"id":"III","name":"The Empress","theme":"Self-organization","quote":"The first river leaves her eye by accident.","math":"λ = 2π/k","art":"deck/3.webp"},{"id":"IV","name":"The Emperor","theme":"Rotational symmetry","quote":"He has given every orbit a measure and every measure a name.","math":"dL/dt = τ","art":"deck/4.webp"},{"id":"V","name":"The Hierophant","theme":"Resonance","quote":"He knows a note that three strangers recognize.","math":"f₀ = √(k/m) / 2π","art":"deck/5.webp"},{"id":"VI","name":"The Lovers","theme":"Entanglement","quote":"They remember the same beginning differently.","math":"S = −Tr(ρₐ log₂ ρₐ)","art":"deck/6.webp"},{"id":"VII","name":"The Chariot","theme":"Momentum","quote":"He made one decision in an instant.","math":"p = mv","art":"deck/7.webp"},{"id":"VIII","name":"Strength","theme":"Binding energy","quote":"She is the quiet center of a family of dangerous things.","math":"E = Δm c²","art":"deck/8.webp"},{"id":"IX","name":"The Hermit","theme":"Thermal isolation","quote":"He withdrew so he could tell which thoughts were his.","math":"Q = 0","art":"deck/9.webp"},{"id":"X","name":"Wheel of Fortune","theme":"Periodicity","quote":"She tends the return of things.","math":"T = 1/f","art":"deck/10.webp"},{"id":"XI","name":"Justice","theme":"Energy conservation","quote":"She can follow a consequence long after the person who caused it has stopped looking.","math":"ΔE = 0","art":"deck/11.webp"},{"id":"XII","name":"The Hanged Man","theme":"Reference frames","quote":"He gave up the privilege of calling himself stationary.","math":"γ = 1/√(1 − v²/c²)","art":"deck/12.webp"},{"id":"XIII","name":"Death","theme":"Entropy","quote":"Death knows every feature of the person who was here.","math":"S = k ln Ω","art":"deck/13.webp"},{"id":"XIV","name":"Temperance","theme":"Thermal equilibrium","quote":"She is the person who can enter a room full of opposing tempers and stay there until everyone can hear again.","math":"T₁ = T₂","art":null},{"id":"XV","name":"The Devil","theme":"Potential wells","quote":"He offers relief.","math":"F = −∇U","art":null},{"id":"XVI","name":"The Tower","theme":"Critical phenomena","quote":"The architect loved the idea that every part of his creation could feel every other part.","math":"ξ ∝ |T − Tc|^(−ν)","art":null},{"id":"XVII","name":"The Star","theme":"Electromagnetism","quote":"He kneels to catch the reflection of a star.","math":"c = λν","art":"deck/17.webp"},{"id":"XVIII","name":"The Moon","theme":"Wave interference","quote":"She is the part of the Observer that constructs a face out of a sound in the dark.","math":"Δφ = 2π Δx/λ","art":null},{"id":"XIX","name":"The Sun","theme":"Nuclear fusion","quote":"He spent his youth wanting to be seen.","math":"Q = Δm c²","art":null},{"id":"XX","name":"Judgement","theme":"Phase transitions","quote":"For years she was certain she had made no progress.","math":"Q = mL","art":null},{"id":"XXI","name":"The World","theme":"Cosmic expansion","quote":"The Observer has spent the entire journey looking for a place outside the universe from which to see it whole.","math":"H = ȧ/a","art":null}], n=cards.length;
const guide='motion.html#';
const fan=$('fan'), markers=$('markers'), reduce=matchMedia('(prefers-reduced-motion: reduce)');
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
 c.tick=add(markers,'span','',c.id);c.tick.setAttribute('aria-hidden','true');
 c.link=link;
}
function identify(i){
 if(focus===i)return;
 if(focus>=0){
   const c=cards[focus];c.link.removeAttribute('aria-current');c.tick.className='';
 }
 focus=i;const c=cards[i];
 c.tick.className='on';c.link.setAttribute('aria-current','true');
 const a=$('read');a.href=$('back').href=guide+c.id;
 a.textContent='Read '+c.name.replace(/^The /,'the ');
 document.title=c.name+' · Major Arcana · Hyperhuman';
 markers.setAttribute('aria-valuenow',i+1);markers.setAttribute('aria-valuetext',c.id+' '+c.name);
 $('count').textContent=String(i+1).padStart(2,'0');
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
function record(){history.replaceState(null,'','#'+cards[loop(Math.round(goal))].id)}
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
window.addEventListener('hashchange',()=>{if(initial()>=0)jump(initial(),true)});
$('prev').onclick=()=>select(goal-1);
$('next').onclick=()=>select(goal+1);
document.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.key==='ArrowLeft'||e.key==='ArrowUp')select(goal-1);
 else if(e.key==='ArrowRight'||e.key==='ArrowDown')select(goal+1);
 else if(e.key==='Home')jump(0,true);
 else if(e.key==='End')jump(n-1,true);
 else if(e.key==='Enter'&&!e.target.closest('a,button'))location.href=guide+cards[focus].id;
 else if(e.key==='Escape')location.href=$('back').href;
 else return;
 e.preventDefault()
});
let wheel=0,when=-Infinity,advance=-Infinity;
window.addEventListener('wheel',e=>{
 if(e.ctrlKey||e.metaKey||drag)return;
 e.preventDefault();
 const amount=(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*(e.deltaMode===1?20:e.deltaMode===2?100:1);
 const t=performance.now(),gap=t-when;when=t;
 if(gap>132||Math.sign(wheel)!==Math.sign(amount))wheel=0;
 wheel+=amount;
 if(Math.abs(wheel)>=(gap>132?20:78)&&(t-advance>125||gap>75)){
   select(goal+Math.sign(wheel));advance=t;wheel=0
 }
},{passive:false});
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
function scrub(e){
 const b=markers.getBoundingClientRect(),i=Math.max(0,Math.min(n-1,Math.floor((e.clientX-b.x)*n/b.width)));
 jump(i,true);
}
markers.onpointerdown=e=>{markers.setPointerCapture(e.pointerId);scrub(e)};
markers.onpointermove=e=>{if(markers.hasPointerCapture(e.pointerId))scrub(e)};
new ResizeObserver(resize).observe(fan);resize();record();
