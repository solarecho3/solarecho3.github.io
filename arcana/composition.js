window.ArcanaGraph=(()=>{
 const NS='http://www.w3.org/2000/svg'
 const icons={
 lore:'M12 1 14 10 23 12 14 14 12 23 10 14 1 12 10 10Z M5 5 8 8 M16 16 19 19 M5 19 8 16 M16 8 19 5',
 reference:'M3 4H21V20H3Z M3 17 9 11 14 16 17 13 21 17 M16 7a2 2 0 1 0 .01 4a2 2 0 1 0-.01-4',
 drawing:'M3 19Q10 19 12 12T21 5 M3 5H7V9H3Z M17 15H21V19H17Z M5 9 10 15 M14 9 19 15',
 proof:'M2 12Q12 -2 22 12Q12 26 2 12Z M12 8a4 4 0 1 1-.01 8a4 4 0 1 1 .01-8',
 verdict:'M12 1 22 12 12 23 2 12Z M7 12 11 16 17 8',
 build:'M3 7 12 2 21 7 21 17 12 22 3 17Z M3 7 12 12 21 7 M12 12V22 M7 5 17 10',
 film:'M5 4H19V20H5Z M10 8 16 12 10 16Z',
 retry:'M6 6A9 9 0 1 1 3 14 M5 1 5 7 11 7 M12 7V12L16 15',
 release:'M12 2 21 7V17L12 22 3 17V7Z M12 6 17 12 12 18 7 12Z M12 2V6 M12 18V22',
 studio:'M12 1V5M12 19V23M1 12H5M19 12H23M12 4a8 8 0 1 1-.01 16A8 8 0 0 1 12 4ZM12 8l4 4-4 4-4-4Z',
 pen:'M3 21 7 9l9-4 3 3-4 9Z M3 21l7-7 M10 14a2 2 0 1 1 3-3 2 2 0 0 1-3 3ZM15 3l6 6',
 note:'M4 3H20V15L14 21H4Z M14 21V15H20M8 8H16M8 12H13',
 lens:'M10 2a8 8 0 1 1-.01 16A8 8 0 0 1 10 2ZM16 16l6 6M10 5v10M5 10h10',
 bridge:'M2 17h20M5 20V9a7 7 0 0 1 14 0v11M8 17V10a4 4 0 0 1 8 0v7M2 12h6m8 0h6',
 request:'M2 10 22 2l-8 20-3-9Z M11 13 22 2M3 16l4-4M2 21l5-5M8 21l4-4',
 model:'M12 1 21 6V18L12 23 3 18V6ZM12 1l4 9 5 8-9-1-9 1 5-8ZM3 6l9 1 9-1-5 8-4 9-4-9Z',
 aperture:'M12 2a10 10 0 1 1-.01 20A10 10 0 0 1 12 2ZM2.5 9h11l5.5 9.5M8.5 2.7 14 12l-5.5 9.4M19 5.1l-5.5 9.6h-11',
 measure:'M2 18h20M2 6h20M2 12h5l3-9 4 18 3-9h5',
 scales:'M12 2v18M7 21h10M3 7l18-2M6 7 2 15h8ZM18 5l-4 8h8ZM2 15q4 5 8 0M14 13q4 5 8 0',
 relay:'M3 8h16l-4-4M21 16H5l4 4M5 6 3 8l2 2M19 14l2 2-2 2',
 archive:'M2 7l10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5'
 }
 const svg=(tag,attrs)=>{const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);return e}
 const el=(tag,cls,text='')=>{const e=document.createElement(tag);e.className=cls;e.textContent=text;return e}
 const icon=k=>{const s=svg('svg',{viewBox:'0 0 24 24','aria-hidden':'true',class:'agIcon'});s.append(svg('path',{d:icons[k]}));return s}
 return {icon}
})()
window.ArcanaGraph.drawings = function(host,items,view,pick){
 const ns='http://www.w3.org/2000/svg'
 const create=(tag,cl,text='')=>{const e=document.createElement(tag);e.className=cl;e.textContent=text;return e}
 const svg=(tag,attrs)=>{const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);return e}
 const field=create('div','fcField'),plane=create('div','fcPlane'),wires=svg('svg',{class:'fcWires','aria-hidden':'true'})
 field.tabIndex=0;field.setAttribute('aria-label',view.composition?'Composition graph. Choose a stage to inspect its technique and source.':'Drawing graph. Drag to move, scroll to zoom. Shift-click to compare.')
 plane.append(wires);field.append(plane)
 const by=new Map(items.map(v=>[v.id,v])),root=items[0]
 let depth=0
 const leaves=(n,level)=>{
  n.level=level;depth=Math.max(depth,level)
  n.children=items.filter(v=>v.parent===n.id)
  n.width=Math.max(1,n.children.reduce((w,v)=>w+leaves(v,level+1),0))
  return n.width
 }
 leaves(root,0)
 const cols=Math.max(3,Math.round(Math.sqrt((depth+1)*root.width*.80)))
 const layers=[]
 const place=(n,lane)=>{
  n.lane=lane+(n.width-1)/2
  n.row=Math.floor(n.level/cols)
  if(!layers[n.row])layers[n.row]=[]
  layers[n.row].push(n)
  for(const child of n.children){place(child,lane);lane+=child.width}
 }
 place(root,0)
 let top=0
 for(const [i,layer] of layers.entries()){
  const min=Math.min(...layer.map(n=>n.lane)),max=Math.max(...layer.map(n=>n.lane))
  for(const v of layer){
   const slot=v.level%cols
   v.x=(i%2?cols-1-slot:slot)*212
   v.y=top+(v.lane-min)*182
   if(view.positions[v.id])Object.assign(v,view.positions[v.id])
  }
  top+=(max-min+1)*182
 }
 if(view.composition){
  const columns=view.columns||3
  for(const [index,v]of items.entries()){
   v.row=Math.floor(index/columns)
   v.x=(v.row%2?columns-1-index%columns:index%columns)*209
   v.y=v.row*192
   if(view.positions[v.id])Object.assign(v,view.positions[v.id])
  }
 }
 const active=items.find(v=>v.selected)||root
 const lit=new Set()
 function trace(v){if(!v||lit.has(v))return;lit.add(v);trace(by.get(v.parent));trace(by.get(v.donor))}
 trace(active)
 const edges=[]
 for(const v of items){
  const b=create('button','fcNode '+(v.state||''));b.type='button';v.el=b
  b.dataset.id=v.id;b.setAttribute('aria-description',v.tip||v.label)
  b.setAttribute('aria-label',v.label+(v.note?' · '+v.note:''));b.setAttribute('aria-current',String(!!v.selected))
  b.classList.toggle('second',!!v.other)
  const face=create('div','fcFace')
  if(v.preview){
   face.append(v.preview)
   b.onpointerenter=()=>v.preview.onhot(true)
   b.onpointerleave=()=>v.preview.onhot(false)
  }else if(v.img){
   const im=create('img','');im.alt='';im.src=v.img;im.draggable=false
   im.onerror=()=>im.replaceWith(window.ArcanaGraph.icon('reference'))
   face.append(im)
  }else face.append(window.ArcanaGraph.icon(v.symbol||'drawing'))
  const cap=create('div','fcCap');cap.append(window.ArcanaGraph.icon(v.symbol||'drawing'),create('span','',v.label))
  if(v.note)cap.append(create('em','',v.note))
  b.append(face,cap);plane.append(b)
  b.onclick=e=>{if(e.detail&&moved)return;pick(v,e.shiftKey||e.ctrlKey||e.metaKey)}
  b.onfocus=()=>{const p=b.getBoundingClientRect(),r=field.getBoundingClientRect()
   if(b.matches(':focus-visible')&&(p.left<r.left||p.right>r.right||p.top<r.top||p.bottom>r.bottom))center(v)}
  for(const [key,secondary] of [[v.parent,false],[v.donor,true]]){
   const parent=by.get(key);if(!parent)continue
   const path=svg('path',{class:(secondary?'donor ':lit.has(v)?'active ':'')+(v.state==='running'?'current':'')})
   const bead=svg('path',{class:'fcArrow'})
   edges.push({parent,v,path,bead});wires.append(path,bead)
  }
 }
 function draw(){
  for(const v of items)v.el.style.transform='translate('+(v.x-75)+'px,'+(v.y-62)+'px)'
  for(const {parent:p,v,path,bead} of edges){
   let d,tx,ty,a
   if(view.composition&&p.row===v.row&&Math.abs(p.x-v.x)>310){
    const sign=p.row%2?1:-1
    ty=v.y+sign*64;tx=v.x;a=sign>0?-90:90
    d='M'+p.x+' '+(p.y+sign*62)+' C'+p.x+' '+(p.y+sign*99)+' '+tx+' '+(v.y+sign*99)+' '+tx+' '+ty
   }else if(Math.abs(p.x-v.x)>145&&p.row===v.row){
    const sign=Math.sign(v.x-p.x),x=p.x+sign*75,y=p.y-10,m=(p.x+v.x)/2
    tx=v.x-sign*77;ty=v.y-10;a=sign<0?180:0
    d='M'+x+' '+y+' C'+m+' '+y+' '+m+' '+ty+' '+tx+' '+ty
   }else{
    const sign=Math.sign(v.y-p.y)||1,m=(p.y+v.y)/2
    tx=v.x;ty=v.y-sign*65;a=sign*90
    d='M'+p.x+' '+(p.y+sign*62)+' C'+p.x+' '+m+' '+tx+' '+m+' '+tx+' '+ty
   }
   path.setAttribute('d',d)
   bead.setAttribute('transform','translate('+tx+' '+ty+') rotate('+a+')')
   bead.setAttribute('d','M-8 -3 L-1 0 -8 3 Z')
  }
 }
 function apply(){
  plane.style.transform='translate('+view.x+'px,'+view.y+'px) scale('+view.z+')'
  field.style.backgroundPosition=view.x+'px '+view.y+'px'
 }
 function center(n){view.x=field.clientWidth/2-n.x*view.z;view.y=field.clientHeight/2-n.y*view.z;apply()}
 function fit(){
  const x=items.map(n=>n.x),y=items.map(n=>n.y),l=Math.min(...x),r=Math.max(...x),t=Math.min(...y),b=Math.max(...y)
  view.z=Math.max(.09,Math.min(1.55,field.clientWidth/(r-l+214),field.clientHeight/(b-t+180)))
  center({x:(l+r)/2,y:(t+b)/2});view.fit=true
 }
 function zoom(k,x=field.clientWidth/2,y=field.clientHeight/2){
  const z=Math.max(.08,Math.min(3,view.z*k))
  view.x=x-(x-view.x)*z/view.z;view.y=y-(y-view.y)*z/view.z;view.z=z;view.fit=false;apply()
 }
 let drag=null,moved=false
 const fingers=new Map()
 let distance
 field.onpointerdown=e=>{
  if(e.button)return
  const el=e.target.closest('.fcNode')
  const n=by.get(el?.dataset.id)
  fingers.set(e.pointerId,e)
  drag={x:e.clientX,y:e.clientY,n,left:n?n.x:view.x,top:n?n.y:view.y}
  moved=false
  if(fingers.size>1){drag=null;moved=true;distance=null}
  ;(el||field).setPointerCapture(e.pointerId)
 }
 field.onpointermove=e=>{
  if(!fingers.has(e.pointerId))return
  fingers.set(e.pointerId,e)
  if(fingers.size===2){
   const [a,b]=fingers.values(),r=field.getBoundingClientRect()
   const d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)
   if(distance&&d)zoom(d/distance,(a.clientX+b.clientX)/2-r.left,(a.clientY+b.clientY)/2-r.top)
   distance=d;return
  }
  if(!drag)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y,n=drag.n
  if(!moved&&Math.hypot(dx,dy)<5)return
  moved=true;view.fit=false
  if(n){n.x=drag.left+dx/view.z;n.y=drag.top+dy/view.z;view.positions[n.id]={x:n.x,y:n.y};tools.lastChild.hidden=false;draw()}
  else{view.x=drag.left+dx;view.y=drag.top+dy;apply()}
 }
 field.onpointerup=field.onpointercancel=e=>{drag=null;fingers.delete(e.pointerId)}
 field.onwheel=e=>{
  if(e.ctrlKey||e.metaKey||(!view.composition&&Math.abs(e.deltaY)>0)){
   e.preventDefault()
   const r=field.getBoundingClientRect()
   zoom(Math.exp(-e.deltaY*.002),e.clientX-r.left,e.clientY-r.top)
  }
 }
 field.onkeydown=e=>{
  if(e.key==='+'||e.key==='=')zoom(1.25)
  else if(e.key==='-')zoom(.8)
  else if(e.key==='0')fit()
  else if(e.key.startsWith('Arrow')){
   view.fit=false
   view.x+=e.key==='ArrowRight'?-60:e.key==='ArrowLeft'?60:0
   view.y+=e.key==='ArrowDown'?-60:e.key==='ArrowUp'?60:0;apply()
  }else return
  e.preventDefault()
 }
 field.ondblclick=e=>{if(!e.target.closest('button'))fit()}
 const tools=create('div','fcZoom')
 function tool(label,title,go){
  const el=create('button','',label);el.type='button';el.setAttribute('aria-label',title);el.onclick=go;tools.append(el)
 }
 tool('−','Zoom out',()=>zoom(.8));tool('+','Zoom in',()=>zoom(1.25));tool('Fit','Fit drawings',fit)
 tool('Reset','Reset layout',()=>{view.positions={};view.fit=true;rebuild()})
 tools.lastChild.hidden=!Object.keys(view.positions).length
 const rebuild=()=>window.ArcanaGraph.drawings(host,items,view,pick)
 host._size?.disconnect()
 host.replaceChildren(field,tools)
 draw()
 if(!view.z||view.fit)fit();else apply()
 host._size=new ResizeObserver(()=>{if(field.clientWidth&&view.fit)fit()})
 host._size.observe(field)
}
