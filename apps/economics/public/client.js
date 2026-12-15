import { indicators, courses, byId, symbol, phases, choices } from './course.js'
import { board, esc, btn, controls, redraw, marketLabels } from './board.js'
const $ = (s) => document.querySelector(s)
const main = $('main'),
  dialog = $('dialog')
const query = new URLSearchParams(location.search)
const mobile =
  /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const link = (id, test = false) => '/economics/?' + (test ? 'test' : 'tool') + '=' + id
const nav = (html) => ($('nav').innerHTML = html)
let r,
  ws,
  opening,
  selected,
  loading = false,
  timeout,
  closed = false,
  session,
  selection,
  retry = 0
const drafts = new Map()
function notify(text) {
  const n = $('#notice')
  ;(dialog.open ? dialog : document.body).append(n)
  n.textContent = text
  n.hidden = false
  clearTimeout(timeout)
  timeout = setTimeout(() => (n.hidden = true), 5500)
}
function modal(body) {
  document.body.append($('#notice'))
  dialog.innerHTML = btn('dismiss', 'Close ×', 'close') + body
  if (!dialog.open) dialog.showModal()
}
const steps = (c) => `<ol>${c.steps.map((s) => '<li>' + s + '</li>').join('')}</ol>`
const nameField = `<label>Nickname<input name="name" required maxlength="20" pattern=".*\\S.*" placeholder="First name or nickname"></label>`
function home() {
  nav(btn('join', 'Join a room', 'primary'))
  main.innerHTML = `<section class="hero"><div><small>Economics · collaborative learning</small><h1>Think like an economist</h1>
 <p>Trade, test a model or advise a committee. Use a classmate’s evidence to defend your decision.</p>
 <span>3–20 per group · up to 200 in a class · laptop only</span></div>${symbol('market')}</section>
 <div class="line heading"><h2>Choose a session</h2><span>Try each role on your own in a test room.</span></div>
 <div class="catalog">${courses
   .map(
     (
       c,
     ) => `<article style="--tone:${c.color}"><div class="line"><small>${c.kind} · ${c.time} min</small>${symbol(c.id)}</div>
 <h2>${c.name}</h2><p>${c.description}</p><div class="line"><a href="${link(c.id, true)}">Test room</a><a class="open" href="${link(c.id)}">Open →</a></div></article>`,
   )
   .join('')}
 <article class="guide"><small>Teaching a class?</small><h2>One code for everyone</h2><p>Choose an activity, select “Tutor with groups” and share your code. Start after everyone has joined. Students work in separate groups.</p>${btn('guide', 'Tutor guide', 'link')}</article></div>`
}
function guide() {
  modal(
    `<h2>Leading a session</h2><ol><li>Choose an activity and case. Try a test room first. Use Fill other seats to practise your own role.</li><li>For 3–20 participants, choose Play with my group. You take part. For a class of 3–200 choose Tutor with groups. You oversee the session.</li><li>Share the code and wait for everyone. Starting locks the roster. Students are randomly assigned to balanced groups. The first online student in each group leads it.</li><li>Students prepare, discuss, vote and answer independently. The lead or tutor advances each group. Wait for everyone when possible. At least three responses are required.</li><li>Each group agrees on a statement before the lead publishes it. Download the record before closing. The host can close the entire session.</li></ol><p>Rooms are temporary. Stay in the same tab to reconnect. For the Observatory, save a series file after each release and load it into a new session.</p>`,
  )
}
function setup(c) {
  selected = c
  nav(btn('join', 'Join a room', 'primary'))
  const obs = c.id === 'observatory'
  main.innerHTML = `<div class="heading"><a href="/economics/">← All economics tools</a></div>
 <div class="layout setup"><section class="panel task"><div class="line"><small>${c.topic} · ${c.time} min</small><div class="illustration" style="color:${c.color}">${symbol(c.id)}</div></div>
 <h1>${c.name}</h1><p>${c.description}</p>${steps(c)}<div class="brief"><b>Key idea</b><p>${c.terms}</p><em>${c.stem}</em></div></section>
 <section class="panel"><h2>Start a session</h2>
 <form id="create"><label>Case<select name="k" id="k">${c.cases.map((s, i) => `<option value="${i}">${s}</option>`).join('')}</select></label>
 <label>How will you take part?<select name="mode" id="mode"><option value="group">Play with my group · 3–20</option><option value="class">Tutor with groups · up to 200</option><option value="test">Test on my own</option></select></label>
 <div id="nickname">${nameField}</div>
 <label id="cap" hidden>Maximum group size<select name="cap">${[5, 8, 10, 15, 20].map((n) => `<option>${n}</option>`).join('')}</select></label>
 <label id="count" hidden>Practice seats<select name="count">${seatOptions(5)}</select></label>
 ${
   obs
     ? `<label id="restore">Continue a saved series (optional)<input type="file" id="file" accept=".json"></label>
 <label id="period" hidden>Economy and year<input name="period" maxlength="70" placeholder="e.g. Canada 2023"></label>`
     : ''
 }
 <button class="primary" id="go">Create room →</button></form>
 <p class="hint">Use nicknames. Rooms close after three idle hours or a service restart. Download your work before leaving.</p>
 <a href="${link(c.id, true)}">Open a ready-made test room →</a></section></div>`
}
function seatOptions(current) {
  return Array.from(
    { length: 18 },
    (_, i) => `<option ${i + 3 === current ? 'selected' : ''}>${i + 3}</option>`,
  ).join('')
}
function join(code = '') {
  modal(
    `<h2>Join economics</h2><form id="join"><label>Room code<input name="code" required maxlength="4" pattern="[A-Za-z]{4}" value="${esc(code)}" placeholder="ABCD"></label>${nameField}<button class="primary">Join room</button></form>`,
  )
}
function lobby() {
  const c = byId(r.id)
  return `<div class="heading"><small>${r.large ? 'Class session' : 'Group session'} · ${c.cases[r.k]}</small><h1>${c.name}</h1></div>
 <div class="layout"><section class="panel task"><h2>How to take part</h2>${steps(c)}
 <div class="brief"><b>${c.terms}</b><p>${c.stem}</p></div>
 <p>Use this tab to reconnect. Starting locks the roster. Keep names and messages appropriate for class.</p></section>
 <section class="panel"><small>Room code</small><h1 class="code">${r.code}</h1>${btn('copy', 'Copy invitation')}
 <h3>${r.total} of ${r.large ? 200 : 20} joined</h3>
 <p>${r.plan ? `${r.plan.length} group(s) · ${Math.min(...r.plan)}–${Math.max(...r.plan)} per group` : 'At least 3 players needed'}</p>
 ${r.host ? btn('start', 'Start session', 'primary', !r.plan || r.people.some((p) => !p.online) ? 'disabled' : '') : btn('leave', 'Leave lobby')}
 <div class="roster">${r.people.map((p, i) => `<div class="line"><span>${esc(p.name)}</span>${p.online ? '✓' : 'Offline'}${r.host && !p.online ? btn('remove', 'Remove', 'link', 'data-i="' + i + '"') : ''}</div>`).join('')}</div></section></div>`
}
function dashboard(c) {
  return `<div class="line heading"><div><small>Tutor view · ${r.total} students · ${r.groups.length} groups</small><h1>${c.name}</h1></div>${btn('export', 'Download group statements')}</div>
 <p>Group leads control their own stages. Step in here if needed. Only advance a group after checking with its members.</p>
 <div class="catalog">${r.groups
   .map(
     (
       g,
     ) => `<section class="panel"><div class="line"><h3>Group ${g.n}</h3><small>${g.online}/${g.count} online</small></div>
 <b>${r.id === 'market' && !g.stage ? marketLabels[g.round] : phases[g.stage]} · ${g.done}/${g.count}</b>
 <progress value="${g.done}" max="${g.count}"></progress><p>${esc(g.decision || g.period)}</p><p>${esc(g.memo)}</p>
 <details data-key="group${g.n}"><summary>Participants & controls</summary>${g.members.map((p) => `<div class="line">${esc(p.name)} <span>${!p.online ? 'Offline' : p.done ? 'Ready' : 'Working'}</span></div>`).join('')}
 ${g.stage < 3 ? controls(r, { ...g, phase: g.stage }, g.n) : ''}</details></section>`,
   )
   .join('')}</div>`
}
function capture() {
  const data = {}
  document.querySelectorAll('main :is(input,textarea,select)').forEach((el) => {
    if (!el.name || el.type === 'file') return
    const key =
      ((el.form?.dataset.number && el.form.dataset.number + '-' + el.form.dataset.seq) ||
        el.form?.id ||
        '') +
      ':' +
      el.name +
      (el.type === 'radio' ? el.value : '')
    data[key] = [
      el.type === 'radio' || el.type === 'checkbox' ? el.checked : el.value,
      el === document.activeElement ? (el.selectionStart ?? 0) : -1,
      el.selectionEnd,
    ]
  })
  return data
}
function restore(data) {
  document.querySelectorAll('main :is(input,textarea,select)').forEach((el) => {
    const key =
      ((el.form?.dataset.number && el.form.dataset.number + '-' + el.form.dataset.seq) ||
        el.form?.id ||
        '') +
      ':' +
      el.name +
      (el.type === 'radio' ? el.value : '')
    if (!data[key]) return
    const [v, start, end] = data[key]
    if (el.type === 'radio' || el.type === 'checkbox') el.checked = v
    else el.value = v
    if (start !== -1) {
      el.focus({ preventScroll: true })
      if (end != null) el.setSelectionRange(start, end)
    }
  })
}
const pageKey = (room) =>
  room?.board ? room.board.seq + '-' + room.board.me : room?.started ? 'tutor' : 'lobby'
