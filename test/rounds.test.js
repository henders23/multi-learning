import test from 'node:test'
import assert from 'node:assert/strict'
import { library, start, active, view, submit } from '../engine.js'
function make(game, topic = 0, n = 3) {
  const r = {
    game,
    topic,
    players: Array.from({ length: n }, (_, i) => ({ name: 'Player ' + i })),
    seq: 0,
    round: 0,
  }
  start(r)
  return r
}
for (const g of library)
  test(g.name + ' · complete every topic with minimum and maximum groups', () => {
    for (const n of [g.min, 6])
      for (const topic of g.topics.keys()) {
        const r = make(g.id, topic, n)
        while (r.stage !== 'end') {
          const seq = r.seq
          assert.ok(seq <= 10)
          const round = r.players.map((_, j) => view(r, j))
          for (const j of r.order.filter((j) => active(r, j))) {
            const input = {}
            for (const f of round[j].fields) {
              input[f.key] =
                f.type === 'number'
                  ? Math.min(f.max, 2)
                  : f.type === 'checks'
                    ? f.options
                    : f.options
                      ? f.options[0]
                      : 'Idea ' + j + ' ' + f.key
            }
            submit(r, j, seq, input)
            assert.throws(() => submit(r, j, seq, input))
          }
          assert.ok(r.seq > seq)
        }
        assert.ok(r.scores.every(Number.isInteger))
        assert.ok(view(r, 0).cards.length)
      }
  })
test('Roles and clues stay private', () => {
  const r = make('overclaim')
  for (const j of r.order) assert.equal(JSON.stringify(view(r, j)).includes('Go too far'), j === r.lead)
  const b = make('bias')
  assert.ok(!JSON.stringify(view(b, b.order[0])).includes(b.data[3]))
  const d = make('diagnosis')
  assert.ok(!JSON.stringify(view(d, 0)).includes(d.data[4]))
})
test('Smuggle · correct selections score two each', () => {
  const r = make('smuggle')
  for (const j of r.order) submit(r, j, r.seq, { s0: 'Text', s1: 'Claim', s2: 'Text', fake: '2' })
  for (const j of r.order) submit(r, j, r.seq, { p0: '2. Claim', p1: '2. Claim', p2: '2. Claim' })
  for (const j of r.order) submit(r, j, r.seq, { why: 'Reason' })
  for (const j of r.order) submit(r, j, r.seq, { credit: 'Yes' })
  assert.deepEqual(r.scores, [5, 5, 5])
})
test('No credits can be overspent', () => {
  const r = make('auction')
  for (const j of r.order) submit(r, j, r.seq, { boost: [], bid: j === 0 ? 10 : 1 })
  assert.equal(r.money[0], 0)
  assert.throws(() => submit(r, 0, r.seq, { bid: 1 }))
})
test('Commons · population cannot become negative and fish are conserved', () => {
  const r = make('commons', 0, 6)
  for (const j of r.order) submit(r, j, r.seq, { limit: 5 })
  for (const j of r.order) submit(r, j, r.seq, { catch: 20 })
  assert.equal(r.stage, 'end')
  assert.equal(r.stock, 0)
  assert.equal(
    r.scores.reduce((a, b) => a + b),
    100,
  )
})
import { addMaterial, roomTopics, pack } from '../engine.js'
test('Host material is scoped to one room and games with enough sources', () => {
  const r = { game: 'overclaim', custom: [] }
  const form = {
    subject: 'Business',
    title: 'Is it fair?',
    source0: 'First text',
    source1: 'Second text',
  }
  addMaterial(r, form)
  assert.equal(roomTopics(r).seminar.length, 1)
  assert.equal(roomTopics(r).auction.length, 0)
  assert.equal(roomTopics({ custom: [] }).seminar.length, 0)
  assert.equal(pack('smuggle', r.custom).at(-1)[3], form.source1)
  assert.throws(() => addMaterial(r, form))
})
import { challenge, revision } from '../mechanics.js'
test('Each author receives the right question and exact original draft', () => {
  const order = [2, 0, 1]
  const drafts = order.map((_, i) => ({ line: 'Draft ' + i }))
  const questions = order.map((_, i) => ({
    question: 'Question for ' + challenge(order, drafts, i).author,
  }))
  for (const id of order)
    assert.deepEqual(revision(order, drafts, questions, id), {
      initial: 'Draft ' + id,
      question: 'Question for ' + id,
    })
})
