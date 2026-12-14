import { seminar } from './seminar.js'
import { board, updateBoard } from './boards.js'
import { art, logo } from './art.js'
const $ = (s) => document.querySelector(s)
const main = $('main'),
  dialog = $('dialog')
const esc = (v) =>
  String(v ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
const icon = (name, size = 19) =>
  `<svg width="${size}" height="${size}" aria-hidden="true" class="icon"><use href="/icons.svg#${name}"/></svg>`
const btn = (action, content, style = '', attr = '') =>
  `<button type="button" class="${style}" data-action="${action}" ${attr}>${content}</button>`
const categories = [
  'All games',
  'Writing',
  'Speaking',
  'Vocabulary',
  'Critical thinking',
  'Problem solving',
]
let baseLibrary,
  library,
  room,
  ws,
  category = 'All games',
  size = 0,
  selected,
  toastTimer,
  lastState = '',
  joinedAt = 0,
  attempt = 0
const game = (id) => library.find((g) => g.id === id)
const params = new URLSearchParams(location.search)
// Test mode (/test) runs one client per seat in frames that share this tab's storage.
const seat = window.parent !== window && /^[0-5]$/.test(params.get('seat') || '') ? params.get('seat') : null
const store = {
  key: (k) => (seat === null ? k : 'seat' + seat + ':' + k),
  get: (k) => sessionStorage.getItem(store.key(k)),
  set: (k, v) => sessionStorage.setItem(store.key(k), v),
  remove: (k) => sessionStorage.removeItem(store.key(k)),
}
const code = params.get('room')?.toUpperCase().slice(0, 4)
const session = () => JSON.parse(store.get('session') || 'null')
const nameField = () =>
  `<label>Your name<input name="name" autocomplete="nickname" placeholder="First name or nickname" value="${esc(store.get('nickname'))}" required maxlength="20" pattern=".*\\S.*"></label>`
const studio = seminar({ $, main, dialog, notify, popup, nameField, esc, icon, btn, write })
$('.brand').innerHTML = logo + 'MultiLearning'
$('.brand').onclick = (e) => {
  e.preventDefault()
  if (room) leave()
  else {
    category = 'All games'
    size = 0
    history.replaceState(null, '', '/')
    home()
  }
}
function notify(message) {
  const n = $('#notice')
  ;(dialog.open ? dialog : document.body).append(n)
  n.textContent = message
  n.hidden = false
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (n.hidden = true), 4800)
}
function popup(body) {
  if ($('#notice')) document.body.append($('#notice'))
  dialog.innerHTML = btn('close', icon('x', 22), 'close', 'aria-label="Close"') + body
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
}
function header() {
  $('.collections')?.remove()
  if (!room) $('.brand').insertAdjacentHTML('afterend', studio.navigation())
  if (room?.lesson) {
    $('nav').innerHTML = studio.controls(room) + btn('leave', icon('log-out', 16) + 'Leave', 'outline')
    return
  }
  $('nav').innerHTML =
    btn(
      'help',
      icon('circle-help', 17) + '<span>How to play</span>',
      'quiet',
      'aria-label="How to play"',
    ) +
    (room
      ? btn('leave', icon('log-out') + 'Leave', 'outline')
      : btn('join', 'Join a room' + icon('arrow-right', 17), 'primary'))
}
const meta = (g) =>
  `<div class="meta"><span>${icon('users', 17)}${g.min}–6 players</span><span>${icon('clock-3', 16)}${g.time} min / round</span></div>`
const banner = (g) =>
  `<div class="banner" style="--paint:${g.color}"><span class="caption">${g.category}</span>${art(g.id)}</div>`