function paint(data) {
  const before = pageKey(r),
    after = pageKey(data),
    same = before === after && r
  const details = [...main.querySelectorAll('details')].map((x) => x.open)
  if (r?.started) {
    const fields = capture()
    if (same && r.board && !r.board.players[r.board.me].done && data.board.players[data.board.me].done)
      for (const key of Object.keys(fields)) if (key.startsWith('submit:')) delete fields[key]
    if (r.board?.seq !== data.board?.seq) drafts.clear()
    else drafts.set(before, fields)
  }
  const scroll = window.scrollY
  const oldCount = r?.board?.chat.length
  const sideScroll = $('aside')?.scrollTop
  const oldScroll = $('#messages')?.scrollTop
  r = data
  const c = byId(r.id)
  document.title = c.name + ' · Economics'
  nav(
    `<span>${r.practice ? 'Private practice' : 'Room ' + r.code}</span>${btn('help', 'Instructions')}${r.host ? btn('end', r.practice ? 'Exit test' : 'End session') : ''}`,
  )
  main.innerHTML = !r.started ? lobby() : r.tutor ? dashboard(c) : board(r, c)
  if (r.started) {
    if (same)
      main.querySelectorAll('details').forEach((d, i) => {
        if (i < details.length) d.open = details[i]
      })
    restore(drafts.get(after) || {})
    redraw()
    if (same && $('aside')) $('aside').scrollTop = sideScroll || 0
    const messages = $('#messages')
    if (messages)
      messages.scrollTop = oldCount === r.board.chat.length ? oldScroll || 0 : messages.scrollHeight
  }
  window.scrollTo(0, same ? scroll : 0)
}
function send(m) {
  if (ws?.readyState !== 1) return notify('Connecting. Try again in a moment.')
  ws.send(JSON.stringify({ seq: r?.board?.seq, ...m }))
}
function finish(text) {
  closed = true
  if (session) sessionStorage.removeItem('economics-' + session.code)
  ws?.close()
  dialog.close()
  nav(btn('join', 'Join a room'))
  main.innerHTML = `<section class="panel heading"><h2>${esc(text)}</h2><a href="/economics/">Return to Economics</a></section>`
}
function open(m) {
  if (loading) return
  loading = true
  opening = m
  ws = new WebSocket(
    (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/play?app=economics',
  )
  ws.onopen = () => {
    retry = 0
    send(opening)
    opening = null
  }
  ws.onmessage = (e) => {
    const msg = JSON.parse(e.data)
    if (msg.key) {
      session = msg.key
      sessionStorage.setItem('economics-' + session.code, session.token)
      history.replaceState(null, '', '/economics/?room=' + session.code)
      dialog.close()
    } else if (msg.room) {
      loading = false
      paint(msg.room)
    } else if (msg.ended || msg.replaced)
      finish(msg.replaced ? 'This seat opened in another tab.' : 'This session has ended.')
    else if (msg.error) {
      loading = false
      if (!session) {
        ws.onclose = null
        ws.close()
        if (m.type === 'join') join(m.code)
      }
      notify(msg.error)
    }
  }
  ws.onclose = () => {
    loading = false
    if (closed) return
    if (!session) return notify('Cannot connect. Reload to try again.')
    notify('Reconnecting to your group…')
    setTimeout(() => open({ type: 'resume', ...session }), Math.min(5000, 700 * ++retry))
  }
}
function download(series = false) {
  const c = byId(r.id),
    b = r.board
  const rows = r.tutor ? r.groups : []
  const votes = b
    ? Object.entries(b.votes).map(
        ([n, v]) => b.players[n].name + ' on ' + b.players[v.peer].name + ' — ' + v.text,
      )
    : []
  const text = series
    ? JSON.stringify({ version: 1, kind: 'economic-series', k: r.k, history: b.history }, null, 2)
    : [
        c.name,
        c.cases[r.k],
        new Date().toLocaleDateString(),
        ...(r.tutor
          ? rows.map((g) => `Group ${g.n} · ${g.decision}\n${g.memo || 'In progress'}`)
          : [
              'Group ' + r.number,
              b.period,
              choices(r.id, r.k)[b.winner],
              b.memo,
              ...Object.entries(b.posts).map(
                ([i, p]) =>
                  `${b.players[i].name} · ${b.players[i].role}\n${p.quote || ''} ${p.text}${p.values ? ' · policy ' + p.price + ' → ' + p.values.q : ''}${p.data ? '\n' + p.data.map((d) => indicators[d.j][0] + ' ' + d.value + ' · ' + d.source).join('\n') : ''}`,
              ),
              ...votes,
              ...(b.rounds || []).map(
                (v, i) =>
                  marketLabels[i] +
                  ' · trades ' +
                  v.trades.length +
                  ' · mean ' +
                  (v.avg ?? '—') +
                  ' · gains £' +
                  v.total,
              ),
              'Individual check',
              b.quiz[0],
              b.answer ? b.quiz[1][b.answer.choice] : 'No answer',
              b.answer?.text || '',
              b.quiz[3],
            ]),
      ].join('\n\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type: series ? 'application/json' : 'text/plain' }))
  a.download = r.id + '-' + r.code + (series ? '-series.json' : '.txt')
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
document.addEventListener('selectionchange', () => {
  const s = getSelection(),
    para = s.anchorNode?.parentElement?.closest('.reading p')
  if (para && s.toString().trim() && para.contains(s.focusNode))
    selection = { id: para.id, text: s.toString().trim() }
})
document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-action]')
  if (!el) return
  const a = el.dataset.action,
    b = r?.board
  if (a === 'dismiss') dialog.close()
  if (a === 'guide') guide()
  if (a === 'join') join()
  if (a === 'help') {
    const c = byId(r.id)
    modal(
      `<h2>${c.name}</h2>${steps(c)}<p>${c.terms}</p><p>${c.product}</p>${r.practice ? '<p>Switch roles with View as. Fill simulated answers, then advance with the group controls. The group lead writes the joint statement.</p>' : ''}`,
    )
  }
  if (a === 'quote') {
    const id = 'para-' + el.dataset.p
    $('#submit [name=quote]').value = selection?.id === id ? selection.text : $('#' + id).textContent
    $('#submit [name=p]').value = el.dataset.p
    selection = null
    $('#submit [name=text]').focus()
  }
  if (a === 'peer') {
    $('[name=peer]').value = el.dataset.peer
    $('#submit [name=text]').focus()
  }
  if (a === 'pin') {
    for (const k of ['price', 'alt', 'pin']) $('#' + k).value = el.dataset[k]
    redraw()
    $('#diagram').scrollIntoView({ block: 'center' })
  }
  if (a === 'copy') {
    const url = location.origin + '/economics/?room=' + r.code
    try {
      await navigator.clipboard.writeText(url)
      notify('Invitation link copied.')
    } catch {
      prompt('Copy this link', url)
    }
  }
  if (
    a === 'start' &&
    confirm('Start with ' + r.total + ' students? Joining closes when the session starts.')
  )
    send({ type: 'start' })
  if (a === 'leave') send({ type: 'leave' })
  if (a === 'remove') send({ type: 'remove', index: +el.dataset.i, name: r.people[el.dataset.i].name })
  if (
    a === 'end' &&
    (r.practice || confirm('End this session for everyone? Download completed work first.'))
  ) {
    send({ type: 'close' })
    if (r.practice) location.assign('/economics/')
  }
  if (a === 'restart')
    modal(
      `<h2>New test room</h2><form id="reset"><label>Seats<select name="count">${seatOptions(b.players.length)}</select></label><label>Case<select name="k">${byId(
        r.id,
      )
        .cases.map((t, i) => `<option value="${i}" ${i === r.k ? 'selected' : ''}>${t}</option>`)
        .join('')}</select></label><button class="primary">Reset test room</button></form>`,
    )
  if (a === 'pass') send({ type: 'submit', pass: true })
  if (a === 'fill' || a === 'others') {
    send({ type: 'fill', all: a === 'fill' })
    if (b.phase === 2 && $('.advance textarea') && !$('.advance textarea').value)
      $('.advance textarea').value = sampleMemo(r)
  }
  if (a === 'export' || a === 'series') download(a === 'series')
})
function sampleMemo(r) {
  return {
    market:
      'Demand increased willingness to pay. A seller tax then raised the minimum acceptable price. Negotiation may have prevented some profitable trades.',
    bank: 'We weighed inflation against employment. Higher rates could reduce spending, but weaker demand may also reduce hiring.',
    graph:
      'The effect depends on whether the control binds and how supply responds. Compare the two models before extending this policy.',
    'econ-circles':
      'Our recommendation depends on the comparison group. A pilot with similar districts could separate the policy effect from other changes.',
    observatory:
      'Activity and prices may move in different directions. Compare the next release with the labour market before drawing a conclusion.',
  }[r.id]
}
document.oninput = (e) => {
  if (e.target.id === 'price') redraw()
}
document.onchange = (e) => {
  if (e.target.id === 'seat') send({ type: 'seat', index: +e.target.value })
  if (['pin', 'alt'].includes(e.target.id)) redraw()
  if (['mode', 'k'].includes(e.target.id)) {
    const mode = $('#mode').value
    $('#cap').hidden = mode !== 'class'
    $('#count').hidden = mode !== 'test'
    $('#nickname').hidden = mode === 'test'
    $('#nickname input').disabled = mode === 'test'
    $('#go').textContent = mode === 'test' ? 'Open test room' : 'Create room →'
    if ($('#period')) {
      $('#restore').hidden = mode === 'test'
      $('#period').hidden = mode === 'test' || $('#k').value === '0'
      $('#period input').required = !$('#period').hidden
    }
  }
}
document.onsubmit = async (e) => {
  e.preventDefault()
  const form = e.target,
    v = Object.fromEntries(new FormData(form)),
    b = r?.board
  try {
    if (form.id === 'join') return open({ type: 'join', name: v.name, code: v.code.toUpperCase() })
    if (form.id === 'create') {
      let history
      const file = $('#file')?.files[0]
      if (file && v.mode !== 'test') {
        if (file.size > 640000) throw Error('Choose a series file under 640 KB.')
        const archive = JSON.parse(await file.text())
        if (
          archive.kind !== 'economic-series' ||
          archive.version !== 1 ||
          archive.k !== +v.k ||
          !Array.isArray(archive.history)
        )
          throw Error('Choose a series file for the same case.')
        history = archive.history
      }
      return open({
        type: 'create',
        id: selected.id,
        k: +v.k,
        name: v.name || 'Practice',
        mode: v.mode,
        count: +v.count,
        cap: +v.cap,
        period: v.period,
        history,
      })
    }
    if (form.id === 'reset') {
      send({ type: 'close' })
      location.replace(link(r.id, true) + '&count=' + v.count + '&k=' + v.k)
      return
    }
    if (form.id === 'chat') {
      send({ type: 'chat', text: v.text })
      form.reset()
      return
    }
    if (form.id === 'again') return send({ type: 'again', period: v.period })
    if (form.classList.contains('advance'))
      return send({
        type: 'next',
        seq: +form.dataset.seq,
        number: +form.dataset.number,
        memo: v.memo,
        tie: +v.tie,
        skip: v.skip === 'on',
      })
    if (form.id === 'submit') {
      const data = b.my.keys?.map((j) => ({ j, value: +v['value' + j], source: v['source' + j] }))
      send({
        type: 'submit',
        text: v.text,
        choice: +v.choice,
        peer: +v.peer,
        price: +v.price,
        alt: v.alt === '1',
        pin: +v.pin,
        p: +v.p,
        quote: v.quote,
        data,
      })
    }
  } catch (err) {
    notify(err.message)
  }
}
function init() {
  home()
  const tool = byId(query.get('tool')),
    test = byId(query.get('test')),
    code = query.get('room') || location.hash.slice(1)
  if (code) {
    const token = sessionStorage.getItem('economics-' + code)
    const invite = JSON.parse(sessionStorage.getItem('invitation') || 'null')
    sessionStorage.removeItem('invitation')
    if (token) return open({ type: 'resume', code, token })
    if (invite?.code === code) return open({ type: 'join', code, name: invite.name })
    return join(code)
  }
  if (test)
    return open({
      type: 'create',
      mode: 'test',
      id: test.id,
      k: +query.get('k') || 0,
      count: +query.get('count') || 5,
      name: 'Test',
    })
  if (tool) setup(tool)
}
if (!mobile) init()
else document.body.classList.add('mobile')
