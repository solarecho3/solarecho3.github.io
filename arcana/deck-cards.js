// Art keys identify the published spine, separate from unpublished studies.
const deckArt={"0":["deck/0.webp","../media/fool-study.png","guide-art/65ed16b6b0b6654ee8.png"],"I":["deck/1.webp","../media/umbra-study.png","guide-art/c71871ab31c3d6c9a6.png"],"II":["deck/2-jetstream.webp","../media/jetstream-study.png","plates/fe5563c033df9e29db.png"],"III":["deck/3.webp","../media/empress-study.png","plates/db5016cee23e44dd62.png"],"IV":["deck/4.webp","../media/regalia-study.png","plates/6ee4d2f2f590e290ee.png"],"V":["deck/5.webp","../media/harmonic-study.png","plates/9c35075e9ac4a11861.png"],"VI":["deck/6.webp","../media/filigree-study.png","guide-art/9308f4bf9e10d990d8.png"],"VII":["deck/7.webp","../media/crystallize-study.png","guide-art/1db75c5a9346d2235b.png"],"VIII":["deck/8.webp","../media/counterorbit-study.png","../model/real/viii/stillpoint.png"],"IX":["deck/9.webp","../media/vault-study.png","plates/4d0bc9cf7d0b45b479.png"],"X":["deck/10.webp","../media/meridian-study.png","../model/real/x/material.webp"],"XI":["deck/11-carmine-return.webp","../media/carmine-return-study.png","../model/real/xi/material.webp"],"XII":["deck/12.webp","../media/restframe-study.webp","../model/real/xii/material.webp"],"XIII":["deck/13.webp","../media/imprint-study.png","../model/real/xiii/material.webp"],"XVII":["deck/17.webp","../media/star-study.png","plates/8b6c3b1713eff2a5f8.png"],"XVIII":["deck/18-nocturne.webp","../media/nocturne-study.png","deck/18.webp"],"XX":["deck/20.webp","../media/undertone-study.webp","deck/20.webp"],"XV":["guide-art/d3c6456cbcefc9892a.webp","../media/meniscus-study.webp","guide-art/d3c6456cbcefc9892a.webp"],"XVI":["../model/real/xvi/marks.png","../media/vertex-study.png","../model/real/xvi/marks.png"],"XXI":["guide-art/1c78beb2afef2f8763.webp","../media/return-study.png","guide-art/1c78beb2afef2f8763.webp"],"XIV":["guide-art/48064966d9de3292dc.webp","../media/temperance-study.webp","guide-art/48064966d9de3292dc.webp"],"XIX":["guide-art/a2b8fd389690084874.webp","../media/convection-study.webp","guide-art/a2b8fd389690084874.webp"]}
// Guide art can appear before a live card is released.
const conceptArt={}
const deckCards=bios.map(([id,title,theme,story,brief,formula,meaning],index)=>{
 const [art,cover,concept]=deckArt[id]||conceptArt[id]||[]
 return {id,index,title,name:title,theme,story,quote:story.split('. ')[0]+'.',formula,math:formula,meaning,art,cover,concept}
})
function cardDestination(link,card){
 const available=Object.hasOwn(deckArt,card.id)&&Boolean(deckArt[card.id]?.[1])
 link.hidden=!available
 link.style.display=available?'':'none'
 if(!available){
   link.removeAttribute('href')
   link.removeAttribute('aria-label')
   link.replaceChildren()
   return
 }
 link.href='../?figure='+card.index+'#top'
 link.textContent='Open card ↗'
 link.setAttribute('aria-label','Open card · '+card.title)
}
const sigils={"0":"M3 30H15V37M11 26L19 16L28 18M17 15L12 9M30 5V15M25 10H35M25 32H26M31 28H32","I":"M20 20C-2 -8 -2 48 20 20C42 -8 42 48 20 20ZM20 3V12M20 28V37M16 33H24","II":"M5 6V34M9 6V34M31 6V34M35 6V34M24 10A11 11 0 1 0 24 30A15 15 0 0 1 24 10Z","III":"M20 37V17M20 26Q4 25 5 10Q20 10 20 26ZM20 31Q36 29 35 15Q20 15 20 31ZM20 17L15 10L20 3L25 10Z","IV":"M6 34V15L20 5L34 15V34ZM6 15H34M11 18V30M17 18V30M23 18V30M29 18V30M4 34H36","V":"M20 3V37M14 9H26M10 15H30M6 21H34M6 26L20 34L34 26M6 31L16 37M34 31L24 37","VI":"M26 20A11 11 0 1 0 4 20A11 11 0 1 0 26 20M36 20A11 11 0 1 0 14 20A11 11 0 1 0 36 20M20 5V35","VII":"M4 32L20 5L36 32L20 24ZM11 34L20 29L29 34M20 5V24M3 20L10 8M37 20L30 8","VIII":"M3 20H9L13 13L17 29L22 6L27 25L31 20H37M7 11Q20 -3 33 11M7 29Q20 43 33 29","IX":"M12 13H28L31 32H9ZM12 13L20 4L28 13M20 16L24 23L20 29L16 23ZM6 36H34","X":"M35 20A15 15 0 1 0 5 20A15 15 0 1 0 35 20M20 5V35M5 20H35M9 9L31 31M9 31L31 9M27 20A7 7 0 1 0 13 20A7 7 0 1 0 27 20","XI":"M20 4V35M5 11H35M9 11L3 25H15L9 11M31 11L25 25H37L31 11M12 35H28","XII":"M4 5H36M20 5V27M10 13L20 23L30 13M25 31A5 5 0 1 0 15 31A5 5 0 1 0 25 31","XIII":"M6 5H34L6 35H34L6 5ZM13 10H27M13 30H27M20 23V25M20 15V17","XIV":"M3 6H19L15 15H7ZM21 25H37L33 34H25ZM11 15Q11 25 21 25M29 25Q29 15 19 15M11 17L29 23","XV":"M5 5L11 12H29L35 5M10 12L20 35L30 12M4 25L20 5L36 25ZM20 12V24","XVI":"M9 35L12 12L18 16L24 10L28 15L31 35ZM23 3L16 21H23L18 32M4 12L8 16M36 12L32 16","XVII":"M20 1L23 16L39 20L23 23L20 39L17 23L1 20L17 16ZM7 7L15 15M25 25L33 33M7 33L15 25M25 15L33 7","XVIII":"M25 4A16 16 0 1 0 25 36A19 19 0 0 1 25 4ZM25 20H37M31 14V26","XIX":"M29 20A9 9 0 1 0 11 20A9 9 0 1 0 29 20M20 2V8M20 32V38M2 20H8M32 20H38M7 7L11 11M29 29L33 33M7 33L11 29M29 11L33 7","XX":"M20 37V5M14 11L20 5L26 11M9 18Q20 29 31 18M5 23Q20 38 35 23M3 12Q20 3 37 12","XXI":"M36 20A16 16 0 1 0 4 20A16 16 0 1 0 36 20M4 20H36M20 4Q3 20 20 36Q37 20 20 4ZM7 11Q20 18 33 11M7 29Q20 22 33 29"}