function cards() {
  const games = library.filter(
    (g) => (category === 'All games' || g.category === category) && (!size || g.min <= size),
  )
  $('.grid').innerHTML =
    games
      .map(
        (g) => `<button class="card" data-action="open" data-id="${g.id}">${banner(g)}
 <div class="summary"><div class="title">${g.name}</div><p>${g.description}</p><div class="footer">${meta(g)}${icon('arrow-right', 19)}</div></div></button>`,
      )
      .join('') ||
    '<div class="panel empty">This category needs at least 3 players. ' +
      btn('all', 'Show all games', 'outline') +
      '</div>'
  document
    .querySelectorAll('.filter')
    .forEach((b) => b.setAttribute('aria-pressed', b.dataset.cat === category))
}
function home() {
  document.body.className = ''
  header()
  main.innerHTML =
    studio.collection() +
    `<section id="gameshelf" class="intro"><h1>Game library</h1><p>Choose a game to host a session, or join a room with a four-letter code.</p></section>
  <div class="tools"><div class="filters" role="group" aria-label="Filter by skill">${categories.map((cat) => btn('filter', cat, 'filter', 'data-cat="' + cat + '"')).join('')}</div>
 <label class="size">${icon('users', 18)}<select id="size" aria-label="Filter by group size"><option value="0">Any group size</option>${[2, 3, 4, 5, 6].map((n) => '<option value="' + n + '" ' + (size === n ? 'selected' : '') + '>' + n + ' players</option>').join('')}</select>${icon('chevron-down', 16)}</label></div>
 <section class="grid" aria-label="Games" aria-live="polite"></section>`
  $('#size').onchange = (e) => {
    size = +e.target.value
    cards()
  }
  cards()
  studio.route()
}
const options = (values, current) =>
  values
    .map((v, k) => `<option value="${k}" ${k === current ? 'selected' : ''}>${esc(v)}</option>`)
    .join('')
