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
const categories = {
  'All games': 'grid-2x2',
  Writing: 'pen-line',
  Speaking: 'messages-square',
  Vocabulary: 'book-open',
  'Critical thinking': 'brain',
  'Problem solving': 'shapes',
}
const rays =
  '<svg width="44" height="46" class="rays" viewBox="0 0 46 46" aria-hidden="true"><path d="M6 19L7 4M17 24L31 8M24 35L41 30" stroke="#272439" stroke-width="7" stroke-linecap="round"/><path d="M6 18L7 4M17 24L31 8M24 35L41 30" stroke="#ffca47" stroke-width="4" stroke-linecap="round"/></svg>'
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
const code = new URLSearchParams(location.search).get('room')?.toUpperCase().slice(0, 4)
const session = () => JSON.parse(sessionStorage.getItem('session') || 'null')
const nameField = () =>
  `<label>Your name<input name="name" autocomplete="nickname" placeholder="First name or nickname" value="${esc(sessionStorage.getItem('nickname'))}" required maxlength="20" pattern=".*\\S.*"></label>`
$('.brand').innerHTML = logo + 'MultiLearning'
$('.brand').onclick = (e) => {
  e.preventDefault()
  if (room) leave()
  else {
    category = 'All games'
    size = 0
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
  $('nav').innerHTML =
    btn(
      'help',
      icon('circle-help', 20) + '<span>How to play</span>',
      'quiet',
      'aria-label="How to play"',
    ) +
    (room
      ? btn('leave', icon('log-out') + 'Leave', 'outline')
      : btn('join', icon('door-open', 21) + 'Join a room', 'primary'))
}
const meta = (g) =>
  `<div class="meta"><span>${icon('users', 17)}${g.min}–6 players</span><span>${icon('clock-3', 16)}${g.time} min</span></div>`
const banner = (g) => `<div class="banner" style="--paint:${g.color}">${art(g.id)}</div>`
function cards() {
  const games = library.filter(
    (g) => (category === 'All games' || g.category === category) && (!size || g.min <= size),
  )
  $('.grid').innerHTML =
    games
      .map(
        (g) => `<button class="card" data-action="open" data-id="${g.id}">${banner(g)}
 <div class="summary"><div class="title">${g.name}<span>${icon('arrow-right', 21)}</span></div><p>${g.description}</p>${meta(g)}</div></button>`,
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
  header()
  main.innerHTML = `<section class="intro"><h1>Choose a game${rays}</h1><p>Practise academic skills together. Pick a game to host or join a friend’s room.</p></section>
 <div class="tools"><label class="size smallcats">${icon('grid-2x2', 18)}<select id="cat" aria-label="Skill">${Object.keys(
   categories,
 )
   .map((c) => '<option ' + (category === c ? 'selected' : '') + '>' + c + '</option>')
   .join('')}</select>${icon('chevron-down', 16)}</label><div class="filters">${Object.entries(
   categories,
 )
   .map(([cat, ic]) => btn('filter', icon(ic, 17) + cat, 'filter', 'data-cat="' + cat + '"'))
   .join('')}</div>
 <label class="size">${icon('users', 18)}<select id="size" aria-label="Filter by group size"><option value="0">Any group size</option>${[2, 3, 4, 5, 6].map((n) => '<option value="' + n + '" ' + (size === n ? 'selected' : '') + '>' + n + ' players</option>').join('')}</select>${icon('chevron-down', 16)}</label></div>
 <section class="grid" aria-label="Games" aria-live="polite"></section>`
  $('#cat').onchange = (e) => {
    category = e.target.value
    cards()
  }
  $('#size').onchange = (e) => {
    size = +e.target.value
    cards()
  }
  cards()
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
  popup(`${banner(g)}<div class="inset"><h2>${g.name}</h2>${meta(g)}${rules(g)}
 <form id="create">${nameField()}${topics(g)}<button class="primary wide">Create room ${icon('arrow-right')}</button></form></div>`)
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
  const g = room && game(room.game)
  popup(`<div class="inset"><h2>${g ? g.name : 'How to play'}</h2>${
    g
      ? meta(g) + rules(g)
      : '<ol><li>Get a group of 2 to 6 people. Each person needs a phone, tablet or computer.</li><li>One player picks a game, subject and topic, then creates a room.</li><li>Others choose “Join a room” and enter the four letters, or open the shared link.</li><li>The host starts the game. Read your private instructions and send your answers. Talk together in person, on a call or in chat.</li><li>Compare answers, discuss the results and try another round.</li></ol>'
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
      sessionStorage.removeItem('session')
      room = null
      library = baseLibrary
      lastState = ''
      dialog.close()
      history.replaceState(null, '', '/')
      home()
    }
    if (m.error) notify(m.error)
    if (!m.room) return
    const r = m.room
    sessionStorage.setItem('session', JSON.stringify({ code: r.code, token: r.token }))
    sessionStorage.setItem('nickname', r.players[r.me].name)
    if (!room) {
      history.replaceState(null, '', '/?room=' + r.code)
      header()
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
) => `<div class="person"><b class="avatar a${i}">${esc([...p.name][0].toUpperCase())}</b><div>${esc(p.name)}${i === room.me ? ' (you)' : ''}<small>${[p.host ? 'Host' : '', !p.online ? 'Offline' : room.stage === 'lobby' ? p.total + ' pts' : room.stage === 'end' ? p.total + ' total' : p.waiting ? 'Thinking…' : 'Ready'].filter(Boolean).join(' · ')}</small></div>
 ${room.stage === 'end' && room.game !== 'bias' ? '<b class="pts">+' + p.score + '</b>' : room.host && i !== room.me && (room.stage === 'lobby' || !p.online) ? btn('remove', icon('x', 16), 'quiet mini', 'data-i="' + i + '" aria-label="Remove ' + esc(p.name) + '"') : p.online ? '<span class="online"></span>' : ''}</div>`
function sidebar() {
  return `<aside><div class="panel share"><div class="caption">Room code</div><div class="room-code">${room.code}${btn('copy', icon('copy', 21), 'quiet', 'aria-label="Copy room code"')}</div>${btn('link', icon('link', 17) + 'Copy invite link', 'outline wide')}</div>
 <div class="panel"><h3 id="count"></h3><div id="players"></div></div>
 <div class="panel"><h3>${icon('messages-square')} Room chat</h3><div id="messages" aria-live="polite"></div>
 <form id="chat"><input name="message" aria-label="Chat message" maxlength="360" required placeholder="Message everyone" autocomplete="off"><button class="primary" aria-label="Send message">${icon('send')}</button></form></div>
 ${room.host && room.stage !== 'lobby' && room.stage !== 'end' ? btn('reset', icon('refresh-cw', 16) + 'End round early', 'quiet wide') : ''}</aside>`
}
function lobby(g) {
  return `${banner(g)}<section class="inset"><h2>${g.name}</h2>${meta(g)}${rules(g)}
 ${
   room.host
     ? `<div class="settings"><label>Game<select id="games">${library.map((x) => '<option value="' + x.id + '" ' + (x === g ? 'selected' : '') + '>' + x.name + '</option>').join('')}</select></label>
 ${topics(g, room.topic)}${room.custom[g.id] ? btn('material', icon('plus', 17) + 'Add a class topic', 'outline add') : ''}<label class="tick"><input type="checkbox" id="timer" ${room.timer ? 'checked' : ''}> Show a timer (extra time is always allowed)</label></div>
 <div id="start"></div>`
     : '<div class="note"><b>' +
       esc(g.topics[room.topic].subject) +
       '</b>' +
       esc(g.topics[room.topic].title) +
       '</div><p>Wait for the host to start the round.</p>'
 }</section>`
}
function field(f) {
  const label = esc(f.label),
    key = f.key
  if (f.type === 'text')
    return `<label>${label}<textarea rows="${f.limit > 320 ? 5 : 3}" maxlength="${f.limit}" name="${key}" placeholder="Write here…" required>${esc(f.initial)}</textarea><small class="counter">${f.initial?.length || 0} / ${f.limit}</small></label>`
  if (f.type === 'number')
    return `<label>${label}<input name="${key}" required type="number" inputmode="${f.min < 0 ? 'text' : 'numeric'}" min="${f.min}" max="${f.max}" step="1" placeholder="${f.min} to ${f.max}"></label>`
  if (f.type === 'select')
    return `<label>${label}<select name="${key}" required><option value="">Choose a task</option>${f.options.map((v, i) => '<option value="' + i + '">' + esc(v) + '</option>').join('')}</select></label>`
  return `<fieldset><legend>${label}</legend>${f.options.map((opt, k) => `<label class="choice"><input type="${f.type === 'checks' ? 'checkbox' : 'radio'}" name="${key}" value="${k}" ${f.type === 'checks' ? '' : 'required'}>${esc(opt)}</label>`).join('')}</fieldset>`
}
function play(g) {
  const { screen: s, players, me, submitted, host } = room,
    end = room.stage === 'end'
  const prompt = room.game === 'lexicon' ? 'Word' : room.game === 'diagnosis' ? 'Case' : 'Topic'
  const t = g.topics[room.topic]
  return `<div class="stripe" style="--paint:${g.color}"><div><div class="caption">${prompt} · ${esc(t.subject)}</div><h2>${esc(t.title)}</h2></div>${art(g.id)}</div>
 <div class="inset"><div class="row"><h2>${esc(s.title)}</h2>${!end && room.timer ? '<span id="clock"></span>' : ''}</div>
 <p>${esc(s.help)}</p>
 ${s.stock !== undefined ? '<div class="lake"><div style="width:' + s.stock + '%"></div></div>' : ''}
 ${s.progress ? '<div class="tracks">' + Array.from({ length: s.progress[1] }, (_, k) => '<span class="' + (k < s.progress[0] ? 'filled' : '') + '"></span>').join('') + '</div>' : ''}
 ${
   end && g.id !== 'bias'
     ? '<div class="scores">' +
       players
         .map((p, i) => ({ ...p, i }))
         .sort((a, b) => b.score - a.score)
         .map(
           (p, k) =>
             '<div>' +
             (p.score === Math.max(...players.map((q) => q.score)) && p.score > 0
               ? icon('trophy')
               : '') +
             esc(p.name) +
             ' <b>+' +
             p.score +
             '</b></div>',
         )
         .join('') +
       '</div>'
     : ''
 }
 ${s.cards.map(([title, body]) => '<div class="note"><b>' + esc(title) + '</b><div>' + esc(body) + '</div></div>').join('')}
 ${!end && !t.custom && ['smuggle', 'overclaim', 'auction', 'sabotage'].includes(g.id) ? '<small>Practice sources and figures are fictional.</small>' : ''}
 ${end ? (host ? btn('lobby', 'Next round or change game ' + icon('arrow-right'), 'primary wide next') : '<p>Wait for your host to choose the next round.</p>') : submitted ? '<div class="saved" role="status">' + icon('check') + ' Sent. Waiting for the others…</div>' : players[me].waiting ? `<form id="answer">${s.fields.map(field).join('')}<button class="primary wide">${esc(s.button)} ${icon('arrow-right')}</button></form>` : ''}
 ${s.chat && !end ? btn('talk', icon('messages-square', 17) + 'Go to room chat', 'quiet wide mobile') : ''}</div>`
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
    main.innerHTML = `<div class="roomtitle"><h1>${l ? 'Game room' : g.name}</h1><span class="pill">${l ? 'Lobby' : 'Round ' + room.round}</span></div>
  <div class="layout"><article class="panel game">${l ? lobby(g) : play(g)}</article>${sidebar()}</div>`
    if (message) $('#chat input').value = message
    if (newStep) {
      main.tabIndex = -1
      main.focus({ preventScroll: true })
    }
    clock()
  }
  $('#count').textContent = 'Players · ' + room.players.length + '/6'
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
    room.stage === 'lobby'
      ? 'You can join again with the room code.'
      : 'Everyone will return to the lobby. The current round will close.',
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
      $('#cat').value = category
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
        'End this round?',
        'The group will return to the lobby without scoring this round.',
        'lobby',
        'End round',
      )
    case 'start':
    case 'lobby':
      dialog.close()
      return write({ type: a })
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
  if (e.target.matches('#answer textarea'))
    e.target.nextElementSibling.textContent = e.target.value.length + ' / ' + e.target.maxLength
}
document.onchange = (e) => {
  const id = e.target.id
  if (!['subject', 'topic', 'timer', 'games'].includes(id)) return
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
async function boot() {
  baseLibrary = library = await fetch('/library').then((r) => r.json())
  home()
  connect()
  if (code && session()?.code !== code) join(code)
}
boot().catch(() => (main.innerHTML = '<p>Could not load the games. <a href="/">Try again</a></p>'))