// The spread and individual guide share the same printed face.
function printFace(link,c){
 const add=(parent,tag,cls,text)=>{
 const el=document.createElement(tag);
 el.className=cls;
 if(text!=null)el.textContent=text;
 parent.append(el);return el
};
 const face=add(link,'div','ink');
 add(face,'div','numeral',c.id);
 const art=add(face,'div','art');
 if(c.art){
   const img=add(art,'img','');
   img.draggable=false;img.alt='';img.decoding='async';
 }else{
   add(art,'div','type','Card brief');
   add(art,'blockquote','',c.quote);
   add(art,'div','math',c.math);
 }
 const foot=add(face,'div','caption');
 foot.style.position='relative'
 const spine=add(foot,'div','imprintSpine')
 spine.setAttribute('aria-hidden','true')
 spine.style.cssText='position:absolute;inset:0 auto 0 0;width:4.4cqw;display:grid;place-items:center;background:#06080b;border-right:1px solid #896d4199'
 spine.innerHTML=`<svg viewBox="0 0 44 210" width="100%" height="100%" style="position:absolute">
   <text transform="translate(32 105) rotate(-90)" text-anchor="middle" textLength="180" lengthAdjust="spacingAndGlyphs" font-family="Hyperhuman Mono,monospace" font-size="29" stroke="#f6f0e8" stroke-width="2.3" fill="#f6f0e8">HYPERHUMAN</text>
 </svg>`

 add(foot,'span','',c.name);add(foot,'small','',c.theme);
 const digest=window.drawingIDs?.[c.index]?.[0]
 if(digest){
   const seal=add(face,'span','sourceSeal')
   seal.setAttribute('aria-hidden','true')
   for(const group of digest.match(/.{4}/g))add(seal,'span','',group)
 }
 return face.querySelector('img')
}
// Each edition owns its printed identity and reverse. The card id still
// resolves the same guide, saved items and full scene across editions.
const deckEditions={
  'hyperhuman-01':{
    name:'Hyperhuman', label:'Major Arcana', edition:'01', version:'1.0',
    back:orreryBack
  }
}
const currentEdition='hyperhuman-01'

