import { catalogue } from './directory.js'
let running, practice
// Test mode: one real client per seat, side by side, so one person can play a whole room.
const $ = (s) => document.querySelector(s)
const names = ['Host', 'Ana', 'Ben', 'Chen', 'Dina', 'Eli']
const FRAME_W = 1280,
  FRAME_H = 820
let library = [],
  seats = [],
  states = [],
  focus = null

const esc = (v) =>
  String(v ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
const selected = () => library.find((g) => g.id === $('#game').value)
const send = (i, cmd) => seats[i]?.frame.contentWindow?.postMessage({ cmd }, location.origin)

function fillSetup() {
  $('#game').innerHTML = library.map((g) => `<option value="${g.id}">${esc(g.name)}</option>`).join('')
  const wanted =
    new URLSearchParams(location.search).get('game') ||
    new URLSearchParams(location.search).get('lesson')
  if (library.some((g) => g.id === wanted)) $('#game').value = wanted
  choices()
}
function choices() {
  const g = selected()
  $('#topic').innerHTML = g.topics
    .map((t, k) => `<option value="${k}">${esc(t.subject + ' · ' + t.title)}</option>`)
    .join('')
  const current = g.id === 'circles' ? 5 : +$('#players').value || 4
  $('#players').innerHTML = (
    g.kind === 'economics' ? Array.from({ length: 18 }, (_, i) => i + 3) : [2, 3, 4, 5, 6]
  )
    .filter((n) => n >= g.min && n <= (g.max || 6))
    .map(
      (n) =>
        `<option ${n === Math.min(g.max || 6, Math.max(current, g.min)) ? 'selected' : ''}>${n}</option>`,
    )
    .join('')
}

function clearStorage() {
  for (const k of Object.keys(sessionStorage)) if (/^seat\d:/.test(k)) sessionStorage.removeItem(k)
}
function close() {
  seats.forEach((_, i) => send(i, 'leave'))
}
function frameUrl(i, extra) {
  const q = { seat: i, name: names[i], practice, ...extra }
  let base = '/'
  if (running.kind === 'lesson' && i === 0) q.lesson = running.id
  if (running.kind === 'writing') base = '/' + running.id + '/'
  if (running.kind === 'workspace') {
    base = i ? '/analytica/join' : '/analytica/tutor'
    if (i) q.code = q.join
  }
  return base + '?' + new URLSearchParams(q)
}
function addSeat(i, src) {
  const tile = document.createElement('section')
  tile.className = 'seat'
  tile.innerHTML = `<div class="seat-head"><div><b>${names[i]}</b><span class="role">${i === 0 ? 'Host · tutor view' : 'Student'}</span></div>
 <span class="status">Connecting…</span>
 <button type="button" class="fill" disabled>Fill in</button>
 <button type="button" class="open">${focus === i ? 'All screens' : 'Focus'}</button></div>
 <div class="screen"><iframe title="Screen for ${names[i]}" src="${src}"></iframe></div>`
  tile.querySelector('.fill').onclick = () => send(i, 'fill')
  tile.querySelector('.open').onclick = () => view(focus === i ? null : i)
  $('#seats').append(tile)
  seats[i] = { tile, frame: tile.querySelector('iframe') }
  watch.observe(tile.querySelector('.screen'))
}
function start(e) {
  e?.preventDefault()
  $('#try-list').hidden = true
  close()
  if (selected().kind === 'economics')
    return location.assign(
      '/economics/?test=' +
        selected().id +
        '&count=' +
        Math.max(3, +$('#players').value) +
        '&k=' +
        $('#topic').value,
    )
  const g = selected(),
    topic = $('#topic').value,
    count = +$('#players').value
  setTimeout(
    () => {
      running = g
      practice = crypto.randomUUID()
      $('#setup button').textContent = 'Restart test room'
      clearStorage()
      $('#seats').innerHTML = ''
      seats = []
      states = Array(count).fill(null)
      focus = null
      addSeat(0, frameUrl(0, { create: g.id, topic }))
      history.replaceState(null, '', '/test?game=' + g.id)
      render()
    },
    seats.length ? 300 : 0,
  )
}

// Scale each 1280-pixel screen down to its tile. A focused screen uses the full width instead.
const watch = new ResizeObserver((entries) => {
  for (const { target, contentRect } of entries) {
    const frame = target.querySelector('iframe')
    const width = Math.max(FRAME_W, contentRect.width)
    const height = focus === null ? FRAME_H : Math.max(FRAME_H, innerHeight - 250)
    const scale = Math.min(1, contentRect.width / FRAME_W)
    frame.style.width = width + 'px'
    frame.style.height = height + 'px'
    frame.style.transform = `scale(${scale})`
    target.style.height = height * scale + 'px'
  }
})

function view(i) {
  focus = i
  render()
}
function status(s) {
  if (!s) return ['Connecting…', '']
  if (s.stage === 'lobby') return ['In the lobby', '']
  if (s.stage === 'lesson' && s.step === s.steps.length - 1 && !s.waiting) return ['Review', 'done']
  if (s.stage === 'end') return ['Reading the results', '']
  if (s.waiting) return ['Ready to try', 'todo']
  if (s.submitted) return ['Sent · waiting', 'done']
  return ['Watching this step', '']
}
function render() {
  const host = states[0]
  const count = states.length
  // Views
  $('#views').innerHTML = count
    ? `<button type="button" data-view="" aria-pressed="${focus === null}">All screens</button>` +
      states
        .map(
          (s, i) =>
            `<button type="button" data-view="${i}" aria-pressed="${focus === i}">${i === 0 ? 'Host · tutor' : names[i]}</button>`,
        )
        .join('')
    : ''
  $('#seats').className = focus === null ? 'grid n' + count : 'focused'
  seats.forEach((seat, i) => {
    if (!seat) return
    const [text, tone] = status(states[i])
    seat.tile.hidden = focus !== null && focus !== i
    seat.tile.querySelector('.status').textContent = text
    seat.tile.querySelector('.status').className = 'status ' + tone
    seat.tile.querySelector('.fill').disabled = !states[i]?.waiting
    seat.tile.querySelector('.open').textContent = focus === i ? 'All screens' : 'Focus'
  })
  // Summary and stages, from the host's screen
  const g = library.find((x) => x.id === host?.game)
  if (!host) {
    $('#summary').textContent = count
      ? 'Creating the room…'
      : 'Pick an activity and start a test room. You control every screen.'
    $('#stages').innerHTML = ''
  } else {
    const joined = host.players
    $('#summary').innerHTML =
      `<b>${esc(g?.name)}</b> · Room ${host.code} · ` +
      (host.stage === 'lesson'
        ? joined < count
          ? 'Joining readers…'
          : esc(host.steps[host.step])
        : host.stage === 'lobby'
          ? joined < count
            ? `Joining players (${joined} of ${count})…`
            : 'Everyone is in the lobby'
          : host.stage === 'end'
            ? `Round ${host.round}${host.openEnded ? '' : ' of ' + host.length} · Results`
            : `Round ${host.round}${host.openEnded ? '' : ' of ' + host.length} · ${esc(host.title)}`)
    $('#stages').innerHTML =
      host.stage === 'lobby'
        ? '<li class="current">Lobby</li>'
        : host.stage === 'end'
          ? '<li class="current">Results</li>'
          : host.steps
              .map(
                (n, k) =>
                  `<li class="${k === host.step ? 'current' : k < host.step ? 'done' : ''}">${k + 1} ${esc(n)}</li>`,
              )
              .join('')
  }
  const waiting = states.filter((s) => s?.waiting).length
  $('#fill-all').disabled = !waiting
  $('#fill-all').textContent = waiting
    ? `Fill in for everyone waiting (${waiting})`
    : 'Fill in for everyone waiting'
  const others = states.filter((s, i) => i !== focus && s?.waiting).length
  $('#fill-others').hidden = focus === null
  $('#fill-others').disabled = !others
  const adv = $('#advance')
  const ready = host && host.players === count && host.online
  if (host?.stage === 'lesson') {
    const next = host.steps[host.step + 1]
    adv.textContent = next ? 'Move to ' + next : 'Final stage'
    adv.disabled = !ready || !next
  } else if (host?.stage === 'lobby') {
    adv.textContent = 'Start game'
    adv.disabled = !ready
  } else if (host?.stage === 'end') {
    adv.textContent = host.round === host.length ? 'Play again' : 'Start round ' + (host.round + 1)
    adv.disabled = !ready
  } else {
    adv.textContent = host ? 'Waiting for answers' : 'Start game'
    adv.disabled = true
  }
}

addEventListener('message', (e) => {
  if (e.origin !== location.origin) return
  const i = seats.findIndex((s) => s?.frame.contentWindow === e.source)
  if (i === -1 || e.data?.seat !== i) return
  states[i] = e.data
  // Once the host has a room, bring in the other players.
  if (i === 0 && e.data.code)
    for (let k = 1; k < states.length; k++) if (!seats[k]) addSeat(k, frameUrl(k, { join: e.data.code }))
  render()
})
$('#views').onclick = (e) => {
  const b = e.target.closest('[data-view]')
  if (b) view(b.dataset.view === '' ? null : +b.dataset.view)
}
$('#fill-all').onclick = () => {
  $('#fill-all').disabled = true
  states.forEach((s, i) => s?.waiting && send(i, 'fill'))
}
$('#fill-others').onclick = () => states.forEach((s, i) => i !== focus && s?.waiting && send(i, 'fill'))
$('#advance').onclick = () => {
  $('#advance').disabled = true
  send(0, 'advance')
}
$('#game').onchange = () => {
  choices()
  $('#setup button').textContent = 'Start test room'
}
$('#setup').onsubmit = start
addEventListener('pagehide', close)

library = catalogue(await fetch('/library').then((r) => r.json()))
clearStorage()
fillSetup()
render()

const requested = new URLSearchParams(location.search)
if (
  library.some((g) => g.id === (requested.get('game') || requested.get('lesson'))) &&
  !matchMedia('(max-width:979px)').matches
)
  start()
else {
  $('#try-list').hidden = false
  $('#try-list div').innerHTML = library
    .map(
      (g) =>
        `<a href="${g.kind === 'economics' ? '/economics/?test=' : '/test?game='}${g.id}">${esc(g.name)} <span>→</span></a>`,
    )
    .join('')
}
