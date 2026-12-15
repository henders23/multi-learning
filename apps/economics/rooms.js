import { randomBytes, randomInt } from 'node:crypto'
import { byId, choices } from './public/course.js'
import {
  advance,
  check,
  clean,
  done,
  group,
  privateCheck,
  required,
  role,
  sample,
  sizes,
  submit,
  tally,
} from './engine.js'

const rooms = new Map()
const token = () => randomBytes(24).toString('hex')
const send = (ws, data) => {
  if (ws?.readyState === 1) ws.send(JSON.stringify(data))
}
const online = (p) => !!p.ws || !!p.bot
const captain = (g) => Math.max(0, g.people.findIndex(online))
const visible = (p) => ({ name: p.name, online: online(p) })
function state(g, i, owner = false) {
  const quiz = privateCheck(g, i)
  const show = g.phase === 3
  const share = g.phase > 0
  const market = g.id === 'market'
  return {
    round: g.round,
    phase: g.phase,
    seq: g.seq,
    cycle: g.cycle,
    history: g.history,
    period: g.period,
    me: i,
    captain: captain(g),
    lead: owner || i === captain(g),
    players: g.people.map((p, n) => ({ ...visible(p), role: role(g, n).name, done: !!required(g)[n] })),
    my: role(g, i),
    posts: share ? g.posts : { [i]: g.posts[i] },
    chat: g.chat,
    votes: g.phase >= 2 ? g.votes : { [i]: g.votes[i] },
    counts: g.phase >= 1 ? tally(g) : [],
    winner: g.winner,
    memo: g.memo,
    answer: g.answers[i],
    quiz: g.phase < 2 ? null : show || g.answers[i] ? quiz : quiz.slice(0, 2),
    correct: show
      ? Object.values(g.answers).filter(
          (a, n) => a.choice === privateCheck(g, +Object.keys(g.answers)[n])[2],
        ).length
      : undefined,
    ...(market
      ? {
          rounds: g.rounds,
          tax: g.tax,
          trades: g.trades,
          orders: Object.values(g.orders).map((o) => ({ ...o, buy: g.cards[o.i].buy })),
        }
      : {}),
  }
}
function dashboard(r) {
  return r.groups.map((g, j) => ({
    n: j + 1,
    count: g.people.length,
    online: g.people.filter(online).length,
    stage: g.phase,
    seq: g.seq,
    done: done(g),
    round: g.round,
    period: g.period,
    counts: g.phase >= 1 ? tally(g) : [],
    memo: g.memo,
    decision: g.winner === null ? '' : choices(g.id, g.k)[g.winner],
    members: g.people.map((p, i) => ({ ...visible(p), done: !!required(g)[i] })),
  }))
}
function push(r, p) {
  if (!p.ws) return
  const tutor = r.tutor === p
  const data = {
    code: r.code,
    id: r.id,
    k: r.k,
    host: r.host === p,
    tutor,
    cap: r.cap,
    practice: !!r.practice,
    large: !!r.tutor,
    total: r.people.length,
    started: !!r.groups,
    period: r.period,
  }
  if (!r.groups) {
    data.people = r.people.map(visible)
    if (r.people.length >= 3) data.plan = sizes(r.people.length, r.cap)
  } else if (tutor) data.groups = dashboard(r)
  else {
    const g = p.group
    const i = r.practice ? r.view : g.people.indexOf(p)
    data.number = r.groups.indexOf(g) + 1
    data.board = state(g, i, !!r.practice)
  }
  send(p.ws, { room: data })
}
// One broadcast per changed group per frame. Classmates never receive another group’s data.
function update(r, g) {
  if (g) r.dirty.add(g)
  else r.all = true
  if (r.pending) return
  r.pending = setTimeout(() => {
    r.pending = null
    for (const p of r.people) if (p.ws && (r.all || r.dirty.has(p.group))) push(r, p)
    if (r.tutor) push(r, r.tutor)
    r.all = false
    r.dirty.clear()
  }, 30)
}
function start(r) {
  check(!r.groups, 'Already started.')
  const plan = sizes(r.people.length, r.cap)
  check(r.people.every(online), 'Remove offline participants before starting.')
  const people = [...r.people]
  if (!r.practice) {
    for (let i = people.length - 1; i > 0; i--) {
      const j = randomInt(i + 1)
      ;[people[i], people[j]] = [people[j], people[i]]
    }
  }
  r.groups = plan.map((n) => {
    const members = people.splice(0, n)
    const g = group(r.id, r.k, members, r.period, [...r.history], r.history.length)
    members.forEach((p) => (p.group = g))
    return g
  })
}
function loadHistory(input, k) {
  if (!input) return []
  check(
    Array.isArray(input) && input.length > 0 && input.length < (k ? 24 : 5),
    'Choose a series with space for another release.',
  )
  return input.map((h) => {
    check(Array.isArray(h.rows) && h.rows.length <= 20 && h.rows.length >= 5)
    const rows = h.rows.map((d) => {
      check(
        Number.isFinite(d.value) &&
          Math.abs(d.value) < 1e8 &&
          Number.isInteger(d.j) &&
          d.j >= 0 &&
          d.j < 5,
      )
      return { j: d.j, value: d.value, source: clean(d.source, 180, 3) }
    })
    check(new Set(rows.map((row) => row.j)).size === 5)
    return {
      period: clean(h.period, 70, 1),
      memo: clean(h.memo, 1000, 12),
      stance: clean(h.stance, 80, 1),
      rows,
    }
  })
}
function nextPeriod(k, history, label) {
  if (!k) return 'Year ' + (4 + history.length)
  const period = clean(label, 70, 2)
  check(!history.some((h) => h.period === period), 'Give the new release a different date.')
  return period
}
function init(m, code) {
  const id = m.id,
    k = m.k
  check(byId(id) && Number.isInteger(k) && byId(id).cases[k], 'Select an economics case.')
  const practice = m.mode === 'test' ? token() : ''
  check(['test', 'group', 'class'].includes(m.mode))
  const cap = m.mode === 'class' ? m.cap : 20
  check([5, 8, 10, 15, 20].includes(cap))
  const history = id === 'observatory' && !practice ? loadHistory(m.history, k) : []
  const period =
    id === 'observatory' ? nextPeriod(k, history, practice ? 'Practice year' : m.period) : ''
  return {
    id,
    k,
    code,
    practice,
    cap,
    view: 0,
    people: [],
    groups: null,
    period,
    history,
    dirty: new Set(),
    last: Date.now(),
  }
}
const names = [
  'Alex',
  'Bea',
  'Chen',
  'Dara',
  'Elif',
  'Felix',
  'Grace',
  'Hugo',
  'Iris',
  'Jon',
  'Kai',
  'Lina',
  'Min',
  'Noor',
  'Omar',
  'Pia',
  'Ravi',
  'Sara',
  'Toni',
  'Uma',
]
function create(m, code, p) {
  const r = init(m, code)
  r.host = p
  if (m.mode === 'class') r.tutor = p
  else r.people.push(p)
  if (r.practice) {
    check(Number.isInteger(m.count) && m.count >= 3 && m.count <= 20, 'Choose 3–20 seats.')
    p.name = names[0]
    for (let i = 1; i < m.count; i++) r.people.push({ name: names[i], bot: true })
    start(r)
  }
  rooms.set(code, r)
  return r
}
function act(r, p, m) {
  if (!r.groups) {
    check(p === r.host, 'The host controls the lobby.')
    if (m.type === 'start') start(r)
    else if (m.type === 'remove') {
      const other = r.people[m.index]
      check(other && other !== p && other.name === m.name)
      r.people.splice(m.index, 1)
      if (other.ws) {
        send(other.ws, { ended: true })
        other.ws.close()
      }
    } else check(false)
    return update(r)
  }
  const teacher = p === r.tutor
  const g = teacher ? r.groups[m.number - 1] : p.group
  check(g && m.seq === g.seq, 'The group has moved on. Check the current stage.')
  const i = r.practice ? r.view : g.people.indexOf(p)
  const lead = teacher || !!r.practice || captain(g) === i
  if (m.type === 'seat' || m.type === 'fill') {
    check(r.practice, 'Test controls are only available in practice.')
    if (m.type === 'seat') {
      check(Number.isInteger(m.index) && g.people[m.index])
      r.view = m.index
    } else {
      check(g.phase < 3)
      for (let j = 0; j < g.people.length; j++)
        if (!required(g)[j] && (m.all || j !== i)) submit(g, j, sample(g, j))
    }
  } else if (m.type === 'next') {
    check(lead, 'Only the group lead or tutor can move on.')
    advance(g, m)
  } else if (m.type === 'again') {
    check(lead && g.phase === 3)
    const history = g.id === 'observatory' ? g.history : []
    check(
      history.length < (g.k ? 24 : 5),
      'Series complete. Download the bulletin and start a new series.',
    )
    const period = g.id === 'observatory' ? nextPeriod(g.k, history, m.period) : ''
    const fresh = group(r.id, r.k, g.people, period, history, g.cycle + 1)
    fresh.seq = g.seq + 1
    Object.assign(g, fresh)
  } else {
    check(!teacher && ['submit', 'chat'].includes(m.type))
    submit(g, i, m)
  }
  update(r, g)
}
function connect(ws, newCode) {
  let r,
    p,
    limit = 0,
    since = 0
  ws.on('message', (buf) => {
    try {
      if (Date.now() - since > 1000) {
        since = Date.now()
        limit = 0
      }
      check(++limit <= 24 && buf.length < 700000, 'Slow down or send a smaller file.')
      const m = JSON.parse(buf)
      if (r) check(p.ws === ws && rooms.get(r.code) === r && (r.tutor === p || r.people.includes(p)))
      if (!r) {
        let room = rooms.get(m.code)
        let person
        if (m.type === 'resume') {
          person = room && [room.tutor, ...room.people].find((q) => q?.token && q.token === m.token)
          if (!person) return send(ws, { ended: true })
          if (person.ws) {
            send(person.ws, { replaced: true })
            person.ws.close()
          }
        } else {
          person = { token: token(), name: clean(m.name, 20, 1), ws }
          if (m.type === 'create') room = create(m, newCode(), person)
          else {
            check(
              m.type === 'join' && room && !room.practice,
              'Check the four-letter code with your host.',
            )
            check(!room.groups, 'This session has started. Reconnect in your original tab.')
            check(room.people.length < (room.tutor ? 200 : 20), 'This room is full.')
            check(
              !room.people.some((a) => a.name.toLowerCase() === person.name.toLowerCase()),
              'Name in use. Add an initial or a number.',
            )
            room.people.push(person)
          }
        }
        p = person
        r = room
        p.ws = ws
        send(ws, { key: { code: r.code, token: p.token } })
        update(r, p.group)
      } else if (m.type === 'leave') {
        check(!r.groups && p !== r.host, 'Use the host controls to close a session.')
        r.people = r.people.filter((x) => x !== p)
        send(ws, { ended: true })
        ws.close()
        update(r)
      } else if (m.type === 'close') {
        check(p === r.host, 'Only the session host can close it.')
        expire(r)
      } else {
        act(r, p, m)
      }
      r.last = Date.now()
    } catch (error) {
      send(ws, { error: error.message })
    }
  })
  ws.on('close', () => {
    if (!p || p.ws !== ws) return
    p.ws = null
    update(r, p.group)
    if (!r.tutor && r.host === p && !r.practice)
      setTimeout(() => {
        if (!p.ws && r.host === p) {
          r.host = r.people.find(online) || p
          update(r)
        }
      }, 15000).unref()
  })
}
function expire(r) {
  rooms.delete(r.code)
  clearTimeout(r.pending)
  for (const p of [r.tutor, ...r.people])
    if (p?.ws) {
      send(p.ws, { ended: true })
      p.ws.close()
    }
}
setInterval(() => {
  for (const r of rooms.values())
    if (Date.now() - r.last > (r.practice && !r.host.ws ? 120000 : 3 * 3600000)) expire(r)
}, 30000).unref()
const files = { '': 'index.html' }
for (const path of ['course.js', 'board.js', 'economics.css', 'client.js', 'charts.js'])
  files[path] = path
export const economics = { rooms, connect, files }
