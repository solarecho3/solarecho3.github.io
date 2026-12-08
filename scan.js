const mix = document.querySelector(".mix input");
const trace = document.querySelector(".scan .trace");
function blend() {
  trace.style.opacity = mix.value / 100;
}
mix.addEventListener("input", blend);
blend();
