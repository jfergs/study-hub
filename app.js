const app=document.querySelector("#app"),guides=window.STUDY_GUIDES||[],state={flash:0,exam:null};
const esc=v=>String(v??"").replace(/[&<>'"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"}[c]));
const guide=id=>guides.find(g=>g.id===id);
const shuffle=a=>{a=[...a];for(let i=a.length-1;i;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a};
const load = g => StudyUI.progress(g);

const source=(g,id)=>g.sourceMap[id]||g.sourceMap.archives;
const back=g=>`<a class="breadcrumb" href="#guide/${g.id}">‹ ${esc(g.title)}</a>`;
function home(){app.innerHTML=`<section class="hero"><div class="eyebrow">Learn • Practice • Grow</div><h1>One calm place to get ready.</h1><p>Corrected study guides, flashcards, adaptive review, and practice exams. No login; progress stays on this device.</p><div class="actions"><a class="button" href="#campaign/${guides[0]?.id}">Play the campaign</a><a class="button secondary" href="#profile">Your study room</a></div></section><h2 class="section-title">Study guides</h2><section class="grid">${guides.map(g=>`<article class="card"><span class="tag">${esc(g.subject)}</span><h2>${esc(g.title)}</h2><p>${esc(g.description)}</p><p class="meta">${new Set(g.questions.map(Progression.concept)).size} concepts · ${g.flashcards.length} cards</p><a class="button" href="#guide/${g.id}">Open module</a></article>`).join("")}</section>`}
function guideView(g){const p=load(g),last=p.attempts.at(-1),answered=Object.values(p.stats).reduce((n,s)=>n+s.seen,0);app.innerHTML=`${back(g)}<section class="hero"><div class="eyebrow">${esc(g.subject)} • complete module</div><h1>${esc(g.title)}</h1><p>${esc(g.description)}</p><div class="actions"><a class="button" href="#campaign/${g.id}">Play campaign</a><a class="button secondary" href="#study/${g.id}">Study guide</a><a class="button secondary" href="#corrections/${g.id}">Corrected worksheet</a><a class="button secondary" href="#cards/${g.id}">Flashcards</a></div></section><section class="stats"><article class="card"><strong>${new Set(g.questions.map(Progression.concept)).size}</strong><span>distinct concepts</span></article><article class="card"><strong>${p.attempts.length}</strong><span>exams taken</span></article><article class="card"><strong>${last?last.score+"%":"—"}</strong><span>latest score</span></article><article class="card"><strong>${answered}</strong><span>answers reviewed</span></article></section><h2 class="section-title">Practice</h2><section class="grid"><article class="card"><h3>30-question Exam Simulation</h3><p>Unassisted, balanced practice with instant explanations after submission.</p><a class="button" href="#exam/${g.id}/30">Start 30</a></article><article class="card"><h3>60-question Exam Simulation</h3><p>A longer randomized test across the complete curriculum.</p><a class="button" href="#exam/${g.id}/60">Start 60</a></article><article class="card"><h3>Training Grounds</h3><p>Prioritizes missed and unseen concepts. Includes up to three 50/50 assists.</p><a class="button" href="#adaptive/${g.id}">Review weak spots</a></article></section><h2 class="section-title">Coverage</h2><div class="chip-list">${g.packetCoverage.map(x=>`<span class="tag">${esc(x)}</span>`).join("")}</div>`}
function studyView(g){app.innerHTML=`${back(g)}<h1>Source-checked study guide</h1><p class="lede">Read the main idea, then memorize the high-value points.</p>${g.topics.map(t=>{const s=source(g,t.source);return`<article class="card lesson"><h2>${esc(t.title)}</h2><p>${esc(t.body)}</p><ul>${t.points.map(x=>`<li>${esc(x)}</li>`).join("")}</ul><a class="source" target="_blank" rel="noopener" href="${s.url}">${esc(s.label)} ↗</a></article>`}).join("")}<div class="actions"><a class="button" href="#cards/${g.id}">Use flashcards</a><a class="button secondary" href="#corrections/${g.id}">See corrections</a></div>`}
function correctionsView(g){app.innerHTML=`${back(g)}<h1>Corrected worksheet & notes</h1><p class="lede">The left side shows the misconception found in the packet or notebook; the right side is what to learn.</p><div class="corrections">${g.corrections.map((c,i)=>`<article class="card correction"><span class="number">${i+1}</span><div><h3>Needs correction</h3><p>${esc(c[0])}</p></div><div><h3>Learn this</h3><p>${esc(c[1])}</p></div></article>`).join("")}</div><p class="privacy">Student names, handwriting, school details, grades, and original photos are intentionally omitted.</p>`}
function cardsView(g){const topics=[...new Set(g.flashcards.map(c=>c.topic))];const selected=topics.includes(state.cardTopic)?state.cardTopic:"All";const cards=selected==="All"?g.flashcards:g.flashcards.filter(c=>c.topic===selected);state.flash=Math.max(0,Math.min(state.flash,cards.length-1));const c=cards[state.flash];app.innerHTML=`${back(g)}<h1>Flashcards</h1><div class="toolbar"><label>Topic <select id="card-topic"><option>All</option>${topics.map(x=>`<option ${x===selected?"selected":""}>${esc(x)}</option>`).join("")}</select></label><button id="shuffle-cards" class="secondary">Shuffle</button></div><p>Card ${state.flash+1} of ${cards.length} · ${esc(c.topic)}</p><div class="progress"><span style="width:${(state.flash+1)/cards.length*100}%"></span></div><button id="flashcard" class="flashcard"><span class="prompt">${esc(c.front)}<small>Tap to reveal</small></span><span class="answer">${esc(c.back)}<small>${esc(c.note)}</small></span></button><div class="actions"><button id="prev" class="secondary" ${state.flash===0?"disabled":""}>Previous</button><button id="next" ${state.flash===cards.length-1?"disabled":""}>Next</button></div>`;document.querySelector("#flashcard").onclick=e=>e.currentTarget.classList.toggle("revealed");document.querySelector("#prev").onclick=()=>{state.flash--;cardsView(g)};document.querySelector("#next").onclick=()=>{state.flash++;cardsView(g)};document.querySelector("#shuffle-cards").onclick=()=>{state.flash=Math.floor(Math.random()*cards.length);cardsView(g)};document.querySelector("#card-topic").onchange=e=>{state.cardTopic=e.target.value;state.flash=0;cardsView(g)}}
async function route() {
  const [view, id, arg] = (location.hash.slice(1) || "profile").split("/");
  const g = guide(id);
  const section = { town: "town", museum: "town", profile: "room", visit: "room", shop: "shop", parent: "stats", campaign: "quest", "chapter-notes": "quest",
    chapter: "quest", boss: "quest", quest: "quest", adaptive: "quest", exam: "quest", result: "quest" }[view] || "study";
  document.querySelectorAll("[data-dock]").forEach(link => {
    if (link.dataset.dock === section) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  if (view === "profile") await StudyUI.profile();
  else if (view === "shop") await StudyUI.shop(id);
  else if (view === "parent") await StudyUI.extraView(view);
  else if (view === "visit") await StudyUI.visit(id);
  else if (view === "town") await StudyUI.town(id);
  else if (view === "museum") await StudyUI.museum();
  else if (!g) { home(); void StudyUI.refresh(); }
  else if (view === "guide") {
    await StudyUI.refresh();
    if (location.hash !== "#guide/" + id) return;
    guideView(g);
  } else if (view === "study") studyView(g);
  else if (view === "corrections") correctionsView(g);
  else if (view === "cards") cardsView(g);
  else if (["campaign", "chapter-notes"].includes(view)) await StudyUI.extraView(view, g, arg);
  else if (Progression.modes.includes(view)) await StudyUI.practice(g, view, arg);
  else if (view === "result") await StudyUI.result(g, arg);
  else home();
  app.focus();
  scrollTo(0, 0);
}
document.querySelector("#share").onclick = async () => {
  const url = new URL("./", location.href).href;
  try {
    if (navigator.share) await navigator.share({ title: "Study Hub", url });
    else location.href = "sms:?&body=" + encodeURIComponent(url);
  } catch (error) {
    if (error.name !== "AbortError") location.href = "sms:?&body=" + encodeURIComponent(url);
  }
};
function readTheme() { try { return localStorage.getItem("theme"); } catch { return null; } }
document.querySelector("#theme-toggle").onclick=()=>{const dark=document.documentElement.dataset.theme!=="dark";document.documentElement.dataset.theme=dark?"dark":"light";try { localStorage.setItem("theme",dark?"dark":"light"); } catch {}};if(readTheme()==="dark"||(!readTheme()&&matchMedia("(prefers-color-scheme:dark)").matches))document.documentElement.dataset.theme="dark";if(guides[0])document.querySelector("#dock-quest").href="#campaign/"+guides[0].id;addEventListener("hashchange",route);route();if ("serviceWorker" in navigator) configureUpdates();const status=document.querySelector("#offline-status");function net(){status.textContent=navigator.onLine?"Ready online":"Working offline"}addEventListener("online",net);addEventListener("offline",net);net();

function configureUpdates() {
  const worker = navigator.serviceWorker;
  const notice = document.querySelector("#app-update");
  let requested = false;
  worker.addEventListener("controllerchange", () => { if (requested) location.reload(); });
  worker.register("service-worker.js", { updateViaCache: "none" }).then(registration => {
    function offerUpdate() {
      if (worker.controller && registration.waiting) notice.hidden = false;
    }
    offerUpdate();
    registration.addEventListener("updatefound", () => {
      registration.installing?.addEventListener("statechange", offerUpdate);
    });
    document.querySelector("#reload-app").onclick = () => {
      if (!registration.waiting) return;
      requested = true;
      registration.waiting.postMessage("activate-update");
    };
  }).catch(() => {
    // Online study still works when service workers are restricted.
  });
}