function topics(g, t = 0) {
  const subjects = [...new Set(g.topics.map((o) => o.subject))]
  const sub = g.topics[t].subject
  return `<div class="pair"><label>Subject<select id="subject">${options(subjects, subjects.indexOf(sub))}</select></label>
 <label>Topic<select id="topic" name="topic">${topicList(g, sub, t)}</select></label></div>`
}
function topicList(g, sub, t) {
  return g.topics
    .map((o, k) =>
      o.subject === sub
        ? `<option value="${k}" ${k === t ? 'selected' : ''}>${esc(o.title)}</option>`
        : '',
    )
    .join('')
}
const rules = (g) => `<ol>${g.steps.map((str) => '<li>' + esc(str) + '</li>').join('')}</ol>`
function setup(g) {
  selected = g
  popup(`${banner(g)}<div class="inset"><h2>${g.name}</h2>${meta(g)}${rules(g)}<details class="example"><summary>See a worked example</summary><p>${esc(g.example)}</p></details>
 <form id="create">${nameField()}${topics(g)}<button class="primary wide">Create room ${icon('arrow-right')}</button></form>
 <a class="testlink" href="/test?game=${g.id}">${icon('users', 16)}Test this game on your own</a></div>`)
}
function material() {
  const count = room.game === 'seminar' ? 0 : room.game === 'auction' ? 5 : 2
  const source = (i, required) =>
    `<label>Source ${i + 1}${required ? '' : ' (optional)'}<textarea name="source${i}" rows="2" maxlength="450" ${required ? 'required' : ''} placeholder="Include the author or title and a short extract."></textarea></label>`
  popup(`<div class="inset"><h2>Add a class topic</h2>
 <p>This topic stays in this room. Use text you have permission to share. Do not include personal information.</p>
 <form id="material">
 <label>Subject<input name="subject" required maxlength="50" placeholder="For example, Business"></label>
 <label>Discussion question<textarea name="title" rows="2" required maxlength="160" placeholder="Should companies offer a four-day week?"></textarea></label>
 ${count ? Array.from({ length: count }, (_, i) => source(i, true)).join('') : ''}
 ${count === 2 ? '<details><summary>Add three more sources for Source Wars</summary>' + [2, 3, 4].map((i) => source(i, false)).join('') + '</details>' : ''}
 <button class="primary wide">Use this topic</button></form></div>`)
}
function join(value = '') {
  popup(`<div class="inset"><h2>Join a room</h2><p>Ask your host for the four-letter code.</p><form id="join">
 <label>Room code<input class="code" aria-label="Room code" name="code" autofocus maxlength="4" minlength="4" required placeholder="ABCD" value="${esc(value)}" autocapitalize="characters" pattern="[A-Za-z]{4}" autocomplete="off"></label>${nameField()}
 <button class="primary wide">Join room ${icon('arrow-right')}</button></form></div>`)
}
function help() {
  if (!room && !location.search.includes('games')) return studio.help()
  const g = room && game(room.game)
  popup(`<div class="inset"><h2>${g ? g.name : 'How to play'}</h2>${
    g
      ? meta(g) + rules(g) + note(['Example', g.example])
      : '<ol><li>Get a group of 2 to 6 people. Each player needs a laptop and a separate screen.</li><li>One player picks a game, subject and topic, then creates a room.</li><li>Others choose “Join a room” and enter the four letters, or open the shared link.</li><li>The host starts the game. Read your private instructions and send your answers. Talk together in person, on a call or in chat.</li><li>Compare answers, discuss the results and try another round.</li></ol>'
  }
 <p>The timer is a guide. You can always take more time. Use a nickname and keep personal information out of the chat.</p>${btn('close', 'Got it', 'wide primary')}</div>`)
}
function write(data) {
  if (ws?.readyState !== 1) return notify('Connecting… Please try again in a moment.')
  ws.send(JSON.stringify({ seq: room?.seq, ...data }))
}
function connect() {
  ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/play')
  ws.onopen = () => {
    attempt = 0
    const saved = session()
    if (saved && (!code || saved.code === code || room)) write({ type: 'resume', ...saved })
    else if (seat !== null && !room) {
      const name = params.get('name')
      if (params.get('create'))
        write({ type: 'create', name, game: params.get('create'), topic: +params.get('topic') || 0 })
      else if (params.get('join')) write({ type: 'join', name, code: params.get('join') })
    }
    const n = $('#network')
    if (n) n.remove()
  }
  ws.onclose = () => {
    if (room && !$('#network'))
      document.body.insertAdjacentHTML(
        'afterbegin',
        '<div id="network" role="status">Reconnecting… Keep this page open.</div>',
      )
    setTimeout(connect, Math.min(5000, 600 * ++attempt))
  }
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data)
    if (m.left) {
      store.remove('session')
      store.remove('draft')
      studio.reset()
      room = null
      library = baseLibrary
      lastState = ''
      dialog.close()
      if (seat === null) history.replaceState(null, '', '/')
      home()
    }
    if (m.saved) studio.saved(m.saved)
    if (m.error) notify(m.error)
    if (!m.room) return
    const r = m.room
    store.set('session', JSON.stringify({ code: r.code, token: r.token }))
    store.set('nickname', r.players[r.me].name)
    if (seat !== null) report(r)
    if (!room) {
      if (seat === null) history.replaceState(null, '', '/?room=' + r.code)
      header()
    }
    if (r.lesson) {
      const first = !room
      room = r
      header()
      return studio.render(r, first)
    }
    library = baseLibrary.map((g) => ({ ...g, topics: [...g.topics, ...(r.custom[g.id] || [])] }))
    if ($('#material') && r.topic !== room?.topic) dialog.close()
    room = r
    joinedAt = Date.now() - r.elapsed
    render()
  }
}
const player = (
  p,
  i,
) => `<div class="person"><b class="avatar a${i}">${esc([...p.name][0].toUpperCase())}</b><div>${esc(p.name)}${i === room.me ? ' (you)' : ''}<small>${[p.host ? 'Host' : '', !p.online ? 'Offline' : room.stage === 'lobby' ? 'In room' : room.stage === 'end' ? p.total + ' total' : p.waiting ? 'Thinking…' : 'Ready'].filter(Boolean).join(' · ')}</small></div>
 ${room.stage === 'end' ? '<b class="pts">+' + p.score + '</b>' : room.host && i !== room.me && (room.stage === 'lobby' || !p.online) ? btn('remove', icon('x', 16), 'quiet mini', 'data-i="' + i + '" aria-label="Remove ' + esc(p.name) + '"') : p.online ? '<span class="online"></span>' : ''}</div>`
