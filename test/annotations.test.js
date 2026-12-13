import { test } from 'node:test'
import assert from 'node:assert/strict'
import { startLesson, enrol, lessonView, lessonAction } from '../annotations.js'
import { lessons, phases } from '../public/lessons.js'
function session(lesson, overrides = {}) {
  const host = { name: 'Ada', token: 'private', ws: true },
    peer = { name: 'Bea', ws: true }
  const room = { host, players: [], seq: 0 }
  startLesson(room, { lesson, ...overrides })
  for (const p of [host, peer]) {
    enrol(room, p)
    room.players.push(p)
  }
  return {
    room,
    host,
    peer,
    view: (p = peer) => lessonView(room, p),
    send: (m, p = host) => lessonAction(room, p, { seq: room.seq, ...m }),
  }
}
const note = { type: 'annotate', block: 0, start: 0, end: 4, tag: 0, private: true, body: 'An idea' }
test('Circles hides drafts, prevents cross-author changes and limits the reveal to the host', () => {
  const { host, peer, room, view, send } = session('circles')
  send(note)
  assert.equal(view().notes.length, 0)
  assert.equal(view(host).notes[0].quote, 'When')
  assert(!JSON.stringify(view()).includes('private'))
  assert.throws(() => send({ type: 'phase' }, peer))
  assert.throws(() => send({ type: 'role', role: 0 }, peer))
  assert.throws(() => send({ ...note, link: 1, tag: 1 }, peer))
  assert.throws(() => send({ ...note, end: 100000 }))
  send({ type: 'phase' })
  assert.throws(() => enrol(room, {}))
  assert.throws(() => send({ ...note, id: 1 }, peer))
  assert.throws(() => send({ type: 'discard', id: 1 }, peer))
  send({ type: 'reply', id: 1, reaction: 'Extend', body: 'I can build on this.' }, peer)
  assert.equal(view(host).notes[0].replies[0].author, 'Bea')
  assert.throws(() => send({ type: 'discard', id: 1 }))
  send({ type: 'focus', id: 1 })
  assert.equal(view().focus.id, 1)
})
test('Role changes preserve original layers and links', () => {
  const { view, send, host } = session('circles', {
    title: 'My paper',
    source: 'Four words here today.\nA new section.',
  })
  send(note)
  send({ type: 'role', role: 4 })
  send({ ...note, tag: 4, block: 1, link: 1, verb: 'leads to', extra: 'A second idea' })
  assert.equal(view(host).notes[1].quote, 'A ne')
  assert.equal(view(host).notes[0].tag, 0)
  assert.throws(() => send({ type: 'discard', id: 1 }))
  assert.throws(() => session('circles', { source: 'x'.repeat(40001), title: 'Too long' }))
})
test('A private reflection never enters a peer view', () => {
  const { view, send, host } = session('circles')
  assert.throws(() => send({ type: 'reflection', body: 'my draft' }))
  for (let i = 0; i < 5; i++) send({ type: 'phase' })
  send({ type: 'reflection', body: 'I changed my mind.' })
  assert.equal(view().reflection, '')
  assert.equal(view(host).reflection, 'I changed my mind.')
})
test('The Missing Lecture masks content and source quotes through reconstruction', () => {
  const { view, send, host } = session('missing')
  send(note)
  const text = view(host).blocks[0][1]
  assert.equal(view().blocks[0][1], null)
  assert.equal(view().notes[0].quote, '')
  assert.equal(view(host).blocks[1][1], null)
  assert.throws(() => send({ ...note, block: 1 }))
  send({ type: 'phase' })
  assert.equal(view().blocks[0][1], text)
})
for (const { id } of lessons)
  test(id + ' · participants can build a summary without silently overwriting one another', () => {
    const { peer, send, view } = session(id)
    const draft = { type: 'summary', index: 0, body: 'First', version: 0 }
    assert.throws(() => send(draft))
    for (let i = 1; i < phases(id).length; i++) send({ type: 'phase' })
    send(draft, peer)
    assert.throws(() => send(draft))
    send({ ...draft, version: 1, body: 'Second' })
    assert.equal(view().summary[0].body, 'Second')
    assert.throws(() => send({ type: 'phase' }))
  })

test('Saving a private draft after reveal requires consent and teaching back requires a peer note', () => {
  const { peer, send, view } = session('circles')
  send(note)
  send({ type: 'phase' })
  assert.throws(() => send(note))
  for (let i = 0; i < 3; i++) send({ type: 'phase' })
  const teach = { type: 'teach', id: 1, body: 'My own explanation' }
  assert.throws(() => send(teach))
  send(teach, peer)
  assert.equal(view().players[1].teach.body, teach.body)
  assert.throws(() => send({ type: 'discard', id: 1 }))
})
