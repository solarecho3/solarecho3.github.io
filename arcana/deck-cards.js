// Art keys identify the published spine, separate from unpublished studies.
const deckArt={"0":["deck/0.webp","../media/fool-study.png","guide-art/65ed16b6b0b6654ee8.png"],"I":["deck/1.webp","../media/umbra-study.png","guide-art/c71871ab31c3d6c9a6.png"],"II":["deck/2.webp","../media/first-light-study.png","plates/fe5563c033df9e29db.png"],"III":["deck/3.webp","../media/empress-study.png","plates/db5016cee23e44dd62.png"],"IV":["deck/4.webp","../media/regalia-study.png","plates/6ee4d2f2f590e290ee.png"],"V":["deck/5.webp","../media/harmonic-study.png","plates/9c35075e9ac4a11861.png"],"VI":["deck/6.webp","../media/filigree-study.png","guide-art/9308f4bf9e10d990d8.png"],"VII":["deck/7.webp","../media/crystallize-study.png","guide-art/1db75c5a9346d2235b.png"],"VIII":["deck/8.webp","../media/counterorbit-study.png","../model/real/viii/stillpoint.png"],"IX":["deck/9.webp","../media/vault-study.png","plates/4d0bc9cf7d0b45b479.png"],"X":["deck/10.webp","../media/meridian-study.png","../model/real/x/material.webp"],"XI":["deck/11.webp","../media/measure-study.png","../model/real/xi/material.webp"],"XII":["deck/12.webp","../media/restframe-study.webp","../model/real/xii/material.webp"],"XIII":["deck/13.webp","../media/imprint-study.png","../model/real/xiii/material.webp"],"XVII":["deck/17.webp","../media/star-study.png","plates/8b6c3b1713eff2a5f8.png"],"XVIII":["deck/18.webp","../media/littoral-study.webp","deck/18.webp"],"XX":["deck/20.webp","../media/undertone-study.webp","deck/20.webp"],"XV":["guide-art/d3c6456cbcefc9892a.webp","../media/meniscus-study.webp","guide-art/d3c6456cbcefc9892a.webp"],"XVI":["../model/real/xvi/marks.png","../media/vertex-study.png","../model/real/xvi/marks.png"],"XXI":["guide-art/1c78beb2afef2f8763.webp","../media/return-study.png","guide-art/1c78beb2afef2f8763.webp"],"XIV":["guide-art/48064966d9de3292dc.webp","../media/temperance-study.webp","guide-art/48064966d9de3292dc.webp"],"XIX":["guide-art/a2b8fd389690084874.webp","../media/convection-study.webp","guide-art/a2b8fd389690084874.webp"]}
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
