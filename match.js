import { range, shuffle } from './mechanics.js'
import { pack, start } from './engine.js'

// A match keeps its roster and a private role rotation until the last reveal.
export function plan(r) {
  if (r.lineup) return [...r.lineup]
  const topics = pack(r.game, r.custom)
  const order = range(topics.length).map((i) => (i + r.topic) % topics.length)
  const first = topics[r.topic][0]
  return order
    .sort((a, b) => Number(topics[b][0] === first) - Number(topics[a][0] === first))
    .slice(0, r.length)
}
export function begin(r) {
  r.schedule = plan(r)
  r.rotation = shuffle(range(r.players.length))
  r.summary = []
  r.round = 0
  for (const p of r.players) p.total = 0
  start(r)
}
export function record(r) {
  if (r.stage !== 'end' || r.summary.length !== r.round - 1) throw Error('Round is still open.')
  r.players.forEach((p, j) => (p.total += r.scores[j]))
  r.summary.push({ topic: r.data[1], scores: [...r.scores], fact: r.fact })
}
export function next(r) {
  if (r.stage !== 'end' || r.round >= r.length) throw Error('This match has finished.')
  r.topic = r.schedule[r.round]
  start(r)
}

export function chooseTopic(r, index, value) {
  const topics = pack(r.game, r.custom)
  const schedule = plan(r)
  if (
    !Number.isInteger(index) ||
    index < 1 ||
    index >= r.length ||
    !Number.isInteger(value) ||
    !topics[value] ||
    value === r.topic
  )
    throw Error('Choose a different topic.')
  const previous = schedule.indexOf(value)
  if (previous !== -1) schedule[previous] = schedule[index]
  schedule[index] = value
  r.lineup = schedule
}