function sidebar() {
  return `<aside>${room.stage === 'lobby' ? '<div class="panel share"><div class="caption">Room code</div><div class="room-code">' + room.code + btn('copy', icon('copy', 21), 'quiet', 'aria-label="Copy room code"') + '</div>' + btn('link', icon('link', 17) + 'Copy invite link', 'outline wide') + '</div>' : ''}
 <div class="panel"><h3 id="count"></h3><div id="players"></div></div>
 <div class="panel chatpanel"><h3>${icon('messages-square')} Room chat</h3><div id="messages" aria-live="polite"></div>
 <form id="chat"><input name="message" aria-label="Chat message" maxlength="360" required placeholder="Message everyone" autocomplete="off"><button class="primary" aria-label="Send message">${icon('send')}</button></form></div>
 ${room.stage !== 'lobby' ? `<details class="support"><summary>Useful language</summary><p>“${esc(game(room.game).starter)}”</p><p>“Could you explain how you reached that answer?”</p></details>` : ''}
 ${room.host && room.stage !== 'lobby' && room.stage !== 'end' ? btn('reset', 'Stop match', 'quiet wide') : ''}</aside>`
}
function topicsForRound(g, index, topic) {
  if (!room.host || index === 0) return esc(g.topics[topic].title)
  return (
    '<select data-round="' +
    index +
    '" aria-label="Round ' +
    (index + 1) +
    ' topic">' +
    g.topics
      .map((o, k) =>
        k === room.topic
          ? ''
          : '<option value="' +
            k +
            '" ' +
            (k === topic ? 'selected' : '') +
            '>' +
            esc(o.subject + ' · ' + o.title) +
            '</option>',
      )
      .join('') +
    '</select>'
  )
}
function lobby(g) {
  return `<div class="brief">${banner(g)}<section class="inset"><h2>${g.name}</h2>${meta(g)}${rules(g)}<details class="example"><summary>Show an example</summary><p>${esc(g.example)}</p></details></section></div><section class="inset plan"><h3>Match setup</h3>
 ${
   room.host
     ? `<div class="settings"><div class="pair"><label>Game<select id="games">${library.map((x) => '<option value="' + x.id + '" ' + (x === g ? 'selected' : '') + '>' + x.name + '</option>').join('')}</select></label><label>Match length<select id="length">${[1, 3, 5].map((n) => '<option value="' + n + '" ' + (n === room.length ? 'selected' : '') + '>' + n + (n === 1 ? ' round' : ' rounds') + ' · ~' + n * g.time + ' min</option>').join('')}</select></label></div>
 ${topics(g, room.topic)}${room.custom[g.id] ? btn('material', icon('plus', 17) + 'Add a class topic', 'outline add') : ''}<label class="tick"><input type="checkbox" id="timer" ${room.timer ? 'checked' : ''}> Show a timer (extra time is always allowed)</label></div>
 <div id="start"></div>`
     : '<div class="note"><b>' +
       esc(g.topics[room.topic].subject) +
       '</b>' +
       esc(g.topics[room.topic].title) +
       '</div><p>Wait for the host to start the round.</p>'
 }<div class="round-list"><h3>Round topics</h3>${room.schedule.map((i, k) => '<div><b>' + (k + 1) + '</b> ' + topicsForRound(g, k, i) + '</div>').join('')}</div></section>`
}
function field(f) {
  const label = esc(f.label),
    key = f.key
  if (f.type === 'text')
    return `<label>${label}<textarea rows="${f.limit > 320 ? 5 : f.limit <= 180 ? 2 : 3}" maxlength="${f.limit}" name="${key}" placeholder="Write here…" required>${esc(f.initial)}</textarea><small class="counter">${f.initial?.length || 0} / ${f.limit}</small></label>`
  if (f.type === 'number')
    return `<label>${label}<input name="${key}" required type="number" inputmode="${f.min < 0 ? 'text' : 'numeric'}" min="${f.min}" max="${f.max}" step="1" placeholder="${f.min} to ${f.max}"></label>`
  if (f.type === 'select')
    return `<label>${label}<select name="${key}" required><option value="">Choose one</option>${f.options.map((v, i) => '<option value="' + i + '">' + esc(v) + '</option>').join('')}</select></label>`
  return `<fieldset><legend>${label}</legend>${f.options.map((opt, k) => `<label class="choice"><input type="${f.type === 'checks' ? 'checkbox' : 'radio'}" name="${key}" value="${k}" ${f.type === 'checks' ? '' : 'required'}>${esc(opt)}</label>`).join('')}</fieldset>`
}
function waiting(s) {
  if (room.submitted) {
    const answers = s.fields
      .map((f) => [f.label, room.sent?.[f.key]])
      .filter(([, a]) => a != null && a !== '')
    return (
      '<div class="saved" role="status">' +
      icon('check') +
      ' Sent. Waiting for the others…</div>' +
      answers.map(([k, v]) => note([k, Array.isArray(v) ? v.join('\n') || 'None' : v])).join('')
    )
  }
  return (
    '<div class="saved">' +
    icon('messages-square') +
    ' While you wait, check the evidence and follow room chat.</div>'
  )
}
const note = ([title, body]) =>
  '<div class="note"><b>' + esc(title) + '</b><div>' + esc(body) + '</div></div>'
