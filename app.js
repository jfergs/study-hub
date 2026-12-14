const app = document.querySelector("#app");
const guides = window.STUDY_GUIDES || [];
const state = { flash: 0, answers: {} };
const escapeHtml = value => String(value).replace(/[&<>'"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"}[c]));
const guideById = id => guides.find(g => g.id === id);

function home() {
  app.innerHTML = `<section class="hero"><div class="eyebrow">Learn • Practice • Grow</div><h1>One calm place to get ready.</h1><p>Study a topic, flip through flashcards, and take a practice exam. No login needed, and progress stays private on this device.</p></section><h2 class="section-title">Study guides</h2><section class="grid">${guides.map(g => `<article class="card"><span class="tag">${escapeHtml(g.subject)}</span><h2>${escapeHtml(g.title)}</h2><p>${escapeHtml(g.description)}</p><a class="button" href="#guide/${g.id}">Open guide</a></article>`).join("")}</section>`;
}
function guideView(g) {
  const attempts = JSON.parse(localStorage.getItem(`attempts:${g.id}`) || "[]");
  app.innerHTML = `<a class="breadcrumb" href="#home">‹ All guides</a><section class="hero"><div class="eyebrow">${escapeHtml(g.subject)}</div><h1>${escapeHtml(g.title)}</h1><p>${escapeHtml(g.description)}</p><div class="actions"><a class="button" href="#study/${g.id}">Start studying</a><a class="button secondary" href="#cards/${g.id}">Flashcards</a><a class="button secondary" href="#exam/${g.id}">Practice exam</a></div></section><h2 class="section-title">What you’ll learn</h2><section class="grid">${g.topics.map(t => `<article class="card"><h3>${escapeHtml(t.title)}</h3><p>${escapeHtml(t.body)}</p></article>`).join("")}</section>${attempts.length ? `<section class="card section-title"><h2>Recent score</h2><p><strong>${attempts.at(-1).score}%</strong> · ${new Date(attempts.at(-1).date).toLocaleDateString()}</p></section>` : ""}`;
}
function studyView(g) { app.innerHTML = `<a class="breadcrumb" href="#guide/${g.id}">‹ ${escapeHtml(g.title)}</a><h1>Study guide</h1>${g.topics.map(t => `<article class="card question"><h2>${escapeHtml(t.title)}</h2><p>${escapeHtml(t.body)}</p></article>`).join("")}<div class="actions"><a class="button" href="#cards/${g.id}">Review flashcards</a><a class="button secondary" href="#exam/${g.id}">Take the exam</a></div>`; }
function cardsView(g) {
  state.flash = Math.min(state.flash, g.flashcards.length - 1); const card = g.flashcards[state.flash];
  app.innerHTML = `<a class="breadcrumb" href="#guide/${g.id}">‹ ${escapeHtml(g.title)}</a><h1>Flashcards</h1><p>Card ${state.flash + 1} of ${g.flashcards.length}</p><div class="progress"><span style="width:${((state.flash + 1)/g.flashcards.length)*100}%"></span></div><button id="flashcard" class="flashcard" type="button"><span class="prompt">${escapeHtml(card.front)}<br><small>Tap to reveal</small></span><span class="answer">${escapeHtml(card.back)}<br><small>Tap to hide</small></span></button><div class="actions"><button id="prev" class="secondary" ${state.flash === 0 ? "disabled" : ""}>Previous</button><button id="next" ${state.flash === g.flashcards.length - 1 ? "disabled" : ""}>Next card</button></div>`;
  document.querySelector("#flashcard").onclick = e => e.currentTarget.classList.toggle("revealed");
  document.querySelector("#prev").onclick = () => { state.flash--; cardsView(g); };
  document.querySelector("#next").onclick = () => { state.flash++; cardsView(g); };
}
function examView(g) {
  state.answers = {};
  app.innerHTML = `<a class="breadcrumb" href="#guide/${g.id}">‹ ${escapeHtml(g.title)}</a><h1>Practice exam</h1><p>Choose the best answer. Feedback appears after you submit.</p><form id="exam-form">${g.questions.map((q,i) => `<fieldset class="card question"><legend><strong>${i+1}. ${escapeHtml(q.prompt)}</strong></legend>${q.options.map((o,j) => `<label class="option"><input required type="radio" name="q${i}" value="${j}"><span>${escapeHtml(o)}</span></label>`).join("")}</fieldset>`).join("")}<button type="submit">Submit exam</button></form>`;
  document.querySelector("#exam-form").onsubmit = e => { e.preventDefault(); const data = new FormData(e.currentTarget); const answers = g.questions.map((_,i) => Number(data.get(`q${i}`))); resultsView(g, answers); };
}
function resultsView(g, answers) {
  const correct = answers.filter((a,i) => a === g.questions[i].answer).length; const score = Math.round(correct/g.questions.length*100);
  const key = `attempts:${g.id}`; const attempts = JSON.parse(localStorage.getItem(key) || "[]"); attempts.push({date:new Date().toISOString(),score}); localStorage.setItem(key,JSON.stringify(attempts.slice(-10)));
  app.innerHTML = `<a class="breadcrumb" href="#guide/${g.id}">‹ ${escapeHtml(g.title)}</a><section class="card result"><div class="eyebrow">Exam complete</div><h1>${score}%</h1><p>You answered ${correct} of ${g.questions.length} correctly. ${score >= 80 ? "Nice work—you’re building strong mastery." : "Review the explanations, then try again."}</p></section><h2 class="section-title">Answer review</h2>${g.questions.map((q,i) => `<article class="card question"><h3 class="${answers[i]===q.answer?"good":"bad"}">${answers[i]===q.answer?"Correct":"Review this one"}: ${escapeHtml(q.prompt)}</h3><p><strong>Your answer:</strong> ${escapeHtml(q.options[answers[i]])}</p><p><strong>Best answer:</strong> ${escapeHtml(q.options[q.answer])}</p><p>${escapeHtml(q.explanation)}</p></article>`).join("")}<div class="actions"><a class="button" href="#exam/${g.id}">Try again</a><a class="button secondary" href="#study/${g.id}">Review guide</a></div>`;
}
function route() { const [view="home",id] = location.hash.slice(1).split("/"); const g = guideById(id); if(view === "home" || !view) home(); else if(!g) home(); else if(view === "guide") guideView(g); else if(view === "study") studyView(g); else if(view === "cards") cardsView(g); else if(view === "exam") examView(g); else home(); app.focus(); }
document.querySelector("#theme-toggle").onclick = () => { const dark = document.documentElement.dataset.theme !== "dark"; document.documentElement.dataset.theme = dark ? "dark" : "light"; localStorage.setItem("theme", dark ? "dark" : "light"); };
if(localStorage.getItem("theme") === "dark" || (!localStorage.getItem("theme") && matchMedia("(prefers-color-scheme:dark)").matches)) document.documentElement.dataset.theme = "dark";
addEventListener("hashchange", route); route();
if("serviceWorker" in navigator) navigator.serviceWorker.register("service-worker.js");
const status = document.querySelector("#offline-status"); function networkStatus(){ status.textContent = navigator.onLine ? "Ready online" : "Working offline"; } addEventListener("online",networkStatus); addEventListener("offline",networkStatus); networkStatus();
