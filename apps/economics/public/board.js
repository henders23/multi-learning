import { markets, byId, choices, readings, indicators, outlook, model, phases } from './course.js'
import { curves, diagram, trend } from './charts.js'
export const esc = (x) =>
  String(x ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
export const btn = (action, label, kind = '', attr = '') =>
  `<button type="button" data-action="${action}" class="${kind}" ${attr}>${label}</button>`
const submit = (t) => `<button class="primary">${t}</button>`
const area = (title, text = '', key = 'text', max = 450, min = 8, placeholder = '') =>
  `<label>${title}<textarea name="${key}" required minlength="${min}" maxlength="${max}" rows="3" placeholder="${esc(placeholder)}">${esc(text)}</textarea></label>`
const options = (list, value) =>
  list
    .map((name, i) => `<option value="${i}" ${i === value ? 'selected' : ''}>${esc(name)}</option>`)
    .join('')
const radios = (list, value) =>
  list
    .map(
      (name, i) =>
        `<label class="radio"><input type="radio" name="choice" value="${i}" required ${i === value ? 'checked' : ''}>${esc(name)}</label>`,
    )
    .join('')
const price = (n) => (n === null ? 'No trade' : '£' + n)
export const marketLabels = ['Open market', 'Demand rises', 'Seller tax']
function market(r, b) {
  const c = b.my,
    scenario = markets[r.k]
  const mine = b.trades.find((t) => [t.s, t.b].includes(b.me)),
    order = b.orders.find((o) => o.i === b.me)
  const book = (buy) =>
    b.orders.filter((o) => o.buy === buy).sort((a, z) => (buy ? z.price - a.price : a.price - z.price))
  const col = (buy) =>
    `<div><h4>${buy ? 'Bids · buyers' : 'Asks · sellers'}</h4>${
      book(buy)
        .map((o) => `<div class="line"><span>${esc(b.players[o.i].name)}</span><b>£${o.price}</b></div>`)
        .join('') || '<p class="hint">None open</p>'
    }</div>`
  return `<h2>${marketLabels[b.round]} · round ${b.round + 1} of 3</h2>
 <p>${['Each person can trade one unit. Aim for the largest gain you can negotiate.', scenario.event + ' raises every buyer’s value by £' + scenario.rise + '. Seller costs stay the same.', 'Demand stays high. Sellers now pay £' + b.tax + ' tax on each sale.'][b.round]}</p>
 <div class="brief"><small>Your private position · ${c.name}</small><h3>${c.buy ? 'Value' : 'Cost'} £${c.value} ${!c.buy && b.tax ? ' + £' + b.tax + ' tax' : ''}</h3>
 ${c.buy ? 'Bid up to' : 'Ask at least'} £${c.limit}. ${c.buy ? 'Pay less to gain more.' : 'A higher price increases your gain.'}</div>
 ${
   mine
     ? `<p class="success">Traded at £${mine.price}. You gained £${Math.abs(c.limit - mine.price)}.</p>`
     : `<form id="submit"><label>Your ${c.buy ? 'bid' : 'asking price'} (£)<input type="number" min="${c.buy ? 1 : c.limit}" max="${c.buy ? c.limit : 60}" name="price" value="${order?.price ?? ''}" placeholder="Whole pounds" required></label><div class="actions">${submit(order ? 'Update price' : 'Post price')}${btn('pass', order ? 'Withdraw & pass' : 'Pass for now')}</div></form>`
 }
 <p class="hint">A bid at or above an ask trades at the best existing price. First offer wins ties. You can change an open price or return after passing until the lead closes this round.</p>
 <div class="two book">${col(true)}${col(false)}</div>
 <h3>Trades · ${b.trades.length}</h3>${b.trades.map((t) => `<p>${esc(b.players[t.b].name)} bought from ${esc(b.players[t.s].name)} for £${t.price}.</p>`).join('') || 'No matches yet.'}
 ${b.rounds.length ? `<details><summary>Previous results</summary>${results(b)}</details>` : ''}`
}
function results(b) {
  return `<h3>Market results</h3><table><thead><tr><th>Round</th><th>Mean price</th><th>Trades / target</th><th>Gains / target</th><th>Tax collected</th></tr></thead><tbody>${b.rounds.map((r, i) => `<tr><td>${marketLabels[i]}</td><td>${price(r.avg)}</td><td>${r.trades.length} / ${r.q}</td><td>£${r.total} / £${r.possible}</td><td>£${r.revenue}</td></tr>`).join('')}</tbody></table>
 <p class="hint">Targets assume competitive trading at this tax. Gains include tax revenue. A different allocation can change total gains even with the same number of trades.</p>
 ${b.rounds.map((r, i) => `<details ${i === b.rounds.length - 1 ? 'open' : ''}><summary>${marketLabels[i]} · equilibrium £${r.low}–£${r.high}</summary>${curves(r)}<p>Competitive quantity ${r.q}. Your gain was £${r.gains[b.me]}.</p></details>`).join('')}`
}
function graphs(r, b) {
  const post = b.posts[b.me]
  const p =
    b.winner === null ? (post?.price ?? (r.k ? 14 : 16)) : (r.k ? [18, 16, 12] : [12, 16, 20])[b.winner]
  return `<h2>${r.k ? 'A city rent ceiling' : 'A minimum wage'}</h2>
 <p>${r.k ? 'The council wants lower rents. A ceiling is the maximum legal rent. Compare flexible supply with a fixed stock of homes.' : 'The government wants to raise low wages. A floor is the lowest legal wage. Compare many employers with one powerful employer.'}</p>
 <div class="two"><label>Assumption<select id="alt" name="alt">${options(r.k ? ['Flexible supply', 'Fixed housing stock'] : ['Competitive firms', 'Single employer'], post?.alt ? 1 : 0)}</select></label>
 <label>${r.k ? 'Rent cap' : 'Wage floor'} <output id="level">${p}</output><input name="price" type="range" min="9" max="25" value="${p}" id="price"></label></div>
 <div id="diagram"></div><label>Pin an explanation to<select name="pin" id="pin">${options(['Demand at the line', 'Supply at the line', 'Market outcome'], post?.pin ?? 2)}</select></label>
 <details><summary>How this model works</summary><p>Demand = 30 − price. Supply = price − 6. Both equal 12 at 18. ${r.k ? 'With fixed supply, 12 hundred homes remain available at every rent. A cap above 18 has no effect.' : 'With one employer, marginal labour cost is 6 + twice the number of jobs. Hiring stops at 8 hundred jobs with a wage of 14 before the floor. Above 14, employment is the smaller of supply and demand at the floor.'}</p><p>The model assumes identical units and no evasion. The gap compares supply and demand at the actual price. With a single employer, it can reflect the firm’s decision to limit hiring.</p></details>`
}
export function redraw() {
  const el = document.querySelector('#diagram')
  if (!el) return
  const price = +document.querySelector('#price').value
  document.querySelector('#level').textContent = price
  el.innerHTML = diagram(
    +el.dataset.housing,
    !!+document.querySelector('#alt').value,
    price,
    +document.querySelector('#pin').value,
  )
}
function article(k, b) {
  const [title, ...paras] = readings[k]
  return `<h2>${title}</h2><small>Fictional policy brief · city council</small>
 <div class="reading">${paras.map((txt, i) => `<section><p id="para-${i + 1}">${esc(txt)}</p>${!b.phase ? btn('quote', 'Use paragraph ' + (i + 1), 'link', 'data-p="' + (i + 1) + '"') : '<small>¶' + (i + 1) + ' · ' + Object.values(b.posts).filter((post) => post.p === i + 1).length + ' notes</small>'}</section>`).join('')}</div>`
}
function observatory(r, b) {
  const post = b.posts[b.me]
  const keys = b.phase ? [0, 1, 2, 3, 4] : b.my.keys
  return `<h2>${esc(b.period)}</h2><small>${r.k ? 'Use one economy and the specified units' : 'Fictional annual releases · Meridian'}</small>
 ${keys
   .map((j) => {
     const [label, unit, series, url] = indicators[j]
     const reports = Object.values(b.posts)
       .flatMap((p) => p.data)
       .filter((d) => d.j === j)
     const earlier = r.k
       ? (b.phase === 3 ? b.history.slice(0, -1) : b.history).map(
           (h) => h.rows.find((d) => d.j === j)?.value,
         )
       : series.slice(0, b.cycle + 3)
     const datum = post?.data?.find((d) => d.j === j)
     const latest = r.k ? reports[0]?.value : series[b.cycle + 3]
     const delta = latest - earlier.at(-1)
     return `<section class="indicator"><div class="line"><h3>${label}</h3><strong>${latest ?? '—'}${latest !== undefined && j !== 4 ? '%' : ''}</strong></div>
    <small>${unit}</small>${trend([...earlier, latest].filter((v) => v !== undefined))}
    ${Number.isFinite(delta) ? `<p>Change from last release · ${delta > 0 ? '+' : ''}${+delta.toFixed(4)} ${j === 4 ? 'local units' : 'percentage points'}</p>` : ''}
    ${
      !b.phase && r.k
        ? `<a target="_blank" rel="noopener" href="${url}">Find annual data at the World Bank ↗</a>
      <label>Reported figure<input name="value${j}" type="number" step="any" required value="${datum?.value ?? ''}"></label>
      <label>Source and date<input name="source${j}" required minlength="3" maxlength="180" value="${esc(datum?.source)}" placeholder="Publisher, year and table or URL"></label>`
        : ''
    }
    ${b.phase && r.k ? reports.map((d) => `<p>${d.value} · ${esc(d.source)}</p>`).join('') : ''}
    ${new Set(reports.map((d) => d.value)).size > 1 ? '<p class="warn">Sources differ. The plot uses the first report in roster order. Explain the difference in the bulletin.</p>' : ''}</section>`
   })
   .join('')}
 ${b.history.length ? `<details><summary>Bulletin archive · ${b.history.length}</summary>${b.history.map((h) => `<h4>${esc(h.period)} · ${esc(h.stance)}</h4><p>${esc(h.memo)}</p>`).join('')}</details>` : ''}`
}
function prepare(r, b, c) {
  if (r.id === 'market') return market(r, b)
  const old = b.posts[b.me]
  let body = ''
  if (r.id === 'bank')
    body = `<h2>${c.cases[r.k]}</h2><p>In this fictional economy, target inflation is 2%. The policy rate is ${outlook(r.k, 1).rate}%. Report the direction of change, one figure and a policy risk. Colleagues hold the other evidence.</p>`
  if (r.id === 'graph')
    body = graphs(r, b).replace('id="diagram"', 'id="diagram" data-housing="' + r.k + '"')
  if (r.id === 'observatory') body = observatory(r, b)
  if (r.id === 'econ-circles')
    body =
      article(r.k, b) +
      `<p class="hint">Highlight a phrase and click its paragraph button, or use the whole paragraph.</p>
 <label>Selected evidence<textarea name="quote" rows="3" maxlength="500" readonly placeholder="Choose evidence above">${esc(old?.quote)}</textarea></label><input type="hidden" name="p" value="${old?.p ?? 0}">`
  return `<div class="brief"><small>Private role</small><h3>${b.my.name}</h3>${esc(b.my.brief || 'Explain the change in your indicator. Identify one possible cause and a limitation.')}</div>
 <form id="submit">${body}${area(r.id === 'graph' ? 'Explain your pin' : 'Your evidence and interpretation', old?.text, 'text', 450, 8, c.stem)}
 ${submit(old ? 'Update contribution' : 'Submit contribution')}</form>
 <p class="hint">Your report stays private until discussion. You can edit it until then.</p>`
}
function evidence(r, b) {
  if (r.id === 'market') return results(b)
  if (r.id === 'graph')
    return (
      '<h3>Explore the model</h3>' +
      graphs(r, b).replace('id="diagram"', 'id="diagram" data-housing="' + r.k + '"')
    )
  if (r.id === 'econ-circles')
    return `<details><summary>Read the policy brief</summary>${article(r.k, b)}</details>`
  if (r.id === 'observatory') return observatory(r, b)
  return `<div class="brief">Target 2% · current rate ${outlook(r.k, 1).rate}%<p>Your briefing · ${esc(b.my.brief)}</p></div>`
}
function posts(r, b) {
  return `<h3>Group evidence</h3>${Object.entries(b.posts)
    .map(
      ([n, p]) => `<article class="report">
 <div class="line"><b>${esc(b.players[n].name)}</b><small>${esc(b.players[n].role)}</small></div>
 ${p.quote ? `<blockquote>¶${p.p} · ${esc(p.quote)}</blockquote>` : ''}
 ${p.values ? `<button type="button" data-action="pin" data-price="${p.price}" data-alt="${+p.alt}" data-pin="${p.pin}" class="link">Show pin · ${p.alt ? (r.k ? 'Fixed stock' : 'Single employer') : 'Competitive'} · policy ${p.price} → quantity ${p.values.q}</button>` : ''}
 ${p.data ? p.data.map((d) => `<p>${indicators[d.j][0]} · ${d.value} · ${esc(d.source)}</p>`).join('') : ''}<p>${esc(p.text)}</p>
 ${b.phase === 1 && +n !== b.me ? btn('peer', 'Respond to ' + esc(b.players[n].name), 'link', 'data-peer="' + n + '"') : ''}
 </article>`,
    )
    .join('')}`
}
function decide(r, b, c) {
  const vote = b.votes[b.me]
  return `<h2>${c.question}</h2><p>Check another person’s evidence below. Explain how it affects your decision.</p>
 <form id="submit"><fieldset><legend>Your vote</legend>${radios(choices(r.id, r.k), vote?.choice)}</fieldset>
 <label>Whose evidence are you using?<select required name="peer"><option value="">Choose a colleague</option>${Object.keys(
   b.posts,
 )
   .filter((n) => +n !== b.me)
   .map(
     (n) =>
       `<option value="${n}" ${+n === vote?.peer ? 'selected' : ''}>${esc(b.players[n].name)} · ${esc(b.players[n].role)}</option>`,
   )
   .join('')}</select></label>
 ${area('Respond to their evidence', vote?.text, 'text', 450, 8, 'I agree with … because … One possible limitation is …')}${submit(vote ? 'Update vote' : 'Vote and explain')}</form>
 ${evidence(r, b)}${posts(r, b)}`
}
function outcome(r, b) {
  const opts = choices(r.id, r.k)
  const tally = `<div class="brief"><small>Group decision</small><h2>${opts[b.winner]}</h2>${opts.map((name, i) => `<div class="line"><span>${name}</span><b>${b.counts[i]} votes</b></div>`).join('')}</div>`
  let extra = ''
  if (r.id === 'bank') {
    extra = `<h3>One-year scenario</h3><table><tr><th>Decision</th><th>Rate</th><th>Inflation</th><th>Output gap</th></tr>${opts
      .map((s, i) => {
        const o = outlook(r.k, i)
        return `<tr class="${i === b.winner ? 'selected' : ''}"><td>${s}</td><td>${o.rate}%</td><td>${o.infl}%</td><td>${o.gap}%</td></tr>`
      })
      .join(
        '',
      )}</table><details><summary>How the projections work</summary><p>This simplified model illustrates how a rate change could affect the economy. Current inflation is ${[4.2, 1.1, 3.6][r.k]}% and the output gap is ${[-0.4, -2.4, 1.8][r.k]}%. Let Δ be the rate change in percentage points.</p><p>Next inflation = 2 + 0.7 × (inflation − 2) + 0.2 × gap − 0.6 × Δ. Next gap = 0.7 × gap − 0.8 × Δ. A negative gap means spare capacity. Exchange rates and supply shocks are held fixed.</p></details>`
  } else if (r.id === 'graph') {
    const p = (r.k ? [18, 16, 12] : [12, 16, 20])[b.winner]
    extra = `<h3>Same policy, different assumptions</h3><p>Competitive quantity · ${model(r.k, false, p).q} hundred. ${r.k ? 'Fixed stock' : 'Single employer'} · ${model(r.k, true, p).q} hundred.</p>`
  }
  return tally + extra
}
function conclusion(r, b, c) {
  const [q, opts, correct, why] = b.quiz
  return `${outcome(r, b)}
 ${
   b.phase === 3
     ? `<div class="paper"><small>Group statement</small><h3>${esc(b.memo)}</h3><p>${b.correct} of ${b.players.filter((p) => p.done).length} correct on the individual check.</p>
 <p>Debrief together. Whose evidence changed your explanation? What would you do differently next time?</p>
 <div class="actions">${btn('export', 'Download record', 'primary')}${r.id === 'observatory' ? btn('series', 'Save series for next time') : ''}</div></div>`
     : ''
 }
 <h3>Individual check</h3><p>${q}</p>
 ${
   !b.answer && b.phase === 2
     ? `<form id="submit">${radios(opts)}${area('Explain your answer in your own words')}${submit('Submit final answer')}</form>`
     : `<p class="success">${b.answer ? (b.answer.choice === correct ? 'Correct.' : 'Revisit this idea.') : 'No answer submitted.'} ${why}</p>${b.answer ? `<p>Your explanation · ${esc(b.answer.text)}</p>` : ''}`
 }
 <details open><summary>Decision notes</summary>${Object.entries(b.votes)
   .map(
     ([n, v]) =>
       `<article class="report"><b>${esc(b.players[n].name)} → ${esc(b.players[v.peer].name)}</b><p>${esc(v.text)}</p></article>`,
   )
   .join('')}</details>
 ${evidence(r, b)}${posts(r, b)}`
}
export function controls(r, b, number = '') {
  const n = b.players?.length ?? b.count,
    d = b.done ?? b.players.filter((p) => p.done).length
  const canSkip = d >= 3 && d < n,
    isMarket = r.id === 'market'
  const ties = b.counts.flatMap((n, i) => (n === Math.max(...b.counts) ? [i] : []))
  const next =
    b.phase === 0 && isMarket && b.round < 2 ? 'round ' + (b.round + 2) + '' : phases[b.phase + 1]
  return `<form class="advance" data-number="${number}" data-seq="${b.seq}">
 ${b.phase === 2 ? area('Group statement · agree the wording together', '', 'memo', 1000, 12, byId(r.id).product) : ''}
 ${b.phase === 1 && ties.length > 1 && d >= 3 ? `<label>Resolve a tie with your group<select name="tie" required><option value="">Choose a tied option</option>${ties.map((i) => `<option value="${i}">${choices(r.id, r.k)[i]}</option>`).join('')}</select></label>` : ''}
 ${canSkip ? '<label class="radio"><input name="skip" type="checkbox" required>Continue without missing responses</label>' : ''}
 <button class="primary" ${d < 3 ? 'disabled' : ''}>${b.phase === 2 ? 'Publish & review' : 'Continue to ' + next} →</button></form>`
}
function side(r, b, c) {
  const n = b.players.filter((p) => p.done).length
  const lead = b.players[b.captain].name
  const complete = r.id === 'observatory' && b.history.length >= (r.k ? 24 : 5)
  const repeat = complete
    ? '<p>Series complete. Download the bulletin to keep it.</p>'
    : `<form id="again">${r.id === 'observatory' && r.k ? '<label>New release<input name="period" required minlength="2" maxlength="70" placeholder="Economy and year"></label>' : ''}${submit(r.id === 'observatory' ? 'Next release' : 'Play again')}</form>`
  return `<aside><section class="panel">
 <div class="line"><h3>Group ${r.number}</h3><b>${n} / ${b.players.length} ready</b></div><progress value="${n}" max="${b.players.length}"></progress>
 <p class="hint">${b.phase === 2 ? c.product : b.phase === 3 ? 'Discuss one thing you would change.' : b.phase === 0 ? (r.practice ? 'Try your role, then choose Fill other seats. To simulate everyone, choose Fill all remaining. Continue here when ready.' : 'Everyone contributes before the group moves on.') : 'Draw on a classmate’s evidence. Votes are counted together.'}</p>
 ${b.lead ? (b.phase === 3 ? repeat : controls(r, b)) : `<p>${esc(lead)} leads this group.</p>`}
 <details><summary>Participants</summary>${b.players.map((p, i) => `<div class="line"><span>${esc(p.name)}${b.me === i ? ' · you' : ''}${b.captain === i ? ' · lead' : ''}</span>${!p.online ? 'Offline' : p.done ? '✓' : '…'}</div>`).join('')}</details>
 </section>
 <section class="panel"><h3>Group discussion</h3><div id="messages">${b.chat.map((m) => `<p><b>${esc(b.players[m.i].name)}</b> ${esc(m.text)}</p>`).join('') || '<p>Use this space to ask a question or negotiate. Keep private information to yourself.</p>'}</div>
 <form id="chat"><input name="text" maxlength="320" aria-label="Message" required placeholder="Message your group"><button>Send</button></form></section>
 <details class="panel"><summary>Language & concepts</summary><p>${c.terms}</p><em>${c.stem}</em></details></aside>`
}
export function board(r, c) {
  const b = r.board
  const stage = b.phase === 0 && r.id === 'market' ? 'Trade' : phases[b.phase]
  const practice = r.practice
    ? `<section class="testbar"><b>Test room</b>
 <label>View as <select id="seat">${options(
   b.players.map((p, i) => p.name + ' · ' + p.role),
   b.me,
 )}</select></label>
 ${b.phase < 3 ? btn('others', 'Fill other seats') + btn('fill', 'Fill all remaining') : ''}${btn('restart', 'Reset')}</section>`
    : ''
  return (
    practice +
    `<div class="line heading"><h1>${c.name}</h1><div class="steps">${phases.map((p, i) => `<span class="${b.phase === i ? 'current' : ''}">${i + 1} ${i === 0 && r.id === 'market' ? 'Trade' : p}</span>`).join('')}</div></div>
 <div class="layout"><section class="panel task"><div class="line"><small>${esc(b.players[b.me].name)} · ${stage} · ${c.cases[r.k]}</small><b class="badge">${b.players[b.me].done ? '✓ Submitted' : b.phase === 3 ? 'Complete' : 'Your turn'}</b></div>
 ${b.phase === 0 ? prepare(r, b, c) : b.phase === 1 ? decide(r, b, c) : conclusion(r, b, c)}
 </section>${side(r, b, c)}</div>`
  )
}