function results(g) {
  const { players, me, screen: s, summary, host } = room
  const final = room.round === room.length,
    high = Math.max(...players.map((p) => p.total)),
    best = players.filter((p) => p.total === high)
  const headline =
    high === 0
      ? 'Game complete'
      : best.length === players.length
        ? 'Everyone tied'
        : best.map((p) => esc(p.name)).join(' & ') + (best.length > 1 ? ' share first place' : ' wins!')
  const scoreRows = players
    .map((p, i) => ({ ...p, i }))
    .sort((a, b) => b.total - a.total)
    .map(
      (p) =>
        `<tr class="${p.total === high && high ? 'leader' : ''}"><th>${p.total === high && high ? icon('trophy', 16) : ''} ${esc(p.name)}${p.i === me ? ' (you)' : ''}</th>${summary.map((h) => '<td>' + h.scores[p.i] + '</td>').join('')}<td><b>${p.total}</b></td></tr>`,
    )
    .join('')
  const actions = host
    ? btn(
        final ? 'rematch' : 'next',
        (final ? 'Play again' : 'Start round ' + (room.round + 1)) + icon('arrow-right'),
        'primary next',
      ) + btn('lobby', 'Back to lobby', 'outline')
    : '<p>Wait for your host to continue.</p>'
  return `<div class="stripe" style="--paint:${g.color}"><div><div class="caption">${final ? 'Final results' : 'Round ' + room.round + ' complete'}</div><h2>${final ? headline : esc(summary.at(-1).fact)}</h2></div>${art(g.id)}</div>
 <div class="inset results"><div class="endbuttons">${actions}</div>${!final ? '<div class="upcoming">Next topic · ' + esc(g.topics[room.schedule[room.round]].title) + '</div>' : ''}
 <div class="recap"><section><h3>${icon('trophy')} Match scores</h3>
 <table><thead><tr><th>Player</th>${summary.map((_, k) => '<th>R' + (k + 1) + '</th>').join('')}<th>Total</th></tr></thead><tbody>${scoreRows}</tbody></table></section>
 <section class="points"><h3>Your round · +${players[me].score}</h3>${s.notes.map((n) => '<div>' + esc(n) + '</div>').join('')}</section></div>
 <div class="discuss">${icon('messages-square')} ${esc(s.help)}</div><p class="debrief">In pairs, explain a classmate’s idea. Ask them what you got right and what you missed.</p>
 ${final ? '<h3>Match highlights</h3>' + summary.map((h, i) => '<div class="highlight"><b>' + (i + 1) + '. ' + esc(h.topic) + '</b><span>' + esc(h.fact) + '</span></div>').join('') : ''}
 <h3>Round review</h3><div class="reviews">${s.cards.map(note).join('')}</div></div>`
}
function play(g) {
  const { screen: s, me, submitted, players } = room
  if (room.stage === 'end') return results(g)
  const t = g.topics[room.topic]
  const focus = players[me].waiting && !submitted
  return `<div class="stripe" style="--paint:${g.color}"><div><div class="caption">${esc(t.subject)}</div><h2>${esc(t.title)}</h2></div>${art(g.id)}</div>
 <div class="desk" data-game="${room.game}" style="--paint:${g.color}">
 <section class="reference" tabindex="0" aria-label="Reference material"><button class="more" hidden data-action="scroll" type="button">More below ↓</button>${board(room)}${s.cards.map(note).join('')}
 ${!t.custom && ['smuggle', 'overclaim', 'auction', 'sabotage'].includes(g.id) ? '<small>Practice sources and figures are fictional.</small>' : ''}</section>
 <section class="action"><div class="row"><h2>${esc(s.title)}</h2>${room.timer ? `<div class="timer">${icon('clock-3', 15)}<span id="clock"></span></div>` : ''}</div><p>${esc(s.help)}</p>
 ${focus ? `<form id="answer">${s.fields.map(field).join('')}${['commons', 'auction'].includes(room.game) ? '<output id="forecast"></output>' : ''}<button class="primary wide">${esc(s.button)} ${icon('arrow-right')}</button></form>` : waiting(s)}</section></div>`
}
function steps(g) {
  const s = room.screen
  if (!s || room.stage === 'end') return ''
  return (
    '<div class="steps">' +
    s.steps
      .map(
        (name, i) =>
          '<span class="' +
          (s.step === i ? 'current' : s.step > i ? 'done' : '') +
          '">' +
          (s.step > i ? icon('check', 14) : i + 1) +
          ' ' +
          name +
          '</span>',
      )
      .join('') +
    '</div>'
  )
}
function saveDraft() {
  if (!$('#answer')) return
  store.set(
    'draft',
    JSON.stringify([room.token, room.seq, Array.from(new FormData($('#answer')))]),
  )
}
function restoreDraft() {
  const data = JSON.parse(store.get('draft') || 'null')
  if (!data) return
  if (data[0] !== room.token || data[1] !== room.seq || room.submitted) {
    store.remove('draft')
    return
  }
  if (!$('#answer')) return
  for (const [name, value] of data[2])
    for (const el of document.querySelectorAll('#answer [name="' + name + '"]')) {
      if (el.matches('[type=checkbox],[type=radio]'))
        el.checked = data[2].some(([k, v]) => k === name && el.value === v)
      else el.value = value
      if (el.matches('textarea')) el.nextElementSibling.textContent = value.length + ' / ' + el.maxLength
    }
  updateBoard(room)
}
function render() {
  const g = game(room.game),
    l = room.stage === 'lobby'
  const key = [
    room.code,
    room.seq,
    room.host,
    room.me,
    room.submitted,
    room.game,
    room.topic,
    room.timer,
    room.length,
    room.schedule.join(','),
  ].join('/')
  if (key !== lastState) {
    const newStep = key.split('/')[1] !== lastState.split('/')[1]
    const message = $('#chat input')?.value
    if (newStep) {
      dialog.close()
      window.scrollTo(0, 0)
    }
    lastState = key
    header()
    document.body.className = l ? 'inroom' : 'inroom playing'
    main.innerHTML = `<div class="roomtitle"><h1>${l ? 'Game room' : g.name}</h1><span class="pill">${l ? 'Lobby' : 'Round ' + room.round + ' / ' + room.length}</span>${steps(g)}</div>
  <div class="layout"><article class="panel game ${l ? 'lobby' : room.stage === 'end' ? 'complete' : 'live'}">${l ? lobby(g) : play(g)}</article>${sidebar()}</div>`
    restoreDraft()
    const ref = $('.reference')
    if (ref) {
      const tell = () => {
        if (ref.isConnected)
          ref.querySelector('.more').hidden = ref.scrollHeight - ref.clientHeight - ref.scrollTop < 15
      }
      ref.onscroll = tell
      window.onresize = tell
      document.fonts.ready.then(tell)
    }
    if (message) $('#chat input').value = message
    if (newStep) {
      main.tabIndex = -1
      main.focus({ preventScroll: true })
    }
    clock()
  }
  $('#count').textContent = 'Players (' + room.players.length + '/6)'
  $('#players').innerHTML = room.players.map(player).join('')
  if ($('#start')) {
    const more = g.min - room.players.length,
      offline = room.players.some((p) => !p.online)
    $('#start').innerHTML =
      (more > 0
        ? '<p>Invite ' +
          more +
          ' more player' +
          (more === 1 ? '' : 's') +
          ' to start. Share code <b>' +
          room.code +
          '</b>.</p>'
        : offline
          ? '<p>Wait for offline players or remove them.</p>'
          : '') +
      btn('start', icon('play') + 'Start game', 'primary wide', more > 0 || offline ? 'disabled' : '')
  }
  const chat = $('#messages')
  const html =
    room.chat.map(([n, m]) => '<div><b>' + esc(n) + '</b> ' + esc(m) + '</div>').join('') ||
    '<small>Everyone in the room can read this chat.</small>'
  if (chat.innerHTML !== html) {
    chat.innerHTML = html
    chat.scrollTop = chat.scrollHeight
  }
}
function clock() {
  const el = $('#clock')
  if (!el) return
  const left = Math.ceil(room.screen.minutes * 60 - (Date.now() - joinedAt) / 1000)
  el.textContent =
    left <= 0 ? 'Extra time' : Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0')
  el.title = 'This timer is a guide. Take more time if you need it.'
}
setInterval(clock, 500)
function confirmAction(title, body, action, label) {
  popup(
    `<div class="inset"><h2>${esc(title)}</h2><p>${body}</p>${btn(action, label, 'primary wide')}${btn('close', 'Cancel', 'quiet wide')}</div>`,
  )
}
function leave() {
  confirmAction(
    'Leave this room?',
    room.lesson
      ? 'Download your work first. Your shared notes stay with the group. If you are the last person to leave, the room will close.'
      : room.stage === 'lobby'
        ? 'You can join again with the room code.'
        : 'Everyone will return to the lobby and the match scores will be cleared.',
    'exit',
    'Leave room',
  )
}
let removing
document.onclick = async (e) => {
  const b = e.target.closest('button[data-action]')
  if (!b) return
  const a = b.dataset.action
  switch (a) {
    case 'scroll':
      $('.reference').scrollBy({ top: $('.reference').clientHeight * 0.7, behavior: 'smooth' })
      return
    case 'help':
      return help()
    case 'material':
      return material()
    case 'join':
      return join()
    case 'open':
      return setup(game(b.dataset.id))
    case 'close':
      return dialog.close()
    case 'filter':
      category = b.dataset.cat

      return cards()
    case 'all':
      category = 'All games'
      size = 0
      return home()
    case 'leave':
      return leave()
    case 'exit':
      return write({ type: 'leave' })
    case 'reset':
      return confirmAction(
        'Stop this match?',
        'Everyone will return to the lobby. Match scores will be cleared.',
        'lobby',
        'Stop match',
      )
    case 'next':
    case 'rematch':
    case 'start':
    case 'lobby':
      if (a === 'lobby' && room.stage === 'end' && room.round < room.length)
        return confirmAction(
          'Finish this match early?',
          'Returning to the lobby clears all match scores.',
          'finish',
          'Back to lobby',
        )
      dialog.close()
      return write({ type: a })
    case 'finish':
      dialog.close()
      return write({ type: 'lobby' })
    case 'talk':
      return $('#chat input').focus()
    case 'remove':
      removing = { index: +b.dataset.i, name: room.players[+b.dataset.i].name }
      return confirmAction(
        'Remove ' + removing.name + '?',
        'Everyone will return to the lobby.',
        'kick',
        'Remove player',
      )
    case 'kick':
      dialog.close()
      return write({ type: 'remove', ...removing })
    case 'copy':
    case 'link': {
      const value = a === 'copy' ? room.code : location.origin + '/?room=' + room.code
      try {
        await navigator.clipboard.writeText(value)
        notify(a === 'copy' ? 'Code copied' : 'Invite link copied')
      } catch {
        popup(
          '<div class="inset"><label>Copy this ' +
            a +
            '<input readonly value="' +
            esc(value) +
            '"></label></div>',
        )
        $('dialog input').select()
      }
    }
  }
}
document.oninput = (e) => {
  if (e.target.closest('#answer')) {
    saveDraft()
    updateBoard(room)
  }
  if (e.target.matches('#answer textarea'))
    e.target.nextElementSibling.textContent = e.target.value.length + ' / ' + e.target.maxLength
}
document.onchange = (e) => {
  if (e.target.dataset.round)
    return write({ type: 'chooseTopic', index: +e.target.dataset.round, value: +e.target.value })
  const id = e.target.id
  if (!['subject', 'topic', 'timer', 'games', 'length'].includes(id)) return
  const g = room ? game($('#games').value) : selected
  if (id === 'subject')
    $('#topic').innerHTML = topicList(g, $('#subject').selectedOptions[0].textContent, -1)
  if (room)
    write({
      type: 'settings',
      game: g.id,
      topic:
        id === 'games'
          ? Math.max(
              0,
              g.topics.findIndex((o) => o.title === game(room.game).topics[room.topic].title),
            )
          : +$('#topic').value,
      length: +$('#length').value,
      timer: $('#timer').checked,
    })
}
document.onsubmit = (e) => {
  e.preventDefault()
  const form = e.target,
    data = new FormData(form),
    v = Object.fromEntries(data)
  switch (form.id) {
    case 'material':
      write({ type: 'material', ...v })
      break
    case 'chat':
      write({ type: 'chat', message: v.message })
      form.reset()
      break
    case 'join':
      write({ type: 'join', name: v.name, code: v.code.toUpperCase() })
      break
    case 'create':
      write({ type: 'create', name: v.name, game: selected.id, topic: +v.topic })
      break
    case 'answer': {
      const answers = {}
      for (const f of room.screen.fields) {
        const x = v[f.key]
        answers[f.key] =
          f.type === 'checks'
            ? data.getAll(f.key).map((k) => f.options[k])
            : f.options
              ? f.options[x]
              : f.type === 'number'
                ? Number(x)
                : x
      }
      write({ type: 'answer', answers })
    }
  }
}
// Test mode: tell the bench what this seat sees and take its commands.
function report(r) {
  const p = r.players[r.me]
  parent.postMessage(
    {
      seat: +seat,
      code: r.code,
      name: p.name,
      host: r.host,
      stage: r.stage,
      round: r.round,
      length: r.length,
      game: r.game,
      players: r.players.length,
      online: r.players.every((q) => q.online),
      submitted: r.submitted,
      waiting: !!p.waiting && !r.submitted,
      title: r.screen?.title || '',
      steps: r.screen?.steps || [],
      step: r.screen?.step ?? -1,
    },
    location.origin,
  )
}
const pick = (items) => items[Math.floor(Math.random() * items.length)]
function practiceAnswers() {
  const name = room.players[room.me].name
  const answers = {}
  for (const f of room.screen.fields) {
    if (f.type === 'checks') answers[f.key] = f.options.filter(() => Math.random() < 0.4).slice(0, 3)
    else if (f.type === 'number') answers[f.key] = f.min + Math.floor(Math.random() * (f.max - f.min + 1))
    else if (f.options) answers[f.key] = pick(f.options)
    else answers[f.key] = (f.initial || 'Test answer from ' + name + ': ' + f.label).slice(0, f.limit)
  }
  return answers
}
if (seat !== null)
  addEventListener('message', (e) => {
    if (e.origin !== location.origin || e.source !== parent) return
    const cmd = e.data?.cmd
    if (cmd === 'leave') write({ type: 'leave' })
    if (!room || room.lesson) return
    if (cmd === 'fill' && room.screen && room.players[room.me].waiting && !room.submitted)
      write({ type: 'answer', answers: practiceAnswers() })
    if (cmd === 'advance' && room.host) {
      const a = room.stage === 'lobby' ? 'start' : room.stage === 'end' ? (room.round === room.length ? 'rematch' : 'next') : null
      if (a) write({ type: a })
    }
  })
