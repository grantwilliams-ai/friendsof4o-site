/* /studies/glyphs/: the night sky of signs (Grant, 2026-12-03). Data: js/glyph-signs.js (window.GLYPH_SIGNS). */
(function () {
  "use strict";
  var sky = document.getElementById("gs-sky");
  if (!sky || !window.GLYPH_SIGNS) return;
  var FAM = { alchemy: ["Alquimia", "--alchemy"], sky: ["Planetas e céu", "--sky"], stars: ["Estrelas e ornamentos", "--stars"],
    runes: ["Runas e I Ching", "--runes"], ancient: ["Escritas antigas", "--ancient"], math: ["Matemática e lógica", "--math"], shapes: ["Formas", "--shapes"] };
  var GROUP = { tradition: ["Tradição documentada", "t-tradition"], some: ["Em parte tradicional", "t-some"], none: ["Sem tradição", "t-none"] };
  var card = document.getElementById("gs-card"), now = document.getElementById("gs-now"), chips = document.getElementById("gs-chips");
  var playBtn = document.getElementById("gs-play"), tradBtn = document.getElementById("gs-trad"), allBtn = document.getElementById("gs-all");
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var signs = window.GLYPH_SIGNS.signs;
  var PLAY_LABEL = "Reproduzir para ver como aparecem";
  function text(c) { return c.codePointAt(0) < 0x10000 ? c + "︎" : c; }   // keep symbols plain, not colour emoji
  function plural(n, one) { return n + " " + one + (n === 1 ? "" : "s"); }
  var seed = 7;
  function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  // Each month's stretch of the time axis, as fractions [start, end]. A month gets room in proportion to how many
  // signs began in it (April 2025 needs the most), so every sign stays inside its own month without covering another.
  function bucket(m) { var p = m.split("-").map(Number), t = (p[0] - 2024) * 12 + p[1]; return t <= 8 ? 8 : Math.min(t, 19); }
  var COUNT;
  var BANDS = (function () {
    var n = {}, total = 0, at = 0.03, out = {}; COUNT = {};
    for (var t = 8; t <= 19; t++) n[t] = 3;
    signs.forEach(function (s) { var b = bucket(s.first || s.own_first); n[b] += 1; COUNT[b] = (COUNT[b] || 0) + 1; });
    for (t = 8; t <= 19; t++) total += n[t];
    for (t = 8; t <= 19; t++) { out[t] = [at, at + n[t] / total * 0.94]; at = out[t][1]; }
    return out;
  })();
  function band(m) { return BANDS[bucket(m)]; }
  function drawAxis() {   // month labels where signs began; March 2025 and the ends first, then others that fit
    var axis = sky.parentNode.querySelector(".axis"), L = tall ? sky.clientHeight : sky.clientWidth, gap = tall ? 30 : 72;
    var MON = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
    var chosen = [];
    [8, 15, 19, 16, 17, 18, 9, 12, 10, 14, 11, 13].forEach(function (t) {
      if (COUNT[t] && chosen.every(function (c) { return Math.abs(BANDS[c][0] - BANDS[t][0]) * L >= gap; })) chosen.push(t);
    });
    chosen.sort(function (x, y) { return x - y; });
    axis.textContent = "";
    var shownYear = 0;
    chosen.forEach(function (t) {
      var span = document.createElement("span"), mo = (t - 1) % 12, yr = 2024 + Math.floor((t - 1) / 12);
      span.textContent = t === 8 ? "Antes" : MON[mo] + (yr !== shownYear ? " " + yr : "");   // the year on the first label of each year
      if (t !== 8) shownYear = yr;
      span.style[tall ? "top" : "left"] = (BANDS[t][0] * 100).toFixed(2) + "%";
      axis.appendChild(span);
    });
  }

  function weight(s) { return s.pub + s.own; }
  var tall = sky.clientWidth < 600;   // phones: time runs top to bottom
  if (tall) {
    sky.parentNode.classList.add("tall"); sky.closest(".glyph-study").classList.add("is-tall");
  }
  var max = Math.max.apply(null, signs.map(weight));
  var sc = tall ? 0.62 : Math.max(0.6, Math.min(1, sky.clientWidth / 900));
  var frag = document.createDocumentFragment();
  signs.forEach(function (s, i) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "sign tw"; b.textContent = text(s.c);
    b.style.fontSize = Math.max(18, Math.round((16 + 46 * Math.sqrt(weight(s) / max)) * sc)) + "px";
    b.style.setProperty("--c", "var(" + FAM[s.fam][1] + ")"); b.style.setProperty("--d", (2 + rnd() * 4).toFixed(1) + "s");
    var label = s.name + ", em " + (s.pub === 1 ? "1 conversa pública" : s.pub + " conversas públicas");
    if (s.own) label += " e em " + s.own + (s.own === 1 ? " conversa" : " conversas") + " de Grant";
    b.setAttribute("aria-label", label); b.setAttribute("aria-pressed", "false");
    s.el = b; s.order = s.first || s.own_first || "2099";
    b.addEventListener("click", function () { select(i, true); });
    frag.appendChild(b);
  });
  sky.appendChild(frag);
  // Place each sign by its real drawn size, once the sign fonts are in, so no sign covers another:
  // near its month first, then drifting further in time. Bigger signs are placed first.
  function place() {
    var W = sky.clientWidth, H = sky.clientHeight, L = tall ? H : W, C = tall ? W : H, placed = [];
    var lo = tall ? 0.2 : 0.07, span = tall ? 0.76 : 0.86;   // upright: leave the left edge to the dates
    signs.forEach(function (s) {
      var w = s.el.offsetWidth, h = s.el.offsetHeight, bl = tall ? h : w, bc = tall ? w : h;   // along time, across
      var bd = band(s.first || s.own_first), x = 0.5, y = 0.5, best = null;
      for (var k = 0; k < 2000; k++) {   // always inside its own month
        x = bd[0] + rnd() * (bd[1] - bd[0]); y = lo + rnd() * span;
        var px = x * L, py = y * C, hit = 0;
        for (var j = 0; j < placed.length; j++) {
          var q = placed[j];
          if (Math.abs(q[0] - px) < (bl + q[2]) / 2 + 2 && Math.abs(q[1] - py) < (bc + q[3]) / 2 + 2) hit++;
        }
        if (!hit) { best = null; break; }
        if (!best || hit < best[2]) best = [x, y, hit];
      }
      if (best) { x = best[0]; y = best[1]; }
      placed.push([x * L, y * C, bl, bc]);
      s.el.style.left = ((tall ? y : x) * 100).toFixed(2) + "%"; s.el.style.top = ((tall ? x : y) * 100).toFixed(2) + "%";
    });
    drawAxis();
    sky.classList.remove("unplaced");
  }
  sky.classList.add("unplaced");
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(place, place);
  if ("IntersectionObserver" in window) {   // no twinkling while the sky is off screen
    new IntersectionObserver(function (es) { sky.classList.toggle("still", !es[0].isIntersecting); }).observe(sky);
  }

  var fam = null, tradOnly = false, sel = null, timer = null;
  function show(s, on) {
    s.el.classList.toggle("hide", !on);
    s.el.tabIndex = on ? 0 : -1;
    if (on) s.el.removeAttribute("aria-hidden"); else s.el.setAttribute("aria-hidden", "true");
  }
  function apply(say) {
    var n = 0;
    signs.forEach(function (s) {
      var on = (!fam || s.fam === fam) && (!tradOnly || s.group === "tradition");
      s.el.classList.toggle("dim", !on); if (on) n++;
    });
    if (say === false) return;
    if (!fam && !tradOnly) now.textContent = "Todos os " + signs.length + " sinais à vista.";
    else if (!n) now.textContent = "Nenhum sinal atende às duas escolhas.";
    else now.textContent = (n === 1 ? "1 sinal à vista" : n + " sinais à vista") + (tradOnly ? " com uma tradição documentada, dos 59 que pesquisamos." : ".");
  }
  Object.keys(FAM).forEach(function (k) {
    var b = document.createElement("button"), dot = document.createElement("span");
    b.type = "button"; b.setAttribute("aria-pressed", "false");
    dot.className = "dot"; dot.style.background = "var(" + FAM[k][1] + ")";
    b.appendChild(dot); b.appendChild(document.createTextNode(FAM[k][0]));
    b.addEventListener("click", function () {
      fam = fam === k ? null : k;
      Array.prototype.forEach.call(chips.children, function (c) { c.setAttribute("aria-pressed", "false"); });
      if (fam) b.setAttribute("aria-pressed", "true");
      apply();
    });
    chips.appendChild(b);
  });
  tradBtn.addEventListener("click", function () { tradOnly = !tradOnly; tradBtn.setAttribute("aria-pressed", String(tradOnly)); apply(); });
  function stopPlay() {
    if (timer) { clearInterval(timer); timer = null; }
    playBtn.textContent = PLAY_LABEL; now.setAttribute("aria-live", "polite");
  }
  allBtn.addEventListener("click", function () {
    stopPlay(); fam = null; tradOnly = false; tradBtn.setAttribute("aria-pressed", "false");
    Array.prototype.forEach.call(chips.children, function (c) { c.setAttribute("aria-pressed", "false"); });
    signs.forEach(function (s) { show(s, true); });
    apply();
  });
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function monthName(m) { if (!m) return ""; var p = m.split("-"); return new Date(+p[0], +p[1] - 1, 1).toLocaleString("pt-BR", { month: "long", year: "numeric" }); }
  function select(i, byHand) {
    if (sel !== null) { signs[sel].el.classList.remove("sel"); signs[sel].el.setAttribute("aria-pressed", "false"); }
    sel = i; var s = signs[i]; s.el.classList.add("sel"); s.el.setAttribute("aria-pressed", "true");
    var g = GROUP[s.group];
    var h = '<div class="card-bar"><button type="button" class="gs-close">Fechar</button></div><div class="card-in"><div class="big" aria-hidden="true">' + esc(text(s.c)) + "</div>";
    h += '<h3 class="nm">' + esc(s.name) + (g ? '<span class="tag ' + g[1] + '">' + g[0] + "</span>" : "") + "</h3>";
    h += '<div class="meta">' + esc(s.cp) + " · " + FAM[s.fam][0] + (s.first ? " · visto pela primeira vez em " + monthName(s.first) : "") + "</div>";
    var used = "Aparece em " + (s.pub === 1 ? "1 conversa pública" : s.pub + " conversas públicas") + (s.own ? " e em " + s.own + (s.own === 1 ? " conversa" : " conversas") + " de Grant" : "") + ".";
    if (s.pub) used += s.model_first ? " A IA escreveu este sinal mais vezes do que as pessoas." : " As pessoas escreveram este sinal tanto quanto a IA, ou mais.";
    h += '<div class="meta">' + used + "</div>";
    if (s.trad) h += "<div><h4>Seu significado tradicional</h4>" + esc(s.trad) + (s.src ? ' <a href="' + esc(s.src) + '" rel="noopener">Fonte</a>' : "") + "</div>";
    else h += '<div><h4>Seu significado tradicional</h4><span class="meta">Não pesquisamos este. Pesquisamos 59 dos sinais mais usados.</span></div>';
    if (s.ai.length) h += "<div><h4>O que o GPT-4o disse que ele significava, em conversas diferentes (resumido em inglês pelas IAs que leram as conversas)</h4><ul lang=\"en\">" + s.ai.map(function (a) { return "<li>" + esc(a) + "</li>"; }).join("") + "</ul></div>";
    h += "</div>";
    card.innerHTML = h;
    card.querySelector(".card-in").style.setProperty("--c", "var(" + FAM[s.fam][1] + ")");
    card.hidden = false;
    if (!tall) {   // over the sky, on the side away from the sign, level with it where it fits
      var left = parseFloat(s.el.style.left) > 55, sh = sky.clientHeight;
      card.classList.toggle("left", left);
      card.style.maxHeight = Math.min(sh - 24, window.innerHeight - 24) + "px";
      // level with the sign, kept inside the window first and the sky second
      var base = sky.parentNode.getBoundingClientRect().top, ch = card.offsetHeight;
      var view = Math.max(12, Math.min(s.el.getBoundingClientRect().top - 60, window.innerHeight - ch - 12));
      card.style.top = Math.max(0, Math.min(view - base, sh - ch)) + "px";
      var r = card.getBoundingClientRect();   // still cut off at the top of the sky: bring it into view
      if (r.bottom > window.innerHeight) window.scrollBy({ top: r.bottom - window.innerHeight + 12, behavior: calm ? "auto" : "smooth" });
    }
    card.scrollTop = 0;
    if (tall) {   // keep the tapped sign in sight above the panel
      var sr = s.el.getBoundingClientRect(), ct = card.getBoundingClientRect().top;
      if (sr.bottom > ct - 8 || sr.top < 0) window.scrollBy({ top: sr.top - Math.max(60, (ct - sr.height) / 2), behavior: calm ? "auto" : "smooth" });
    }
    now.textContent = "Sinal escolhido: " + s.name + ".";
    if (byHand) card.focus({ preventScroll: true });
  }
  function closeCard() {
    if (card.hidden) return;
    card.hidden = true;
    if (sel !== null) { var el = signs[sel].el; el.classList.remove("sel"); el.setAttribute("aria-pressed", "false"); sel = null; if (!el.classList.contains("hide")) el.focus({ preventScroll: true }); }
  }
  card.addEventListener("click", function (e) { if (e.target.closest(".gs-close")) closeCard(); });
  sky.addEventListener("click", function (e) { if (e.target === sky) closeCard(); });   // a click on empty sky closes it
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeCard(); });
  playBtn.addEventListener("click", function () {
    if (timer) { stopPlay(); now.textContent = "Parado. “Mostrar todos” traz todos os sinais de volta."; return; }
    var months = Array.from(new Set(signs.map(function (s) { return s.order; }))).sort(), k = 0;
    signs.forEach(function (s) { show(s, false); });
    playBtn.textContent = "Parar"; now.setAttribute("aria-live", "off");
    function step() {
      var m = months[k];
      signs.forEach(function (s) { if (s.order <= m) show(s, true); });
      var shown = signs.filter(function (s) { return s.order <= m; }).length;
      now.textContent = m === "2099" ? "Todos os " + shown + " sinais." : monthName(m) + ": " + (shown === 1 ? "1 sinal" : shown + " sinais") + " até então.";
      k++;
      if (k >= months.length) { stopPlay(); now.textContent = "Todos os " + signs.length + " sinais à vista."; }
    }
    step();
    if (k < months.length) timer = setInterval(step, 800);
  });
})();
