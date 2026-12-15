import { apps, appFor, occupied } from './apps/index.js'
import { startLesson, enrol, lessonAction, lessonView } from './annotations.js'
import { begin, next, record, plan, chooseTopic } from './match.js'
import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { randomBytes, randomInt } from 'node:crypto'
import { WebSocketServer } from 'ws'
import { logo } from './public/art.js'
import { pack, addMaterial, roomTopics, library, submit, view, active } from './engine.js'

const assets = new Map()
// With DEV=1 (npm run dev) client files are read on each request, so edits show on reload.
const dev = process.env.DEV === '1'
function file(path, mime, source = 'public/' + path) {
  assets.set('/' + path, [mime, dev ? () => readFileSync(source) : readFileSync(source)])
}
file('', 'text/html; charset=utf-8', 'public/index.html')
for (const [id, app] of Object.entries(apps)) {
  for (const [route, filename] of Object.entries(app.files)) {
    const type = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript' }[
      filename.split('.').pop()
    ]
    file(id + '/' + route, type, 'apps/' + id + '/public/' + filename)
  }
  if (app.subjects)
    assets.set('/' + id + '/api/subjects', ['application/json', JSON.stringify(app.subjects)])
}
file('collection.css', 'text/css')
file('integrated.css', 'text/css')
file('test', 'text/html; charset=utf-8', 'public/bench.html')
for (const name of [
  'app.js',
  'directory.js',
  'practice.js',
  'writing.js',
  'art.js',
  'boards.js',
  'lessons.js',
  'seminar.js',
  'prints.js',
  'reading.js',
  'bench.js',
])
  file(name, 'text/javascript')
file('style.css', 'text/css')
file('lessons.css', 'text/css')
file('bench.css', 'text/css')
for (const f of ['pdf.min.mjs', 'pdf.worker.min.mjs'])
  file(f, 'text/javascript', 'node_modules/pdfjs-dist/build/' + f)
file(
  'inter.woff2',
  'font/woff2',
  'node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2',
)
for (const style of ['normal', 'italic'])
  file(
    'fraunces-' + style + '.woff2',
    'font/woff2',
    'node_modules/@fontsource-variable/fraunces/files/fraunces-latin-standard-' + style + '.woff2',
  )
const icons =
  'search globe highlighter network presentation chart-column panels-top-left file-search download message-circle notebook-pen library zoom-in zoom-out file-text focus bookmark book-marked share-2 check-check arrow-up-right chevron-right users clock-3 arrow-right arrow-left circle-help door-open copy check x grid-2x2 messages-square book-open brain pen-line chevron-down chevron-right lightbulb log-out send trophy settings-2 refresh-cw play link user-plus plus minus eye eye-off audio-lines shapes graduation-cap list-checks'.split(
    ' ',
  )
assets.set('/icons.svg', [
  'image/svg+xml',
  '<svg xmlns="http://www.w3.org/2000/svg">' +
    icons
      .map((id) => {
        const svg = readFileSync('node_modules/lucide-static/icons/' + id + '.svg', 'utf8')
        return (
          '<symbol id="' +
          id +
          '" viewBox="0 0 24 24">' +
          svg.split(/<svg[^>]*>/)[1].split('</svg>')[0] +
          '</symbol>'
        )
      })
      .join('') +
    '</svg>',
])
assets.set('/library', ['application/json', JSON.stringify(library)])
assets.set('/logo.svg', [
  'image/svg+xml',
  logo.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"'),
])
assets.set('/health', ['text/plain', 'ok'])
const rooms = new Map(),
  alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
