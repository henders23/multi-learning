
import { Reader } from "/analytica/js/reader.js";
import { connect, fmtTime, stepsHtml } from "/analytica/js/common.js";
const $ = (id) => document.getElementById(id);
const code = (new URLSearchParams(location.search).get("code") || "").toUpperCase();
let state = null, offset = 0;
const reader = new Reader($("stage"), { role: "projector", big: true });
$("host").textContent = location.host + "/analytica/join";
$("code").textContent = code;
connect((m) => {
  if (m.t === "gone") { $("stage").innerHTML = `<p class="wrap" style="font-size:24px">This session has ended.</p>`; return; }
  if (m.t !== "state") return;
  if (state && state.current !== m.state.current) window.scrollTo(0, 0);
  state = m.state; offset = state.now - Date.now();
  $("steps").innerHTML = stepsHtml(state.phase);
  $("focus").hidden = !state.activity.focus;
  $("focustext").textContent = state.activity.focus;
  $("banner").innerHTML = state.phase === "think" ? `<div class="banner think" style="font-size:20px;padding:14px 32px"><b>Think alone.</b>&nbsp;Notes are private for now. ${state.withNote} of ${state.joined} students have written a note.</div>`
    : state.phase === "reveal" ? `<div class="banner reveal" style="font-size:20px;padding:14px 32px"><b>Reveal.</b>&nbsp;Tutor notes on the left, the class’s threads highlighted in the text.</div>` : "";
  const comments = state.threads.reduce((a, t) => a + t.comments.length, 0);
  $("summary").hidden = state.phase === "think" || !!state.spotlight;
  $("summary").textContent = `${state.threads.length} threads · ${comments} comments`;
  reader.setState(state);
  if (state.follow) document.getElementById("para-" + state.follow.p)?.scrollIntoView({ behavior: "smooth", block: "center" });
  tick();
}, (api) => api.send({ t: "watch", code }));
function tick() {
  if (!state?.timerEnd) { $("timer").textContent = ""; return; }
  const left = state.timerEnd - (Date.now() + offset);
  $("timer").textContent = left > 0 ? fmtTime(left) : "Time’s up";
}
setInterval(tick, 1000);
