import test from 'node:test'
import assert from 'node:assert/strict'
import { start, submit, view, active, library } from '../engine.js'
import { begin, next, record } from '../match.js'
function play(r) {
  while (r.stage !== 'end') {
    const seq = r.seq
    for (const i of r.order.filter((i) => active(r, i))) {
      const input = {}
      for (const f of view(r, i).fields)
        input[f.key] =
          f.type === 'checks'
            ? f.options
            : f.options
              ? f.options.at(-1)
              : f.type === 'number'
                ? Math.min(f.max, 4)
                : 'Player ' + i + ' ' + f.key
      submit(r, i, seq, input)
    }
    assert.equal(r.seq, seq + 1)
  }
  record(r)
  assert.throws(() => record(r))
}
for (const g of library)
  test(g.name + ' · full 5-round match, scoring and restart', () => {
    const r = {
      game: g.id,
      players: Array.from({ length: 6 }, (_, i) => ({ name: 'Student ' + i })),
      topic: g.topics.length - 1,
      seq: 0,
      length: 5,
    }
    begin(r)
    assert.equal(new Set(r.schedule).size, 5)
    const seen = new Set()
    for (let k = 1; k <= 5; k++) {
      assert.equal(r.round, k)
      assert.equal(r.topic, r.schedule[k - 1])
      seen.add(r.lead)
      play(r)
      assert.ok(r.fact)
      for (const [j, p] of r.players.entries()) {
        assert.equal(
          r.notes[j].reduce((sum, x) => sum + parseInt(x), 0),
          r.scores[j],
        )
        assert.equal(
          p.total,
          r.summary.reduce((sum, x) => sum + x.scores[j], 0),
        )
      }
      if (k < 5) next(r)
    }
    if (['lexicon', 'diagnosis', 'box'].includes(g.id)) assert.equal(seen.size, 5)
    assert.throws(() => next(r))
    begin(r)
    assert.equal(r.summary.length, 0)
    assert.equal(r.round, 1)
    assert.ok(r.players.every((p) => p.total === 0))
  })
test('A positive bid can use a boost only once and pays its base price', () => {
  const r = { game: 'auction', players: [{}, {}, {}], topic: 0, seq: 0, round: 0 }
  start(r)
  const boost = view(r, 0).fields[1].options
  for (let j = 0; j < 3; j++) submit(r, j, r.seq, { bid: j ? 4 : 3, boost: j ? [] : boost })
  assert.equal(r.money[0], 7)
  assert.equal(view(r, 0).fields.length, 1)
  assert.equal(view(r, 1).fields.length, 2)
})

import { plan, chooseTopic } from '../match.js'
test('The host can select a second topic or swap two later rounds without repeats', () => {
  const r = { game: 'smuggle', topic: 0, length: 3, players: [{}, {}, {}], seq: 0 }
  const original = plan(r)
  chooseTopic(r, 1, original[2])
  assert.deepEqual(plan(r), [0, original[2], original[1]])
  chooseTopic(r, 2, 5)
  assert.throws(() => chooseTopic(r, 1, 0))
  begin(r)
  assert.deepEqual(r.schedule, [0, original[2], 5])
})
