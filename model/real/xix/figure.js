// XIX · Promontory. The subject is inked by hand at six times the reference scale.
// The visible loose sleeve, lowered hand and offset shoes share their landmarks
// with the portrait. Only the light bands, cuff and windward folds move.
const paths=new Map()
function path(d){if(!paths.has(d))paths.set(d,new Path2D(d));return paths.get(d)}
export function pilgrim(c,x,y,s,t,f){
 c.save();c.translate(x,y);c.scale(s/6,s/6);c.translate(-360,-648)
 const fill=(d,v)=>{c.fillStyle=v;c.fill(path(d))}
 const stroke=(d,v,w)=>{c.strokeStyle=v;c.lineWidth=w;c.stroke(path(d))}
 const black='#110e15',blue='#3972b7',pale='#9fd8ff',red='#f55434',bone='#fff3cd'
 function tint(x,y,a,b,...e){const g=c.createLinearGradient(x,y,a,b);for(let i=0;i<e.length;i+=2)g.addColorStop(e[i],e[i+1]);return g}
 c.lineJoin=c.lineCap='round'
 const beam=c.createRadialGradient(337,643,0,337,643,132)
 beam.addColorStop(0,'#fff8d3');beam.addColorStop(.34,'#ff502765');beam.addColorStop(1,'#ff2b0600')
 c.fillStyle=beam;c.fillRect(197,504,283,278)
 fill('M312 643L372 634 406 641 1030 874 911 838 586 742 453 684 345 660Z','#76160688')
 fill('M322 645L358 639 558 706 701 742 999 858 928 837 686 777 574 731Z','#100b16ce')
 fill('M380 643L405 641 664 739 519 694Z','#240e16')
 const leg='M317 521L355 526 352 575 347 595 351 621 357 641 350 651 321 650 311 644 314 634 328 626 328 598 320 572Z'
 fill(leg,tint(321,542,357,541,0,'#f85b26',.23,'#67251e',.59,black,.91,'#632b24',1,red))
 fill('M367 523L409 516 405 550 411 569 402 600 403 628 410 643 404 652 378 651 365 645 376 631 383 623 381 594 371 563Z',tint(369,546,409,546,0,red,.43,'#532723',.8,black,1,'#272434'))
 stroke('M318 546L324 574 330 611 328 627 314 636',bone,3.4)
 stroke('M379 568L383 620 367 642M327 648L351 649',red,3.6)
 stroke('M401 595L401 627 407 642',blue,1.6)
 const head='M365 250Q363 230 353 223L345 216 343 204 337 197 340 183 343 172Q347 157 361 155L373 154Q388 155 395 166L399 178 396 193 391 204 386 220 397 236 403 246Z'
 fill(head,tint(337,169,391,200,0,bone,.09,red,.27,'#632020',.54,black,.8,'#19161d',1,'#28232a'))
 stroke('M341 191Q335 176 349 164 359 153 380 156',pale,7)
 stroke('M340 195Q338 174 349 164 358 157 371 157',bone,4)
 stroke('M362 222L348 214 344 206M352 181Q364 162 379 161','#ed4a24',2.4)
 for(let i=0;i<38;i++){
  let a=i*.163,p=368+27*Math.cos(a),q=179+21*Math.sin(a)
  stroke('M'+p+' '+q+'l'+(-4*Math.sin(a))+' '+(-3+3*Math.cos(i)),i>19&&i<25?'#ffc58988':'#48333977',1.9)
 }
 const lower='M336 376Q372 366 423 389L420 430 414 461 411 506 408 550 407 564 384 563 368 551 346 550 318 548 302 536 312 507 317 462 322 415Z'
 fill(lower,tint(305,471,418,486,0,'#ffe1bb',.07,'#ed4719',.22,'#762025',.47,'#391821',.57,'#ae3529',.79,'#772521',1,black))
 fill('M332 411Q339 429 330 487L313 527 339 520 362 432 367 398Z','#21141ca9')
 fill('M386 416Q409 455 390 492L382 521 405 537 412 474 416 409Z','#170e1b97')
 stroke('M321 419L318 459 311 513 304 535 316 540',bone,4)
 stroke('M338 406L332 439 328 491M367 445Q363 516 337 541M379 482L370 524 376 538 391 543','#ed502f',2)
 stroke('M314 541L342 546 368 546 384 557',red,3)
 const jacket='M365 224L380 222 394 232 420 240Q439 246 437 272L434 301 440 337 435 350 440 375 434 390 426 401 422 395 408 394 384 399 361 393 326 407 335 371 327 343 306 314 311 271Q317 247 348 239Z'
 fill(jacket,tint(307,296,439,322,0,'#ffefde',.073,'#ed542b',.175,'#58201e',.27,'#2c1820',.62,black,.89,'#26141a',1,'#4e2325'))
 stroke('M319 257Q329 242 347 240L363 230',bone,7)
 stroke('M341 253L367 237 389 234M332 364L359 359M369 270L390 379M351 319L362 381 386 392','#984029',1.8)
 stroke('M363 245Q396 232 418 247L429 256M431 284L434 319','#406b91',1.5)
 stroke('M394 350L430 332M367 375L412 362M342 401L379 388M402 385L428 366','#713127',2.1)
 const hand='M302 376L326 389 311 414 306 430 307 442 302 453 295 450 287 449 281 444 284 436 293 421Z'
 fill(hand,tint(289,414,315,420,0,pale,.15,red,.53,'#531a1d',1,black))
 stroke('M294 420L288 436 284 445M313 406L305 431',bone,3)
 stroke('M293 436L290 445M298 433L295 447M303 436L300 448',red,1.6)
 const sleeve='M331 253Q309 249 307 289L302 319 296 347 286 374 280 383 291 390 301 387 319 398 339 370 346 336 354 294 349 268Z'
 fill(sleeve,tint(297,314,347,327,0,bone,.13,'#f15028',.38,'#522023',.8,black,1,'#331d20'))
 stroke('M329 251Q312 258 310 277L304 317 291 361 282 381',pale,6.2)
 stroke('M323 253Q313 258 310 282L299 336 287 371',bone,3.8)
 stroke('M297 378L318 386M306 360L330 352M309 334L334 318M315 311L336 271','#8c3022',2.1)
 for(const [clip,y0,y1,x0,x1] of [[jacket,230,401,311,442],[lower,399,561,300,416],[sleeve,259,393,284,348]]){
  c.save();c.clip(path(clip))
  for(let i=y0;i<=y1;i+=2.8){
   const a=.08+.10*Math.sin(i*.13+t*.45)**6+.08*f
   c.globalAlpha=a
   c.beginPath();c.moveTo(x0,i);c.bezierCurveTo(x0+21,i+8*Math.sin(i*.05),x1-32,i+2+3*Math.sin(t*.55+i*.11),x1,i-12);c.strokeStyle=i%17<3?pale:'#ee7862';c.lineWidth=.78;c.stroke()
  }
  c.restore()
 }
 c.restore()
}