// A two-ended engraving. All 22 share the same back so it never gives
// away a card. Draw repeated lines as paths at the display resolution.
function orreryBack(){
  const ring=(radius,count,shape)=>Array.from({length:count},(_,i)=>
    '<g transform="rotate('+360*i/count+') translate(0,'+(-radius)+')">'+shape+'</g>').join('')
  const circles=(...radii)=>radii.map(r=>'<circle r="'+r+'"/>').join('')
  const loops=(count,rx,ry)=>Array.from({length:count},(_,i)=>
    '<ellipse rx="'+rx+'" ry="'+ry+'" transform="rotate('+180*i/count+')"/>').join('')
  const polar=angle=>`<g transform="rotate(${angle})">
    <path d="M-174 -157V-277H-54L0 -223L54 -277H174V-157L0 -39Z"/>
    <path stroke-width=".7" d="M-165 -264L165 -57M165 -264L-165 -57M0 -284V-152"/>
    <g transform="translate(0 -212)">
      ${circles(16,45,49,64)}
      <g opacity=".78" stroke-width=".85">${loops(16,28,65)}</g>
      ${ring(56,32,'<path d="M0 0v3"/>')}
      <path fill="#f6d59a" d="M0 -16L3 -3L12 0L3 3L0 16L-3 3L-12 0L-3 -3Z"/>
    </g>
    ${[-1,1].map(side=>`<g transform="scale(${side} 1)">
       <path d="M37 -148Q182 -187 158 -260Q78 -275 37 -148ZM43 -154L160 -261"/>
       <g transform="translate(123 -229)">${circles(19,23)}${loops(6,7,19)}<circle r="4" fill="#e2bf7f"/></g>
       <path d="M176 0L142 -38L174 -122M175 -277L153 -277L175 -255Z"/>
    </g>`).join('')}
  </g>`
  // Two engraved impressions share the same die, rotated with the end ornaments.
  const stamp=(word,angle)=>`<g transform="rotate(${angle}) translate(0 -286)">
    <path d="M-132 0H-55M55 0H132" stroke="#8eb0bc" stroke-width=".7"/>
    <path d="M-53 0l3 -2 3 2 -3 2Z M47 0l3 -2 3 2 -3 2Z" fill="#d8af70" stroke="none"/>
    <g text-anchor="middle" font-family="Hyperhuman Mono,monospace" font-size="16" stroke-linejoin="round">
      <text y="6.7" textLength="81" stroke="#02050a" stroke-width="2.1" fill="#02050a">${word}</text>
      <text y="5.9" textLength="81" stroke="#7597ab" stroke-width="1.4" fill="#7597ab">${word}</text>
      <text y="5" textLength="81" stroke="#f1cf94" stroke-width=".65" fill="#e4b97a">${word}</text>
    </g>
  </g>`
  const back=document.createElement('div')
  back.className='reverse'
  back.innerHTML=`<svg viewBox="-192 -310 384 620" width="100%" height="100%" fill="none" stroke="#d8af70" stroke-width="1.22" aria-hidden="true">
    <rect x="-184" y="-302" width="368" height="604"/>
    <rect x="-179" y="-297" width="358" height="594" stroke-dasharray="1 4" stroke-width="4"/>
    ${polar(0)}${polar(180)}
    ${stamp('HYPER',0)}${stamp('HUMAN',180)}
    <circle r="158" fill="#0a101a"/>
    ${circles(45,49,111,119,139,151,156)}
    <g stroke="#8eb0bc" opacity=".8" stroke-width=".86">${loops(28,64,137)}</g>
    ${ring(148,120,'<path d="M0 0V4"/>')}${ring(149,12,'<path d="M0 0V12"/>')}
    ${ring(126,12,'<circle r="2.8" fill="#e3c380"/>')}
    ${ring(0,8,'<path d="M-25 -45L0 -113L25 -45M-15 -47L0 -99L15 -47M0 -50V-92"/>')}
    <circle r="47" fill="#090d12" stroke-width="2"/>
  </svg><img width="40" height="40" src="icon.svg" alt="">`
  return back
}

function deckBack(edition){
  // A later printing may supply a cover file instead of an engraved reverse.
  if(typeof edition.back==='string'){
    const cover=new Image()
    cover.alt=''
    cover.className='reverse'
    cover.src=edition.back
    return cover
  }
  return edition.back()
}

function presentCard(card){
  const el=id=>document.getElementById(id)
  const key=card.edition||currentEdition,edition=deckEditions[key]
  const link=el('sceneLink'),turn=el('turnCard'),plate=el('cardPlate')
  plate.dataset.edition=key
  el('editionName').textContent=edition.name
  el('editionLabel').textContent=edition.label
  el('editionVersion').textContent='Edition '+edition.edition+' · v'+edition.version
  el('guideSigil').setAttribute('d',sigils[card.id])
  el('cardNumber').textContent=card.id
  cardDestination(link,card)
  const faces=document.createElement('div')
  faces.className='faces'
  faces.setAttribute('aria-hidden','true')
  const image=printFace(faces,card)
  if(image){image.fetchPriority='high';image.src=card.art}
  faces.append(deckBack(edition))
  const action=document.createElement('span')
  action.className='openLabel'
  action.textContent=link.textContent
  link.replaceChildren(faces,action)
  function flip(back){
    faces.classList.toggle('turned',back)
    turn.lastElementChild.textContent=back?'Show front':'Show back'
    link.setAttribute('aria-label','Open card · '+card.title+(back?' · Back facing up':''))
  }
  flip(false)
  turn.onclick=()=>flip(!faces.classList.contains('turned'))
}
