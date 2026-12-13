import { lessons, phases, reactions, verdicts } from './public/lessons.js'
import { readings } from './content/readings.js'

function check(ok, msg = 'Check your selection and try again.') {
  if (!ok) throw Error(msg)
}
function clean(v, limit, optional = false) {
  check(
    typeof v === 'string' && (optional || v.trim()) && v.length <= limit,
    'Enter text up to ' + limit + ' characters.',
  )
  return v.trim()
}
export function startLesson(r, m) {
  const app = lessons.find((a) => a.id === m.lesson)
  check(app, 'Choose a lesson.')
  let title = app.title,
    blocks = readings[app.id]
  if (m.source) {
    check(app.id === 'circles')
    title = clean(m.title, 150)
    const paragraphs = clean(m.source, 40000)
      .split(/\n+/)
      .map((t) => t.trim())
      .filter(Boolean)
    check(paragraphs.length <= 160, 'Choose up to 160 paragraphs.')
    blocks = paragraphs.map((t, i) => ['Paragraph ' + (i + 1), t])
  }
  Object.assign(r, {
    lesson: app.id,
    title,
    blocks,
    custom: !!m.source,
    stage: 'lesson',
    phase: 0,
    notes: [],
    summary: {},
    focus: null,
    serial: 0,
    uid: 0,
  })
}
export function enrol(r, p) {
  check(r.players.length < 5, 'This group is full. Start another group.')
  if (r.lesson === 'circles')
    check(!r.phase, 'The group has already shared its private notes. Ask for a new room.')
  p.role = [0, 1, 2, 3, 4].find((k) => !r.players.some((q) => q.role === k))
  p.uid = ++r.uid
}
const privatePhase = (r) => r.lesson === 'circles' && !r.phase
const hidden = (r, p, k) => r.lesson === 'missing' && !r.phase && k % 2 !== p.role % 2
const visible = (r, p, n) => !privatePhase(r) || n.uid === p.uid
export function lessonView(r, p) {
  return {
    code: r.code,
    token: p.token,
    lesson: r.lesson,
    title: r.title,
    custom: r.custom,
    stage: r.stage,
    seq: r.seq,
    phase: r.phase,
    host: r.host === p,
    me: r.players.indexOf(p),
    players: r.players.map((q) => ({
      uid: q.uid,
      role: q.role,
      name: q.name,
      online: !!q.ws,
      host: r.host === q,
      ready: !!q.ready,
      teach: q.teach,
      verdict: q.verdict,
    })),
    blocks: r.blocks.map(([label, text], k) => [label, hidden(r, p, k) ? null : text]),
    notes: r.notes
      .filter((n) => visible(r, p, n))
      .map(({ quote, ...n }) => ({ ...n, quote: hidden(r, p, n.block) ? '' : quote })),
    focus: r.focus,
    summary: r.summary,
    reflection: p.reflection || '',
  }
}
export function lessonAction(r, p, m) {
  const a = lessons.find((a) => a.id === r.lesson),
    circle = a.id === 'circles'
  const note = (id) => r.notes.find((n) => n.id === id && visible(r, p, n))
  const n = note(m.id)
  const canLead = p === r.host || (circle && p.role === 0)
  switch (m.type) {
    case 'role':
      check(
        circle &&
          !r.phase &&
          Number.isInteger(m.role) &&
          m.role >= 0 &&
          m.role < 5 &&
          !r.players.some((q) => q.role === m.role),
        'Choose a free role during preparation.',
      )
      p.role = m.role
      p.ready = false
      break
    case 'ready':
      p.ready = !p.ready
      break
    case 'phase':
      check(
        p === r.host && r.seq === m.seq && r.phase < phases(a.id).length - 1,
        'Only the host can move the group forward.',
      )
      r.phase++
      r.seq++
      r.focus = null
      for (const q of r.players) q.ready = false
      break
    case 'teach': {
      check(
        r.phase >= (circle ? 4 : 2) && n && n.uid !== p.uid,
        'Choose a classmate’s note during the summary.',
      )
      p.teach = { id: n.id, body: clean(m.body, 500) }
      break
    }
    case 'annotate': {
      if (circle)
        check(
          m.private === privatePhase(r),
          'The group has moved on. Check who will see your note before saving.',
        )
      check(!m.id || n?.uid === p.uid, 'You can only change your own note.')
      check(Number.isInteger(m.block) && r.blocks[m.block] && (!n || n.block === m.block))
      const text = r.blocks[m.block][1],
        { start, end, tag } = m
      check(Number.isInteger(tag) && a.tags[tag] && (!circle || tag === (n?.tag ?? p.role)))
      const mask = hidden(r, p, m.block)
      check(
        Number.isInteger(start) &&
          Number.isInteger(end) &&
          start >= 0 &&
          start <= end &&
          end <= text.length &&
          (start === end ? end === 0 : !mask && text.slice(start, end).trim()),
      )
      check(!m.link || (note(m.link) && m.link !== n?.id), 'Choose a visible note to link.')
      const entry = {
        block: m.block,
        start,
        end,
        quote: text.slice(start, end),
        tag,
        body: clean(m.body, 750),
        extra: clean(m.extra || '', 450, true),
        link: m.link || null,
        verb: circle && tag === 4 ? clean(m.verb, 50) : '',
      }
      if (circle && tag === 4) check(entry.extra, 'Add a second idea to complete your diagram.')
      if (n) Object.assign(n, entry)
      else {
        check(r.notes.length < 120, 'The room has 120 notes. Export your work or edit a note.')
        r.notes.push({ ...entry, id: ++r.serial, uid: p.uid, author: p.name, replies: [] })
      }
      break
    }
    case 'discard':
      check(
        n &&
          n.uid === p.uid &&
          !n.replies.length &&
          !r.players.some((q) => q.teach?.id === n.id) &&
          !r.notes.some((t) => t.link === n.id),
        'A linked note or one with replies can only be edited.',
      )
      r.notes.splice(r.notes.indexOf(n), 1)
      if (r.focus?.id === m.id) r.focus = null
      break
    case 'reply':
      check(n && !privatePhase(r) && reactions.includes(m.reaction))
      check(n.replies.length < 24, 'Start a new note to continue this discussion.')
      n.replies.push({ author: p.name, reaction: m.reaction, body: clean(m.body, 400) })
      break
    case 'focus':
      check(
        n && !privatePhase(r) && (canLead || p.uid === n.uid),
        'Present your own note or ask the host to present it.',
      )
      r.focus = { id: n.id, by: p.name, serial: ++r.serial }
      break
    case 'summary': {
      check(
        Number.isInteger(m.index) && a.output[m.index] && r.phase >= (circle ? 4 : 2),
        'Wait for the summary phase.',
      )
      const prev = r.summary[m.index]
      check(
        (prev?.version || 0) === m.version,
        'Another writer saved first. Copy your draft and reopen this section to see their edit.',
      )
      r.summary[m.index] = { author: p.name, version: m.version + 1, body: clean(m.body, 1200) }
      break
    }
    case 'reflection':
      check(circle && r.phase === 5)
      p.reflection = clean(m.body, 1200)
      break
    case 'verdict':
      check(a.id === 'review' && verdicts.includes(m.value))
      p.verdict = m.value
      break
    default:
      throw Error('Unknown lesson action.')
  }
}
