import test from 'node:test'
import assert from 'node:assert/strict'
import { group, advance, role, submit, sizes, sample, settle, done } from '../apps/economics/engine.js'
import { courses, model, outlook } from '../apps/economics/public/course.js'

const seats = (n) => Array.from({ length: n }, (_, i) => ({ name: 'Analyst ' + i }))
test('Balanced class boundaries for every supported class size', () => {
  for (const cap of [5, 8, 10, 15, 20]) {
    for (let n = 3; n <= 200; n++) {
      const a = sizes(n, cap)
      assert.equal(
        a.reduce((x, y) => x + y),
        n,
      )
      assert.ok(Math.min(...a) >= 3 && Math.max(...a) <= cap && Math.max(...a) - Math.min(...a) <= 1)
    }
    for (const n of [2, 201]) assert.throws(() => sizes(n, cap))
  }
})
for (const c of courses)
  test(c.name + ' · complete every case at all 18 group sizes', () => {
    for (let n = 3; n <= 20; n++)
      for (let k = 0; k < c.cases.length; k++) {
        const g = group(c.id, k, seats(n), 'Year 4')
        assert.throws(() => advance(g))
        if (c.id === 'observatory')
          assert.equal(new Set(g.people.flatMap((_, i) => role(g, i).keys)).size, 5)
        while (g.phase !== 3) {
          for (let i = 0; i < n; i++) submit(g, i, sample(g, i))
          assert.equal(done(g), n)
          advance(g, { memo: 'Our decision uses evidence from two analysts.', tie: 1 })
        }
        if (c.id === 'market') assert.equal(g.rounds.length, 3)
        if (c.id === 'observatory') assert.equal(g.history.length, 1)
        assert.equal(Object.keys(g.answers).length, n)
      }
  })
test('Trading rules · best price, one trade, tax and private limits', () => {
  const g = group('market', 0, seats(6))
  assert.throws(() => submit(g, 0, { price: 40 }))
  assert.throws(() => submit(g, 1, { price: 1 }))
  submit(g, 1, { price: 23 })
  submit(g, 3, { price: 22 })
  submit(g, 0, { price: 27 })
  assert.deepEqual(g.trades, [{ b: 0, s: 3, price: 22 }])
  assert.throws(() => submit(g, 0, { price: 25 }))
  const result = settle(g)
  assert.equal(result.total, g.cards[0].value - g.cards[3].value)
  assert.ok(result.high >= result.low)
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 6; j++) if (!g.acted[j]) submit(g, j, { pass: true })
    advance(g)
  }
  assert.equal(g.cards[0].limit, 42)
  assert.equal(g.cards[1].limit, 16)
  submit(g, 0, { price: 22 })
  submit(g, 1, { price: 20 })
  assert.equal(settle(g).total, 32)
  assert.equal(settle(g).revenue, 6)
})
test('Curve and policy calculations', () => {
  assert.equal(model(0, false, 16).q, 12)
  assert.equal(model(0, true, 16).q, 10)
  assert.equal(model(0, true, 12).q, 8)
  assert.equal(model(1, false, 12).q, 6)
  assert.equal(model(1, true, 12).q, 12)
  assert.equal(model(1, false, 23).q, 12)
  assert.ok(outlook(0, 0).infl > outlook(0, 2).infl)
})
test('Roles, authentic quotations, peer accountability and ties', () => {
  const g = group('econ-circles', 0, seats(3))
  assert.throws(() => submit(g, 0, { p: 1, quote: 'made up quotation', text: 'not in the case' }))
  g.people.forEach((_, i) => submit(g, i, sample(g, i)))
  advance(g)
  assert.throws(() => submit(g, 0, { peer: 0, choice: 0, text: 'My own idea' }))
  g.people.forEach((_, i) => submit(g, i, { ...sample(g, i), choice: i }))
  assert.throws(() => advance(g))
  advance(g, { tie: 1 })
  submit(g, 0, sample(g, 0))
  assert.throws(() => submit(g, 0, sample(g, 0)))
})
