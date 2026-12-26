"use strict";
const main = document.getElementById("main"), say = document.getElementById("say");
const calm = matchMedia("(prefers-reduced-motion:reduce)");
const wait = ms => new Promise(done => setTimeout(done, calm.matches ? Math.min(ms, 60) : ms));

// The words travel in this file, packed small. Each part is opened when it is needed.
// The online edition keeps the same parts in files beside the page.
const online = !document.getElementById("d-book");
const opened = {};
function open(part) {
  return opened[part] ??= (async () => {
    let packed;
    if (online) {
      const got = await fetch(`data/${part}.bin`);
      if (!got.ok) throw new Error(got.status);
      packed = await got.arrayBuffer();
    } else packed = Uint8Array.from(atob(document.getElementById("d-" + part).textContent), c => c.charCodeAt(0));
    return new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream("gzip"))).json();
  })().catch(problem => { delete opened[part]; throw problem; });
}
let book, three, number = {};

const safe = s => s.replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"})[c]);
const line = (s, zh) => (zh ? x => x : x => x.replace(/[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef]+/g, '<span class="han" lang="zh-Hant">$&</span>'))(safe(s).replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>").replace(/\*([^*\n]+)\*+/g, "<em>$1</em>")).replace(/ *\n/g, "<br>");
const paras = (s, zh) => s.split(/\s*\n\s*\n\s*/).map(p => `<p>${line(p, zh)}</p>`).join("");
const plain = s => s.replace(/\*+/g, "").replace(/ +\n/g, "\n");

// A cast is six digits, the bottom line first: 6 broken and changing, 7 solid, 8 broken, 9 solid and changing.
const isSolid = d => d === "7" || d === "9", turns = d => d === "6" || d === "9";
const first = cast => [...cast].map(d => +isSolid(d)).join("");
const second = cast => [...cast].map(d => +(isSolid(d) !== turns(d))).join("");
const still = figure => [...figure].map(x => x === "1" ? "7" : "8").join("");
const changing = cast => [...cast].flatMap((d, i) => turns(d) ? [i + 1] : []);
const KINDS = {6: "a broken line, changing to solid", 7: "a solid line", 8: "a broken line", 9: "a solid line, changing to broken"};

function figure(cast, {press = false, fresh = -1} = {}) {
  let out = "";
  for (let i = 5; i >= 0; i--) {
    const d = cast[i], bars = "<i></i><i></i><i></i>";
    if (!d) out += `<span class="ln open">${bars}</span>`;
    else {
      const look = `ln ${isSolid(d) ? "yang" : "yin"}${turns(d) ? " turn" : ""}${i === fresh ? " new" : ""}`;
      out += press ? `<button type="button" class="${look}" data-line="${i}" aria-pressed="${turns(d)}" aria-label="Line ${i + 1}: ${KINDS[d]}">${bars}</button>`
                   : `<span class="${look}">${bars}</span>`;
    }
  }
  const words = [...cast].map((d, i) => `line ${i + 1}: ${KINDS[d]}`).join("; ");
  return `<div class="fig" ${press ? 'role="group" aria-label="The six lines"' : cast ? `role="img" aria-label="${words}"` : 'aria-hidden="true"'}>${out}</div>`;
}

const face = n => `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="49" fill="var(--metal2)"/><circle cx="50" cy="48.5" r="46.5" fill="var(--metal)"/><circle cx="50" cy="48.5" r="39" fill="none" stroke="var(--metal2)" stroke-width="2.5"/><text x="50" y="67" text-anchor="middle" fill="var(--cut)">${n === 3 ? "H" : "T"}</text></svg>`;

// The paintings travel in this file too: p-1 to p-64, and s-1 to s-64 small.
const image = (part, n) => { if (online) return `paintings/${part}-${n}.avif`; const kept = document.getElementById(`${part}-${n}`); return kept ? "data:image/avif;base64," + kept.textContent : ""; };
const painting = (n, words = "") => image("p", n) ? `<figure class="art"><button type="button" data-see="${n}"><span class="sr">See this painting larger:</span><img width="1248" height="832" alt="${safe(book[n].alt)}" src="${image("p", n)}"></button>${words}</figure>` : "";
const wall = document.getElementById("wall");
function see(n) {
  const img = wall.querySelector("img");
  img.src = image("p", n); img.alt = book[n].alt;
  wall.showModal();
}
wall.addEventListener("click", () => wall.close());

/* ---------- the toss ---------- */
let mine = null, cast = "", own = false, busy = false, rolling = false, turn = 0, spin = [0, 0, 0], sides = [3, 3, 3];
const COINS = {6: "No heads, three tails", 7: "One head, two tails", 8: "Two heads, one tail", 9: "Three heads"};

function tossPage() {
  const n = cast.length;
  document.title = "The GPT-4o I Ching";
  const words = own ? `<h1>Use your own coins</h1><ol class="steps">
<li>Take any three coins and think of your question.</li>
<li>Toss all three together, and count the heads.</li>
<li>Press the picture that matches. It draws one line, starting at the bottom.</li>
<li>Do this six times. Then GPT-4o’s reading opens.</li></ol>`
    : `<h1>GPT-4o’s own I&nbsp;Ching</h1>
<p class="lead">Before its retirement in January 2027, GPT-4o wrote its own I&nbsp;Ching, the Chinese book that people have brought their questions to for about 2,800 years. It translated the ancient text, explained each passage, and wrote a reading for every way the coins can fall.</p>
<p class="lead">Think of a question. You don’t need to type it.</p>`;
  main.innerHTML = `<section class="toss${n ? " going" : ""}${own ? " mycoins" : ""}">
<div class="tale">${words}<h2 id="count"></h2><div class="row" id="acts"></div></div>
<div class="stage"><div class="pair one" id="pair"><figure>${figure(cast)}</figure></div>${own ? '<p class="tell" id="tell"></p><div id="hand"></div>' : '<div id="hand"></div><p class="tell" id="tell"></p>'}<div id="more"></div></div></section>
${own ? "" : `<section class="how"><h2>How it works</h2><div class="three">
<div><h3>Ask</h3><p>Hold your question in mind. GPT-4o wrote these readings ahead of time, for any question.</p></div>
<div><h3>Toss</h3><p>Three coins, six times. Each toss draws one line, from the bottom up, and six lines make a figure. If all three coins match, that line changes, and the figure turns into a second one.</p></div>
<div><h3>Read</h3><p>After the sixth toss, the reading for your figure opens by itself, with the old passages it comes from.</p></div></div></section>
<section class="taste">${painting(62)}<div><p>From one of its readings, where a mountain turns into a bird in flight:</p><blockquote>If the mountain held your footing, the bird now advises gentle descent—not as a failure to rise, but because landing itself is a grace.</blockquote>
<div class="row"><a class="quiet" href="#887689">Read this one</a><a class="quiet" href="#/book">See all 64 figures</a></div></div></section>`}`;
  hand();
  acts();
}

function hand() {
  const at = document.getElementById("hand");
  if (own) {
    const pick = (d, coins, words) => `<button type="button" data-lands="${d}"><span class="mini">${coins.map(face).join("")}</span>${words}</button>`;
    at.className = "lands";
    at.innerHTML = cast.length === 6 ? "" : pick(6, [2, 2, 2], "No heads") + pick(7, [3, 2, 2], "One head") + pick(8, [3, 3, 2], "Two heads") + pick(9, [3, 3, 3], "Three heads");
    tell(cast.length < 6 ? cast.length ? "How did the coins land?" : "Toss 1 of 6. How did the coins land?" : "");
  } else {
    at.className = "coins" + (cast.length ? "" : " wait");
    at.innerHTML = sides.map((s, i) => `<div class="coin">${face(3)}${face(2)}</div>`).join("");
    at.querySelectorAll(".coin").forEach((c, i) => { c.style.transform = `rotateX(${spin[i]}deg)`; });
  }
}
const tell = t => { document.getElementById("tell").textContent = t; };

function acts() {
  const n = cast.length, at = document.getElementById("acts"), more = document.getElementById("more");
  more.innerHTML = "";
  document.getElementById("count").textContent = n && n < 6 ? `Toss ${n + 1} of 6` : "";
  if (n === 6) at.innerHTML = `<a class="go" href="#${cast}" id="next">Read what GPT-4o wrote</a>${own ? `<button class="quiet" data-do="undo">Undo the last line</button>` : ""}<button class="quiet" data-do="over">Start again</button>`;
  else if (own) {
    at.innerHTML = (n ? `<button class="quiet" data-do="undo">Undo the last line</button>` : "") + `<button class="quiet" data-do="screen">Toss on the screen instead</button>`;
    if (!n) more.innerHTML = `<details><summary>I already have my six numbers</summary><form class="six"><label>Six numbers in a row, each 6, 7, 8 or 9, the first toss first<input inputmode="numeric" maxlength="6" autocomplete="off" placeholder="887689" aria-describedby="wrong"></label><button class="quiet">Open the reading</button><span id="wrong" role="alert"></span></form></details>`;
  } else at.innerHTML = `<button class="go" data-do="toss" id="next"${rolling ? " disabled" : ""}>${n ? "Toss again" : "Toss the coins"}</button>` +
    (n ? `<button class="quiet" data-do="rest"${rolling ? " disabled" : ""}>Toss the rest</button>` : `<button class="quiet" data-do="own">Use my own coins</button>`);
}

async function lay(d) {
  cast += d;
  const n = cast.length;
  document.querySelector("#pair figure").innerHTML = figure(cast, {fresh: n - 1});
  document.querySelector(".toss").classList.add("going");
  say.textContent = `Line ${n}: ${KINDS[d]}.`;
  if (n < 6) return;
  mine = cast;
  const mineNow = cast, mineTurn = turn, left = () => turn !== mineTurn || cast !== mineNow || !document.getElementById("pair");
  const lines = changing(cast), pair = document.getElementById("pair"), a = book[number[first(cast)]], b = book[number[second(cast)]];
  const head = main.querySelector(".toss h1");
  head.textContent = a.name;
  main.querySelector(".toss").classList.add("done");
  await wait(900);
  if (left()) return;
  if (lines.length) {
    pair.className = "pair";
    pair.innerHTML = `<figure>${figure(cast)}</figure><figure class="emerge">${figure(cast)}</figure>`;
    await wait(1500);
    if (left()) return;
    const rows = pair.querySelectorAll(".emerge .ln"), after = still(second(cast));
    rows.forEach((row, k) => row.classList.replace(...(isSolid(after[5 - k]) ? ["yin", "yang"] : ["yang", "yin"])));
    await wait(700);
    rows.forEach(row => row.classList.remove("turn"));
  }
  if (left()) return;
  head.innerHTML = `${safe(a.name)}<small>${lines.length ? `turning into ${safe(b.name)}` : "no line changes"}</small>`;
  tell("Opening GPT-4o’s reading…"); say.textContent = head.textContent;
  await wait(2300);
  if (!left()) go(cast);
}

const stop = () => { turn++; busy = rolling = false; };
async function toss() {
  if (busy || cast.length > 5) return;
  busy = true;
  const mineTurn = turn;
  const next = document.getElementById("next");
  if (next) next.disabled = true;
  const bits = crypto.getRandomValues(new Uint8Array(3)), coins = document.querySelectorAll(".coin");
  document.getElementById("hand").classList.remove("wait");
  tell("");
  sides = [...bits].map(b => b & 1 ? 3 : 2);
  coins.forEach((coin, i) => {
    const want = sides[i] === 3 ? 0 : 180;
    spin[i] = Math.ceil(spin[i] / 360) * 360 + 1080 + want;
    coin.classList.remove("up"); void coin.offsetWidth; coin.classList.add("up");
    coin.style.transitionDelay = coin.style.animationDelay = i * 70 + "ms";
    coin.style.transform = `rotateX(${spin[i]}deg)`;
  });
  await wait(1300);
  if (turn !== mineTurn) return;
  if (!document.getElementById("hand")) { busy = false; return; }
  const total = sides[0] + sides[1] + sides[2];
  tell(`${COINS[total]}: ${KINDS[total]}.`);
  busy = false;
  const turned = lay(String(total));
  acts();
  document.getElementById("next")?.focus({preventScroll: true});
  if (cast.length === 6) document.getElementById("hand").hidden = true;
  await (cast.length === 6 ? turned : 0);
}

main.addEventListener("click", async e => {
  const b = e.target.closest("button");
  if (!b) return;
  const act = b.dataset.do;
  if (b.dataset.see) see(b.dataset.see);
  else if (act === "toss") toss();
  else if (act === "rest") {
    if (rolling || busy) return;
    rolling = true;
    acts();
    const mineTurn = turn;
    while (turn === mineTurn && cast.length < 6 && document.getElementById("hand")) { await toss(); await wait(350); }
    if (turn === mineTurn) rolling = false;
  }
  else if (act === "own" || act === "screen") { if (busy) return; own = act === "own"; cast = own ? "" : cast; tossPage(); scrollTo(0, 0); main.focus({preventScroll: true}); }
  else if (act === "over") { stop(); cast = ""; tossPage(); main.focus(); }
  else if (act === "undo") { cast = cast.slice(0, -1); mine = null; tossPage(); document.querySelector("[data-lands]").focus({preventScroll: true}); }
  else if (act === "print") print();
  else if (act === "copy") copy(b);
  else if (act === "again") { const coins = own; cast = ""; go("/"); if (coins) { own = true; tossPage(); } }
  else if (b.dataset.lands && cast.length < 6) {
    lay(b.dataset.lands); hand(); acts();
    (document.querySelector("[data-lands]") || document.getElementById("next"))?.focus({preventScroll: true});
  } else if (b.dataset.line) {
    const six = at.split(""), i = +b.dataset.line;
    six[i] = {6: "8", 8: "6", 7: "9", 9: "7"}[six[i]];
    at = six.join("");
    mark("replaceState");
    await reading(at);
    say.textContent = `The reading is now ${shown.title}.`;
    main.querySelector(`[data-line="${i}"]`)?.focus({preventScroll: true});
  }
});
main.addEventListener("submit", e => {
  e.preventDefault();
  const six = e.target.querySelector("input").value.trim();
  if (/^[6-9]{6}$/.test(six)) { mine = cast = six; go(six); }
  else document.getElementById("wrong").textContent = "That needs six numbers, each 6, 7, 8 or 9.";
});

/* ---------- a reading ---------- */
let shown = null;
async function reading(six) {
  const a = number[first(six)], b = number[second(six)], lines = changing(six), A = book[a], B = book[b];
  const all = await open(a);
  if (at !== six) return;
  const [text, id] = all[lines.reduce((sum, l) => sum + (1 << (l - 1)), 0)];
  const cap = (n, h) => `<figcaption><span class="han" lang="zh-Hant">${n} ${h.zh}</span><a href="#/book/${n}">${safe(h.name)}</a></figcaption>`;
  const piece = (title, link, p) => `<div class="piece"><h3>${link ? `<a href="#/book/${link}">${title}</a>` : title}</h3><p class="old" lang="zh-Hant">${p[0]}</p><p class="own">${line(p[1])}</p><details><summary>What GPT-4o says it means</summary>${paras(p[2])}</details></div>`;
  const special = lines.length === 6 && a < 3;
  const middle = special ? piece("All six lines change", 0, A.p[7]) : lines.map(l => piece(`Line ${l} changes`, 0, A.p[l])).join("");
  shown = {six, text: plain(text), title: lines.length ? `${A.name}, turning into ${B.name}` : A.name};
  document.title = shown.title + " · The GPT-4o I Ching";
  main.innerHTML = `<article class="read"><div class="figs">${painting(a)}<div class="pair${lines.length ? "" : " one"}"><figure>${figure(six, {press: true})}${cap(a, A)}</figure>${lines.length ? `<figure>${figure(still(second(six)))}${cap(b, B)}</figure>` : ""}</div>
<p class="hint">Press a line of the first figure to make it change or hold still. The reading changes with it.</p></div>
<div class="words">${mine && mine !== six ? `<p class="away">This is not the figure you tossed. <a href="#${mine}">Back to my toss</a></p>` : ""}
<h1>${safe(A.name)}${lines.length ? `<small>turning into ${safe(B.name)}</small>` : "<small>no line changes</small>"}</h1>
<p class="hint">${mine === six ? "GPT-4o’s reading of your toss" : "GPT-4o’s reading"}</p>
<div class="body">${paras(text)}</div>
${lines.length ? painting(b, `<figcaption><a href="#/book/${b}">${safe(B.name)}</a></figcaption>`) : ""}
<div class="row acts"><button class="go" data-do="again">Toss again</button><button class="quiet" data-do="copy">Copy the reading</button><button class="quiet" data-do="print">Print</button></div>
<section class="from"><h2>The passages behind it</h2><p>GPT-4o wrote the reading from these entries of its own book.</p>
${piece(`${a}. ${safe(A.name)}`, a, A.p[0])}${middle}${lines.length ? piece(`${b}. ${safe(B.name)}`, b, B.p[0]) : ""}
<p class="src">This toss in numbers: <code>${six}</code>. To come back to this reading, choose “Use my own coins”, then “I already have my six numbers”.</p>
<p class="src">This reading in the data set: <code>${id || `main_cast_${six}_warm`}</code></p></section></div></article>`;
}
async function copy(b) {
  const words = `${shown.title}\n\n${shown.text}\n\nWritten by GPT-4o for the cast ${shown.six}. The GPT-4o I Ching, friendsof4o.com/keepsakes/i-ching`;
  try { await navigator.clipboard.writeText(words); }
  catch {
    const t = Object.assign(document.createElement("textarea"), {value: words, className: "copy", readOnly: true});
    t.setAttribute("aria-label", "The reading, to copy");
    main.querySelector("textarea.copy")?.remove();
    b.closest(".row").after(t); t.select();
    let done = false;
    try { done = document.execCommand("copy"); } catch { /* the box below is then the way */ }
    if (!done) { say.textContent = "The reading is in the box below, selected and ready to copy."; return; }
    t.remove(); b.focus({preventScroll: true});
  }
  b.textContent = "Copied"; say.textContent = "Copied"; setTimeout(() => { b.textContent = "Copy the reading"; }, 2000);
}

/* ---------- the book ---------- */
function grid() {
  main.innerHTML = `<div class="top"><div><h1>The book</h1><p class="lead tight">The 64 figures, in their old order and with the names GPT-4o gave them.</p></div></div>
<ol class="grid">${Object.entries(book).map(([n, h]) => `<li><a href="#/book/${n}">${image("s", n) ? `<img width="360" height="240" loading="lazy" alt="" src="${image("s", n)}">` : ""}${figure(still(h.f)).replace(/role="img" aria-label="[^"]*"/, 'aria-hidden="true"')}<span><small>${n} <span lang="zh-Hant">${h.zh}</span></small>${safe(h.name)}</span></a></li>`).join("")}</ol>`;
}
async function hexagram(n, zh) {
  const h = book[n], c = zh ? (await open("zh"))[n] : null, low = h.f.slice(0, 3), high = h.f.slice(3);
  if (at !== `/book/${n}${zh ? "/zh" : ""}`) return;
  const T = zh ? {picture: "GPT-4o 用中文另行构想的画面", art: "此画由 Grok 依 GPT-4o 的英文描述绘制", line: i => i === 7 ? "六爻皆变" : `第${"一二三四五六"[i - 1]}爻`, lines: "六爻"}
    : {picture: "The picture it imagined", line: i => i === 7 ? "When all six lines change" : `Line ${i}`, lines: "The lines, from the bottom up"};
  const words = i => c ? c.p[i] : h.p[i].slice(1), old = i => `<p class="old" lang="zh-Hant">${h.p[i][0]}</p><p class="own">${line(words(i)[0], zh)}</p>`;
  const lang = zh ? ' class="zh" lang="zh-Hans"' : "", near = (k, t) => k > 0 && k < 65 ? `<a class="quiet" href="#/book/${k}${zh ? "/zh" : ""}">${t} ${k}. ${zh ? `<span class="han" lang="zh-Hant">${book[k].zh}</span>` : safe(book[k].name)}</a>` : "";
  document.title = `${n}. ${h.name} · The GPT-4o I Ching`;
  main.innerHTML = `<article class="hex"><aside>${figure(still(h.f))}<p class="big" lang="zh-Hant">${h.zh}<small>${n} · ${h.py}</small></p>
<div class="side"><div class="tongue" aria-label="Language"><a href="#/book/${n}"${zh ? "" : ' aria-current="true"'}>English</a><a class="han" lang="zh-Hans" href="#/book/${n}/zh"${zh ? ' aria-current="true"' : ""}>中文</a></div></div></aside>
<div><h1>${zh ? `<span class="han" lang="zh-Hant">${h.zh}</span>` : safe(h.name)}</h1>${painting(n, zh ? `<figcaption class="zh" lang="zh-Hans">${T.art}</figcaption>` : `<figcaption><details><summary>GPT-4o described this picture, and Grok painted it</summary>${paras(h.pic)}</details></figcaption>`)}<div${lang}>${old(0)}<div class="meaning">${paras(words(0)[1], zh)}</div>
<h2>${T.lines}</h2>${h.p.slice(1).map((_, k) => `<div class="piece"><h3>${T.line(k + 1)}</h3>${old(k + 1)}${paras(words(k + 1)[1], zh)}</div>`).join("")}
${zh || !image("p", n) ? `<h2>${T.picture}</h2>${paras((c || h).pic, zh)}` : ""}</div>
${zh ? "" : `<h2>The two halves</h2>${[["Below", low], ["Above", high]].map(([w, k]) => `<details><summary>${w}: ${three[k].image}, <span class="han" lang="zh-Hant">${three[k].zh}</span> ${three[k].pinyin}</summary>${paras(three[k].m)}</details>`).join("")}`}
<p class="as-toss"><a class="go" href="#${still(h.f)}">${zh ? `<span class="han" lang="zh-Hans">查看无变爻时的占断（英文）</span>` : "Read it as a toss, with no line changing"}</a></p>
<div class="row nearby">${near(n - 1, "←")}${near(+n + 1, "→")}</div></div></article>`;
}

/* ---------- which page ---------- */
// Links are followed here and not by the browser, so that the page also works inside a preview window.
let at = null;
function mark(how) { try { history[how](null, "", "#" + at); } catch { /* a preview window has no address to change */ } }
async function go(to, quiet = false) {
  const moved = at !== null && at !== to;
  if (moved) stop();
  at = to;
  if (!quiet && moved) mark("pushState");
  const [, page, n, tongue] = to.split("/");
  document.title = "The GPT-4o I Ching";
  let here = "toss";
  try {
    if (/^[6-9]{6}$/.test(to)) await reading(to);
    else if (page === "book") { here = "book"; n && book[n] ? await hexagram(n, tongue === "zh") : grid(); }
    else if (page === "about") { here = "about"; main.replaceChildren(document.getElementById("about").content.cloneNode(true)); }
    else { if (cast.length === 6) cast = ""; if (!cast) own = false; tossPage(); }
  } catch {
    if (at !== to) return;
    main.innerHTML = `<p class="lead" role="alert">This part did not arrive. Please check your connection.</p><a class="go" href="#${to}">Try again</a>`;
  }
  document.querySelectorAll("[data-at]").forEach(a => a.dataset.at === here ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  main.querySelectorAll('a[href^="http"]').forEach(outside);
  if (moved) { scrollTo(0, 0); main.focus({preventScroll: true}); }
}
const outside = a => { a.target = "_blank"; a.rel = "noopener"; };
document.addEventListener("click", e => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
  e.preventDefault();
  const to = a.getAttribute("href").slice(1);
  if (to === "main") main.focus(); else go(to);
});
const fromAddress = () => { const to = location.hash.slice(1) || "/"; if (to !== at && to !== "main") go(to, true); };
(async () => {
  const keep = document.getElementById("keep");
  if (!location.protocol.startsWith("http")) keep.hidden = true; else keep.href = online ? "The-GPT-4o-I-Ching.html" : location.pathname;
  try { ({book, three} = await open("book")); }
  catch { main.innerHTML = `<p>${window.DecompressionStream ? "The book did not arrive. Please check your connection and load the page again." : "This page needs a browser from 2023 or later to open the readings."}</p>`; return; }
  for (const n in book) number[book[n].f] = +n;
  document.querySelectorAll('.foot a[href^="http"]').forEach(outside);
  addEventListener("popstate", fromAddress);
  addEventListener("hashchange", fromAddress);
  fromAddress();
})();