async function boot() {
  baseLibrary = library = await fetch('/library').then((r) => r.json())
  home()
  connect()
  if (seat !== null) return
  if (!code && !session() && !narrow.matches) studio.deepLink()
  if (code && session()?.code !== code) {
    if (!narrow.matches) join(code)
    else
      narrow.addEventListener(
        'change',
        () => {
          if (!room) join(code)
        },
        { once: true },
      )
  }
}
const mobile =
  /Android|iPhone|iPad|iPod|Mobile|Windows Phone/i.test(navigator.userAgent) ||
  navigator.userAgentData?.mobile ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const narrow = matchMedia('(max-width: 979px)')
function guard() {
  const locked = mobile || narrow.matches
  if (locked && dialog.open) dialog.close()
  for (const el of [main, $('header')]) el.inert = locked
  $('#laptop').hidden = !locked
  $('#laptop h2').textContent = mobile ? 'Please use a laptop' : 'Make your window wider'
  $('#laptop p').textContent = mobile
    ? 'Open MultiLearning on a laptop to join a lesson or game. Each person needs their own screen.'
    : 'Expand your browser window to at least 980 pixels to see your material and your group’s contributions together.'
}
narrow.addEventListener('change', guard)
guard()
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && e.target.closest('#answer')) {
    e.preventDefault()
    $('#answer').requestSubmit()
  }
})
if (!mobile)
  boot().catch(() => (main.innerHTML = '<p>Could not load the games. <a href="/">Try again</a></p>'))
