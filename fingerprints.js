;(()=>{
 const root=new URL('./',document.currentScript?.src||location.href)
 const style=document.createElement('style')
 style.textContent=`
 body button.fingerprint{display:inline-flex;align-items:center;justify-content:flex-start;gap:.65em;font-family:inherit;font-size:11px;line-height:1.5;letter-spacing:.055em;font-weight:400;white-space:nowrap;text-transform:uppercase;background:none;border:0;border-radius:0;padding:5px 0;color:#9f998c;cursor:pointer;min-height:0;max-width:100%;width:fit-content;height:auto;position:relative}
 body button.fingerprint:hover,body button.fingerprint:focus-visible{color:white;text-decoration:underline}
 body button.fingerprint::before{content:'№';opacity:.72}
 body button.fingerprint.edgeID{position:absolute;top:50svh;right:max(1px,env(safe-area-inset-right));transform:translateY(-50%);writing-mode:vertical-rl;padding:7px 2px;color:#f1d29d;background:#080a0e99;z-index:22;letter-spacing:.16em;font-size:9px;border-block:1px solid #caaa6955;text-shadow:0 1px 3px black;pointer-events:auto}
 body button.fingerprint.edgeID::before{content:'SHA·256';font-size:8px}
 @media(max-height:480px){body button.fingerprint.edgeID{font-size:8px;top:48svh}body button.fingerprint.edgeID::before{display:none}}
 #filePrint{box-sizing:border-box;position:fixed;inset:0;margin:auto;padding:24px;width:min(410px,92vw);max-width:92vw;height:fit-content;max-height:84svh;overflow:auto;background:#0b0e13;color:#eee9df;border:1px solid #836e4c;font:15px/1.45 "Hyperhuman Mono",monospace;text-align:left;letter-spacing:normal;text-transform:none}
 #filePrint:not([open]){display:none}#filePrint[open]{display:block}#filePrint::backdrop{background:#000a}
 #filePrint button{color:#ebc685;border:1px solid #826c48;padding:6px 10px;font:inherit;background:transparent;cursor:pointer;position:static}
 #filePrint code{font:inherit;user-select:all;display:block;overflow-wrap:anywhere;margin:12px 0}#filePrint small{display:block;color:#daba86;margin-top:14px;font-size:12px}#filePrint pre{font:11px/1.5 monospace;white-space:pre-wrap;overflow-wrap:anywhere}
 #filePrint details{margin-top:16px}#filePrint summary{cursor:pointer}
 #results .folioPlate>.fingerprint{display:inline-flex;width:auto;padding:5px 0}
 `
 document.head.append(style)
 const short=h=>h.slice(0,12).match(/.{4}/g).join(' ')
 const valid=h=>/^[a-f0-9]{64}$/.test(h)
 window.fileSeal=(file,known)=>{
   if(!file)return ''
   const url=new URL(file,location.href)
   const key=window.privatePrints?url.pathname.slice(1):url.href.split('?')[0].slice(root.href.length)
   const value=window.fileIDs?.[key]||window.fileIDs?.[url.pathname.slice(1)]
   const h=value?.[0]||known
   if(!valid(h))return ''
   return '<button type="button" class="fingerprint" title="View SHA-256" data-sha="'+h+'" data-input="'+(value?.[1]||'')+'">'+short(h)+'</button>'
 }
 function show(h,source,parts){
   const d=document.createElement('dialog')
   d.id='filePrint'
   d.setAttribute('aria-label','SHA-256 fingerprint')
   const add=(tag,label)=>{const el=document.createElement(tag);el.textContent=label;d.append(el);return el}
   const done=add('button','Close ×')
   done.style.float='right';done.onclick=()=>d.close()
   function row(title,id){
     add('small',title+' · SHA-256')
     add('code',id)
     d.lastElementChild.dataset.sha256=id
   }
   row(parts?'Live drawing':'File',h)
   if(parts){
     const info=add('details','')
     const label=document.createElement('summary')
     label.textContent='Drawing files · '+Object.keys(parts).length
     const list=document.createElement('pre')
     list.textContent=Object.entries(parts).map(([k,v])=>v+'  '+k+'\n').join('')
     info.append(label,list)
   }else if(valid(source)&&source!==h)row('Source before tagging',source)
   d.onclose=()=>d.remove()
   document.body.append(d);d.showModal()
 }
 document.addEventListener('click',e=>{
   const b=e.target.closest('button.fingerprint')
   if(!b)return
   e.stopImmediatePropagation();e.preventDefault()
   if(b.classList.contains('edgeID')){const [h,parts]=window.drawingIDs[document.body.dataset.figure];show(h,null,parts)}
   else show(b.dataset.sha,b.dataset.input)
 },true)
 if(document.querySelector('#top')&&document.body.dataset.figure&&window.drawingIDs&&!location.pathname.includes('/_review/')){
   const edge=document.createElement('button')
   edge.type='button';edge.className='fingerprint edgeID';edge.title='Live drawing · SHA-256'
   const update=()=>{
     const id=window.drawingIDs[document.body.dataset.figure]?.[0]
     edge.hidden=!id
     if(id){edge.dataset.sha256=id;edge.textContent=id.slice(0,32).match(/.{4}/g).join(" ");edge.setAttribute('aria-label','Drawing fingerprint '+short(id))}
   }
   document.querySelector('#top').append(edge)
   new MutationObserver(update).observe(document.body,{attributes:true,attributeFilter:['data-figure']})
   update()
 }
})()
;(()=>{
 const css=document.createElement('style')
 css.textContent=`
 .fullPrint{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:5px 12px;max-width:100%;margin:6px auto 0;color:#a19d93;text-align:center}
 .fullPrint code{display:block;white-space:normal;overflow-wrap:anywhere;max-width:100%;font-family:inherit;font-size:11px;font-weight:400;letter-spacing:.045em;line-height:1.35;text-transform:none;user-select:all}
 .fullPrint code span{display:inline-block}
 #cardPlate .fullPrint{flex-basis:100%;flex-direction:column;align-items:flex-end;margin:9px 0;gap:8px}
 #cardPlate .fullPrint code{font-size:11px;text-align:right;max-width:36ch}
 #cardPlate .identity{min-width:0}
 dialog .stage figure:only-child figcaption:has(.fullPrint){max-height:48%;width:100%;text-align:center}
 @media(max-width:900px){#cardPlate .fullPrint,#cardPlate .fullPrint code{align-items:center;text-align:center}.fullPrint code{max-width:36ch;font-size:11px}}
 `
 document.head.append(css)
 window.fullPrint=(value,label='File')=>{
   if(!/^[a-f0-9]{64}$/.test(value))return ''
   return '<span class="fullPrint"><code data-sha256="'+value+'" data-kind="'+label+'" aria-label="'+label+' SHA-256">'+value.match(/.{16}/g).map(s=>'<span>'+s+'</span>').join('')+'</code></span>'
 }
 window.filePrintRow=(path,h)=>{
   const seal=fileSeal(path,h)
   return fullPrint(seal.match(/data-sha="([a-f0-9]+)"/)?.[1],'file')
 }
})()
