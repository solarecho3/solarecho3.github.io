(() => {
  const mint = "#90f1c2";
  const violet = "#ec9fef";
  const ice = "#91def1";
  const dim = "#375968";
  const tau = Math.PI * 2;

  function attach(name, label) {
    const figure = document.createElement("figure");
    figure.className = "panel-instrument";
    const canvas = document.createElement("canvas");
    canvas.width = 304;
    canvas.height = 144;
    canvas.setAttribute("aria-hidden", "true");
    const caption = document.createElement("figcaption");
    caption.textContent = label;
    figure.append(canvas, caption);
    const section = document.getElementById(name);
    section.querySelector(".folio").append(figure);
    const ctx = canvas.getContext("2d");
    ctx.scale(2, 2);
    return {ctx, caption, section};
  }

  function frame(ctx, color) {
    ctx.clearRect(0, 0, 152, 72);
    ctx.strokeStyle = dim;
    ctx.lineWidth = .5;
    for (let i = 12; i < 145; i += 8) stroke(ctx, [[i, 7], [i, 65]], dim);
    for (let i = 7; i < 68; i += 8) stroke(ctx, [[8, i], [144, i]], dim);
    ctx.lineWidth = 1;
    stroke(ctx, [[4,17], [4,3], [20,3]], color);
    stroke(ctx, [[133,69], [148,69], [148,55]], color);
  }

  function stroke(ctx, points, color) {
    ctx.beginPath();
    for (let i = 0; i < points.length; i++) {
      const [x, y] = points[i];
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  function ring(ctx, x, y, radius, color) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, tau);
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  const career = attach("career", "Combat / Intelligence / Software");
  frame(career.ctx, mint);
  const roles = [[26,49], [75,37], [123,21]];
  stroke(career.ctx, [[9,58], ...roles, [143,12]], mint);
  for (const [x,y] of roles) {
    ring(career.ctx,x,y,10,dim);
    ring(career.ctx,x,y,5,mint);
    stroke(career.ctx,[[x-2,y],[x+2,y]],mint);
    stroke(career.ctx,[[x,y-2],[x,y+2]],mint);
  }

  const media = attach("media", "");
  const count = media.section.querySelectorAll("#media-list article").length;
  function showDisc(index) {
    const {ctx} = media;
    frame(ctx, violet);
    ctx.save();
    ctx.translate(76,37);
    ctx.rotate(-.29);
    ctx.scale(1,.49);
    for (let radius = 14; radius <= 57; radius += 4) ring(ctx,0,0,radius,radius % 3 ? dim : violet);
    const angle = index * tau / count;
    ctx.beginPath();
    ctx.arc(0,0,52,angle,angle+tau/count-.08);
    ctx.lineWidth = 7;
    ctx.strokeStyle = violet;
    ctx.stroke();
    ctx.restore();
    media.caption.textContent = `Track ${String(index+1).padStart(2,"0")} / ${count}`;
  }
  showDisc(0);
  document.addEventListener("exhibit", event => showDisc(event.detail));

  const journal = attach("journal", "");
  const years = [...journal.section.querySelectorAll("[data-date]")].map(node => Number(node.dataset.date.slice(0,4)));
  const start = Math.min(...years);
  const end = Math.max(...years);
  frame(journal.ctx, ice);
  stroke(journal.ctx, [[14,53], [137,53]], ice);
  for (const year of new Set(years)) {
    const x = 14 + 123 * (year - start) / Math.max(1,end - start);
    const count = years.filter(value => value === year).length;
    stroke(journal.ctx, [[x,53], [x,53 - 13 * count]], ice);
    journal.ctx.fillStyle = ice;
    journal.ctx.fillRect(x-1,52-13*count,2,2);
  }
  journal.caption.textContent = `${start}–${end} / ${years.length} entries`;
})();
