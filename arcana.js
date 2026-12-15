(() => {
  // Number, title, question, engraved paths in a 40 x 40 square.
  const cards = [
    ["0","The Fool","What can I learn by stepping beyond the map?","M3 30H15V37M11 26L19 16L28 18M17 15L12 9M30 5V15M25 10H35M25 32H26M31 28H32"],
    ["I","The Magician","How far can I extend my senses?","M20 20C-2 -8 -2 48 20 20C42 -8 42 48 20 20ZM20 3V12M20 28V37M16 33H24"],
    ["II","The High Priestess","What do I know before I can explain it?","M5 6V34M9 6V34M31 6V34M35 6V34M24 10A11 11 0 1 0 24 30A15 15 0 0 1 24 10Z"],
    ["III","The Empress","When does a pattern become alive?","M20 37V17M20 26Q4 25 5 10Q20 10 20 26ZM20 31Q36 29 35 15Q20 15 20 31ZM20 17L15 10L20 3L25 10Z"],
    ["IV","The Emperor","What does order exclude?","M6 34V15L20 5L34 15V34ZM6 15H34M11 18V30M17 18V30M23 18V30M29 18V30M4 34H36"],
    ["V","The Hierophant","Whose knowledge have I inherited?","M20 3V37M14 9H26M10 15H30M6 21H34M6 26L20 34L34 26M6 31L16 37M34 31L24 37"],
    ["VI","The Lovers","What can two minds see together?","M26 20A11 11 0 1 0 4 20A11 11 0 1 0 26 20M36 20A11 11 0 1 0 14 20A11 11 0 1 0 36 20M20 5V35"],
    ["VII","The Chariot","Where does intention become motion?","M4 32L20 5L36 32L20 24ZM11 34L20 29L29 34M20 5V24M3 20L10 8M37 20L30 8"],
    ["VIII","Strength","What can I hold without breaking it?","M3 20H9L13 13L17 29L22 6L27 25L31 20H37M7 11Q20 -3 33 11M7 29Q20 43 33 29"],
    ["IX","The Hermit","What remains when the noise falls away?","M12 13H28L31 32H9ZM12 13L20 4L28 13M20 16L24 23L20 29L16 23ZM6 36H34"],
    ["X","Wheel of Fortune","Which accidents are cycles I cannot yet see?","M35 20A15 15 0 1 0 5 20A15 15 0 1 0 35 20M20 5V35M5 20H35M9 9L31 31M9 31L31 9M27 20A7 7 0 1 0 13 20A7 7 0 1 0 27 20"],
    ["XI","Justice","How do I weigh conflicting evidence?","M20 4V35M5 11H35M9 11L3 25H15L9 11M31 11L25 25H37L31 11M12 35H28"],
    ["XII","The Hanged Man","What changes when I invert the frame?","M4 5H36M20 5V27M10 13L20 23L30 13M25 31A5 5 0 1 0 15 31A5 5 0 1 0 25 31"],
    ["XIII","Death","What persists through a change of form?","M6 5H34L6 35H34L6 5ZM13 10H27M13 30H27M20 23V25M20 15V17"],
    ["XIV","Temperance","How do I reconcile two ways of knowing?","M3 6H19L15 15H7ZM21 25H37L33 34H25ZM11 15Q11 25 21 25M29 25Q29 15 19 15M11 17L29 23"],
    ["XV","The Devil","Which of my tools has come to govern me?","M5 5L11 12H29L35 5M10 12L20 35L30 12M4 25L20 5L36 25ZM20 12V24"],
    ["XVI","The Tower","What observation would change my mind?","M9 35L12 12L18 16L24 10L28 15L31 35ZM23 3L16 21H23L18 32M4 12L8 16M36 12L32 16"],
    ["XVII","The Star","Who might be listening?","M20 1L23 16L39 20L23 23L20 39L17 23L1 20L17 16ZM7 7L15 15M25 25L33 33M7 33L15 25M25 15L33 7"],
    ["XVIII","The Moon","Which shadows belong to the observer?","M25 4A16 16 0 1 0 25 36A19 19 0 0 1 25 4ZM25 20H37M31 14V26"],
    ["XIX","The Sun","What becomes visible in full light?","M29 20A9 9 0 1 0 11 20A9 9 0 1 0 29 20M20 2V8M20 32V38M2 20H8M32 20H38M7 7L11 11M29 29L33 33M7 33L11 29M29 11L33 7"],
    ["XX","Judgement","What would wake us all at once?","M20 37V5M14 11L20 5L26 11M9 18Q20 29 31 18M5 23Q20 38 35 23M3 12Q20 3 37 12"],
    ["XXI","The World","Can a world contain a complete account of itself?","M36 20A16 16 0 1 0 4 20A16 16 0 1 0 36 20M4 20H36M20 4Q3 20 20 36Q37 20 20 4ZM7 11Q20 18 33 11M7 29Q20 22 33 29"]
  ];
  const studies={1:"magician-study.png",17:"star-study.png"};
  const palette=["#b1a2ff","#71efff","#819bff","#80e5b0","#ff9b70","#e6c281","#fc9ac6","#88cbff","#b5e87d","#7ec8df","#ffcb72","#b49cff","#76dad7","#ff889b","#76baff","#e583ff","#ff9a70","#98f8ff","#8e9aff","#ffdb84","#ff9fc7","#8ae8bb"];
  const spine=document.querySelector(".spine");
  const open=spine.querySelector("button");
  const shelf=document.querySelector("#arcana");
  const cases=shelf.querySelector(".cases");
  const title=shelf.querySelector("h2");
  const action=shelf.querySelector(".enter-card");
  const mark=shelf.querySelector(".seal path");
  const index=shelf.querySelector(".card-id");
  const question=shelf.querySelector(".question");
  const close=shelf.querySelector(".leave");
  let selected=1;
  function select(i){
    selected=i;
    const study=shelf.querySelector(".cover-art");
    const art=studies[i];
    study.hidden=!art;
    shelf.classList.toggle("art",!!art);
    if(art){
      study.href=study.firstElementChild.src="media/"+art;
      study.firstElementChild.alt=cards[i][1]+" cover study";
    }
    const [roman,name,thought,path]=cards[i];
    shelf.style.setProperty("--tone",palette[i]);
    title.textContent=name;
    index.textContent="ARCANA   /   "+roman;
    mark.setAttribute("d",path);
    question.textContent=thought;
    action.disabled=i!==1;
    action.textContent=i===1?"Enter figure  ↗":i===17?"Concept art · Figure pending":"Figure pending";
    for(const [j,b] of buttons.entries()){
      b.setAttribute("aria-pressed",String(i===j));
      b.tabIndex=i===j?0:-1;
    }
  }
  const buttons=cards.map(([roman,name,,path],i)=>{
    const b=document.createElement("button");
    b.type="button";
    b.className="case";
    b.style.setProperty("--hue",palette[i]);
    b.setAttribute("aria-label",roman+" · "+name+(i===1?"":" · pending"));
    b.innerHTML='<span>'+roman+'</span><svg viewBox="0 0 40 40" aria-hidden="true"><path d="'+path+'"/></svg><strong>'+name+'</strong><i></i><small>'+String(i).padStart(2,"0")+'</small>';
    b.onclick=()=>{select(i);b.focus({preventScroll:true})};
    cases.append(b);
    return b;
  });
  function reveal(i){
    select(i);
    buttons[i].focus({preventScroll:true});
    buttons[i].scrollIntoView({block:"nearest",inline:"nearest",behavior:"instant"});
  }
  function show(){
    document.querySelector('#deck.playing .transport')?.click();
    shelf.showModal();
    reveal(selected);
    document.dispatchEvent(new Event("arcana-change"));
  }
  open.onclick=show;
  shelf.querySelectorAll(".library-base button").forEach((button,i)=>{
    button.onclick=()=>reveal((selected+(i?1:21))%22);
  });
  close.onclick=()=>shelf.close();
  action.onclick=()=>{
    if(selected!==1)return;
    shelf.close();
    window.scrollTo({top:0,behavior:"instant"});
  };
  shelf.addEventListener("close",()=>{
    document.dispatchEvent(new Event("arcana-change"));
    open.focus({preventScroll:true});
  });
  shelf.onkeydown=e=>{
    e.stopPropagation();
    const dest={ArrowRight:(selected+1)%22,ArrowLeft:(selected+21)%22,Home:0,End:21}[e.key];
    if(dest!==undefined){e.preventDefault();reveal(dest)}
  };
  select(1);
})();
