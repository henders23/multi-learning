// Room-independent operations. Player IDs are indices valid for one round.
import { randomInt } from 'node:crypto'
export const range = (n) => Array.from({ length: n }, (_, i) => i)
export function shuffle(items) {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// Hidden roles and information gaps
export function dealMissions(count, deckSize, perPlayer) {
  const deck = shuffle(range(deckSize))
  return range(count).map((i) => range(perPlayer).map((k) => deck[(perPlayer * i + k) % deckSize]))
}
export const distribute = (items, count) =>
  range(count).map((i) => items.filter((_, k) => k % count === i))

// Bluff and vote
export const votes = (r, k, v) => r.order.filter((i) => r.answers[i]?.[k] === v)
export const tally = (r, k, v) => votes(r, k, v).length

// Debate and revision. Pair people in a ring so each draft has exactly one reader.
export function peer(order, i, direction = 1) {
  return order[(order.indexOf(i) + direction + order.length) % order.length]
}
export function challenge(order, drafts, i) {
  const author = peer(order, i)
  return { author, draft: drafts[author].line }
}
export function revision(order, drafts, questions, i) {
  return { initial: drafts[i].line, question: questions[peer(order, i, -1)].question }
}

// Sealed bids. Each winning bid buys a single resource.
export function auction(r, key, resource, payment = key) {
  const highest = Math.max(...r.order.map((j) => r.answers[j][key]))
  const winners = shuffle(votes(r, key, highest))
  const winner = winners[0]
  if (highest) {
    r.owned[winner].push(resource)
    r.money[winner] -= r.answers[winner][payment]
  }
  return { highest, winner, tied: winners.length > 1 }
}

// Shared resource simulation. Allocate any rounding remainder once per eligible player.
export function harvest(requests, stock, rate, capacity) {
  const sum = (a) => a.reduce((v, n) => v + n, 0)
  const total = sum(requests)
  const caught = requests.map((n) => (total > stock ? Math.floor((n * stock) / total) : n))
  let left = Math.min(total, stock) - sum(caught)
  for (const j of shuffle(range(requests.length)))
    if (left && caught[j] < requests[j]) {
      caught[j]++
      left--
    }
  const remaining = Math.max(0, stock - total)
  return { caught, remaining, stock: Math.min(capacity, Math.round(remaining * (1 + rate / 100))) }
}

// Prediction scoring
export function scorePredictions(ids, answers, keeper, rule, result) {
  const scores = ids.map(() => 0)
  for (const j of ids)
    if (j !== keeper) {
      const correct = answers[j].result === result
      scores[j] = (answers[j].rule === rule ? 2 : 0) + (correct ? 2 : 0)
      scores[keeper] += Number(correct) + Number(answers[j].rule === answers[keeper].guess)
    }
  return scores
}