const makeCode = () => Array.from({ length: 4 }, () => alphabet[randomInt(alphabet.length)]).join('')
function newCode() {
  requireThat(rooms.size + occupied() < 1500, 'All rooms are busy. Please try later.')
  let code
  do code = makeCode()
  while (rooms.has(code) || appFor(code))
  return code
}
const send = (ws, obj) => {
  if (ws?.readyState === 1) ws.send(JSON.stringify(obj))
}
const requireThat = (ok, msg) => {
  if (!ok) throw Error(msg)
}
function config(r, m) {
  const game = library.find((g) => g.id === m.game)
  requireThat(
    game && Number.isInteger(m.topic) && pack(game.id, r.custom)[m.topic],
    'Choose a game and a topic.',
  )
  const length = m.length ?? r.length ?? 3
  requireThat([1, 3, 5].includes(length), 'Choose 1, 3 or 5 rounds.')
  if (m.game !== r.game || length !== r.length || m.topic !== r.topic) r.lineup = null
  Object.assign(r, { length, game: m.game, topic: m.topic, timer: m.timer !== false })
}
function reset(r) {
  if (r.schedule) r.topic = r.schedule[0]
  r.schedule = null
  r.summary = []
  r.round = 0
  for (const q of r.players) q.total = 0
  r.stage = 'lobby'
  r.seq++
  r.chat = []
  r.answers = {}
  r.scores = []
}
function state(r, p) {
  if (r.lesson) return lessonView(r, p)
  const i = r.players.indexOf(p)
  return {
    custom: roomTopics(r),
    code: r.code,
    token: p.token,
    game: r.game,
    topic: r.topic,
    timer: r.timer,
    stage: r.stage,
    seq: r.seq,
    round: r.round,
    length: r.length,
    summary: r.summary,
    schedule: r.schedule || plan(r),
    sent: r.answers[i],
    me: i,
    host: p === r.host,
    elapsed: Date.now() - r.started,
    chat: r.chat,
    players: r.players.map((q, j) => ({
      name: q.name,
      online: !!q.ws,
      host: q === r.host,
      total: q.total,
      waiting: active(r, j) && !r.answers[j],
      score: r.stage === 'end' ? r.scores[j] : undefined,
    })),
    submitted: !!r.answers[i],
    screen: r.stage === 'lobby' ? null : view(r, i),
  }
}
function update(r) {
  for (const p of r.players) if (p.ws) send(p.ws, { room: state(r, p) })
}
function remove(r, p) {
  const ws = p.ws
  if (ws) {
    ws.member = null
    send(ws, { left: true })
  }
  r.players = r.players.filter((q) => q !== p)
  if (!r.players.length) {
    rooms.delete(r.code)
    return
  }
  if (p === r.host) r.host = r.players.find((q) => q.ws) || r.players[0]
  if (!r.lesson) reset(r)
  else if (!r.phase && r.lesson === 'circles') r.notes = r.notes.filter((n) => n.uid !== p.uid)
  update(r)
}
function run(ws, m) {
  const { type } = m
  if (!ws.member) {
    let r = rooms.get(m.code),
      p
    if (type === 'resume') {
      p = r?.players.find((q) => q.token === m.token)
      if (!p || r.practice !== ws.practice)
        return send(ws, { left: true, error: 'This session has ended. Please join a room again.' })
      if (p.ws) {
        p.ws.member = null
        send(p.ws, { left: true, error: 'You joined on another tab.' })
      }
      if (!r.host.ws && r.host.offlineAt && Date.now() - r.host.offlineAt > 15000) r.host = p
    } else {
      requireThat(['create', 'join'].includes(type), 'Join a room first.')
      const name = String(m.name || '')
        .trim()
        .replace(/\s+/g, ' ')
      requireThat(name && name.length <= 20, 'Use a name of 1 to 20 characters.')
      p = { name, token: randomBytes(24).toString('hex'), total: 0 }
      if (type === 'create') {
        const code = newCode()
        r = { code, practice: ws.practice, custom: [], players: [], host: p, seq: 0, round: 0 }
        if (m.lesson) startLesson(r, m)
        else {
          config(r, m)
          reset(r)
        }
        rooms.set(code, r)
      }
      const destination = appFor(m.code)
      if (!r && destination && !ws.practice && !apps[destination].rooms.get(m.code).practice)
        return send(ws, { destination, code: m.code, name })
      requireThat(r, 'Room not found. Check the four letters with your host.')
      requireThat(r.practice === ws.practice, 'This is a private test room.')
      if (r.lesson) enrol(r, p)
      else requireThat(r.stage === 'lobby', 'A round is running. Ask the host to return to the lobby.')
      requireThat(r.players.length < 6, 'This room is full. Start another group.')
      requireThat(
        !r.players.some((q) => q.name.toLowerCase() === name.toLowerCase()),
        'That name is taken. Add an initial.',
      )
      r.players.push(p)
    }
    p.ws = ws
    ws.member = { r, p }
    r.last = Date.now()
    return update(r)
  }
  const { r, p } = ws.member
  r.last = Date.now()
  if (type === 'leave') return remove(r, p)
  if (r.lesson) {
    lessonAction(r, p, m)
    send(ws, { saved: m.type })
    // Practice can submit five sets of annotations at once. Draw the completed batch.
    if (r.practice) {
      clearTimeout(r.practiceUpdate)
      r.practiceUpdate = setTimeout(() => update(r), 40)
    } else update(r)
    return
  }
  if (type === 'chat') {
    const message = String(m.message || '').trim()
    requireThat(message && message.length <= 360, 'Use up to 360 characters.')
    r.chat = [...r.chat.slice(-49), [p.name, message]]
  } else if (type === 'answer') {
    submit(r, r.players.indexOf(p), m.seq, m.answers)
    if (r.stage === 'end') record(r)
  } else {
    requireThat(p === r.host && m.seq === r.seq, 'Only the host can do that.')
    if (type === 'remove') {
      const q = r.players[m.index]
      requireThat(q && q !== p && m.name === q.name, 'Check the player name.')
      return remove(r, q)
    }
    if (type === 'lobby') reset(r)
    if (type === 'material' && r.stage === 'lobby') {
      addMaterial(r, m)
      r.lineup = null
    }
    if (type === 'chooseTopic' && r.stage === 'lobby') chooseTopic(r, m.index, m.value)
    if (type === 'settings' && r.stage === 'lobby') config(r, m)
    if (
      (type === 'start' && r.stage === 'lobby') ||
      (type === 'next' && r.stage === 'end') ||
      (type === 'rematch' && r.stage === 'end' && r.round === r.length)
    ) {
      const g = library.find((x) => x.id === r.game)
      requireThat(
        r.players.length >= g.min && r.players.every((q) => q.ws),
        'Wait for everyone to join or remove offline players.',
      )
      if (type === 'next') next(r)
      else {
        if (type === 'rematch') {
          r.lineup = null
          r.topic = (r.topic + 1) % pack(r.game, r.custom).length
        }
        begin(r)
      }
    }
  }
  update(r)
}
const server = createServer((req, res) => {
  const path = req.url.split('?')[0]
  if (path === '/economics') {
    res.writeHead(302, { Location: '/economics/' + req.url.slice(path.length) })
    return res.end()
  }
  if (['/imposter', '/upgrade', '/analytica'].includes(path)) {
    res.writeHead(302, { Location: path + '/' })
    return res.end()
  }
  const asset = assets.get(path)
  if (!asset) {
    res.writeHead(404)
    res.end()
    return
  }
  res.writeHead(200, {
    'Content-Type': asset[0],
    'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy':
      "default-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self' wss:; frame-ancestors 'self'; base-uri 'none'; form-action 'self'",
  })
  res.end(typeof asset[1] === 'function' ? asset[1]() : asset[1])
})
const sockets = new WebSocketServer({
  server,
  path: '/play',
  maxPayload: 1024 * 1024,
  verifyClient: ({ req }) =>
    !/(Android|iPhone|iPad|iPod|Mobile|Windows Phone)/i.test(req.headers['user-agent'] || '') &&
    req.headers['sec-ch-ua-mobile'] !== '?1',
})
sockets.on('connection', (ws, req) => {
  let last = 0,
    count = 0
  ws.alive = true
  ws.on('error', () => ws.terminate())
  ws.on('pong', () => (ws.alive = true))
  const params = new URLSearchParams(req.url.split('?')[1])
  ws.practice = params.get('practice')?.slice(0, 64) || ''
  const id = params.get('app')
  if (Object.hasOwn(apps, id)) {
    apps[id].connect(ws, newCode, (code) => rooms.has(code) || appFor(code))
    return
  }
  ws.on('message', (buf) => {
    if (Date.now() - last > 1000) {
      count = 0
      last = Date.now()
    }
    if (++count > 24) return ws.close(1008)
    try {
      const message = JSON.parse(buf)
      requireThat(
        buf.length <= 16384 ||
          (buf.length <= 180000 &&
            !ws.member &&
            message.type === 'create' &&
            message.lesson === 'circles'),
        'That message is too long.',
      )
      run(ws, message)
    } catch (e) {
      send(ws, { error: e.message })
    }
  })
  ws.on('close', () => {
    if (!ws.member) return
    const { r, p } = ws.member
    p.ws = null
    p.offlineAt = Date.now()
    update(r)
    setTimeout(() => {
      if (!p.ws && r.host === p) {
        r.host = r.players.find((q) => q.ws) || p
        update(r)
      }
    }, 15000).unref()
  })
})
setInterval(() => {
  for (const ws of sockets.clients) {
    if (!ws.alive) ws.terminate()
    else {
      ws.alive = false
      ws.ping()
    }
  }
  for (const r of rooms.values())
    if (Date.now() - r.last > (r.practice && !r.players.some((p) => p.ws) ? 30000 : 3 * 3600e3)) {
      rooms.delete(r.code)
      for (const p of r.players)
        if (p.ws) {
          p.ws.member = null
          send(p.ws, { left: true, error: 'This room closed after three hours without activity.' })
        }
    }
}, 25000).unref()
server.listen(process.env.PORT || 3000, '0.0.0.0', () =>
  console.log('Listening on ' + server.address().port),
)
