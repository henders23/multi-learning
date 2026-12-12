import {
  range,
  shuffle,
  votes,
  tally,
  distribute,
  dealMissions,
  auction,
  challenge,
  revision,
  harvest,
  scorePredictions,
} from './mechanics.js'
import { meta, games } from './catalog.js'
import studies from './content/studies.json' with { type: 'json' }
import terms from './content/terms.json' with { type: 'json' }
import scenarios from './content/scenarios.json' with { type: 'json' }
import { randomInt } from 'node:crypto'

const packs = { ...scenarios, lexicon: terms }
export const pack = (id, custom = []) =>
  packs[id] || [
    ...studies,
    ...custom.filter((row) =>
      id === 'auction' ? row.length === 7 : id === 'seminar' || row.length >= 4,
    ),
  ]
export function addMaterial(r, m) {
  const clean = (v, n) => (typeof v === 'string' && v.trim().length <= n ? v.trim() : '')
  const row = [clean(m.subject, 50), clean(m.title, 160)]
  const extracts = range(5).map((i) => clean(m['source' + i], 450))
  const count = extracts.filter(Boolean).length
  if (!row.every(Boolean) || ![0, 2, 5].includes(count) || extracts.slice(0, count).some((v) => !v))
    throw Error('Add a question and either 0, 2 or 5 sources in order.')
  if (packs[r.game] || count < (r.game === 'seminar' ? 0 : r.game === 'auction' ? 5 : 2))
    throw Error('Please add all required sources for this game.')
  if (r.custom.length >= 12) throw Error('This room already has 12 custom topics.')
  if (
    pack('smuggle')
      .concat(r.custom)
      .some((d) => d[1] === row[1])
  )
    throw Error('That topic already exists. Use a new question.')
  r.custom.push([...row, ...extracts.slice(0, count)])
  r.topic = pack(r.game, r.custom).length - 1
}
export const roomTopics = (r) =>
  Object.fromEntries(
    library
      .filter((g) => !packs[g.id])
      .map((g) => [
        g.id,
        pack(g.id, r.custom)
          .slice(studies.length)
          .map(([subject, title]) => ({ subject, title, custom: true })),
      ]),
  )

export const library = Object.keys(games).map((id) => ({
  ...meta(id),
  topics: pack(id).map(([subject, title]) => ({ subject, title })),
}))
const missions = [
  ['Invite a speaker', 'What do you think about this?'],
  ['Disagree politely', 'I see your point, but…'],
  ['Ask for evidence', 'What makes you think that?'],
  ['Give an example', 'For example, in my experience…'],
  ['Summarise', 'So far, we agree that…'],
  ['Ask for clearer words', 'Could you explain what you mean by…?'],
  ['Add to an idea', 'I’d like to add something to that…'],
  ['Show uncertainty', 'I’m not completely sure, but…'],
  ['Compare two ideas', 'Both ideas involve…, but…'],
  ['Suggest a solution', 'One way to solve this could be…'],
  ['Explore a result', 'What would happen if…?'],
  ['Change your view', 'After hearing that, I now think…'],
]
const formulas = [
  [(x) => x + 4, (x) => 2 * x, (x) => x - 3, (x) => x * 3],
  [(x) => 2 * x + 3, (x) => (x + 3) * 2, (x) => 3 * x - 2, (x) => (x - 2) * 3],
  [(x) => x * x, (x) => x * x + 1, (x) => (x + 1) ** 2, (x) => x * (x + 1)],
]
const text = (key, label, limit = 320) => ({ key, label, type: 'text', limit })
const num = (key, label, min, max) => ({ key, label, type: 'number', min, max })
const pick = (key, label, options, type = 'radio') => ({ key, label, type, options })
const definition = (r, j) => 'Definition ' + (r.order.indexOf(j) + 1) + ' · ' + r.writing[j].line
const toNames = (r, ids) => ids.map((i) => r.players[i].name).join(', ') || 'Nobody'
function step(r, stage) {
  r.stage = stage
  r.seq++
  r.answers = {}
  r.started = Date.now()
}
export function start(r) {
  const ids = range(r.players.length)
  const order = shuffle(ids),
    lead = order[0],
    data = pack(r.game, r.custom)[r.topic]
  Object.assign(r, {
    order,
    lead,
    data,
    report: [],
    scores: ids.map(() => 0),
    turn: 0,
    lines: [],
    history: [],
    chat: [],
    round: r.round + 1,
  })
  if (r.game === 'sabotage') r.spy = randomInt(ids.length)
  if (r.game === 'seminar') {
    r.tasks = dealMissions(ids.length, missions.length, 3)
  }
  if (r.game === 'auction') {
    r.money = ids.map(() => 10)
    r.owned = ids.map(() => [2])
  }
  if (r.game === 'commons') r.stock = 100
  if (r.game === 'diagnosis') {
    r.options = shuffle(data[3])
    r.clues = distribute(data[2], ids.length)
    r.requests = []
  }
  step(r, 'first')
}
export function view(r, i) {
  const { stage: s, game: g, order, lead, data: d, players: P, turn: t } = r
  const others = order.filter((j) => j !== i),
    names = others.map((j) => P[j].name)
  const keeper = i === lead
  const sources = [
    ['Source A', d[2]],
    ['Source B', d[3]],
  ]
  const screen = (
    title,
    help,
    fields = [],
    cards = [],
    button = 'Send answer',
    chat = false,
    minutes = 2,
  ) => ({
    title,
    help,
    fields,
    cards,
    button,
    chat,
    minutes,
    stock: g === 'commons' ? r.stock : undefined,
    progress:
      s !== 'first'
        ? undefined
        : g === 'auction'
          ? [t + 1, 4]
          : g === 'sabotage'
            ? [t + 1, P.length]
            : undefined,
  })
  if (s === 'end') return screen('Round complete', meta(g).discuss, [], r.report, '', true, 0)
  switch (g) {
    case 'smuggle':
      if (s === 'first')
        return screen(
          'Hide one unsupported claim',
          'Use the sources for two sentences. Invent one extra detail that sounds believable. Mark it below in private.',
          [
            ...range(3).map((k) => text('s' + k, 'Sentence ' + (k + 1), 180)),
            pick('fake', 'Which sentence did you invent?', ['1', '2', '3']),
          ],
          sources,
          'Send my sentences',
          false,
          4,
        )
      return screen(
        'Find the hidden claims',
        'Pick the sentence in each text that the sources do not support.',
        others.map((j, k) =>
          pick(
            'p' + j,
            'Text ' + (k + 1),
            range(3).map((a) => a + 1 + '. ' + r.writing[j]['s' + a]),
          ),
        ),
        sources,
        'Check my choices',
      )
    case 'overclaim':
      if (s === 'first')
        return screen(
          'Write a conclusion',
          'Use the findings below. Start with “The results suggest…” or “The study shows…”.',
          [text('line', 'Your conclusion')],
          [
            [
              'Your private role',
              keeper
                ? 'Go too far. Make the results sound slightly more certain or more general than they are.'
                : 'Stay accurate. Say only what the study supports.',
            ],
            ...sources,
          ],
          'Send conclusion',
        )
      return screen(
        'Who went too far?',
        'Ask questions in the room. Choose the writer who made too strong a claim.',
        [pick('vote', 'Your vote', names)],
        [...sources, ...order.map((j) => [P[j].name, r.writing[j].line])],
        'Vote',
        true,
      )
    case 'seminar':
      if (s === 'first')
        return screen(
          'Join the discussion',
          'Discuss the topic aloud or in chat. Tick a task after you do it. Keep listening until the group is ready.',
          [
            pick(
              'done',
              'My private tasks',
              r.tasks[i].map((k) => missions[k].join(' · ')),
              'checks',
            ),
          ],
          [],
          'Finish discussion',
          true,
          5,
        )
      return screen(
        'What did you hear?',
        'Choose a task you heard each person complete. You can skip a person if you are unsure.',
        others.map((j) =>
          pick('p' + j, P[j].name, [...missions.map((m) => m[0]), 'I’m not sure'], 'select'),
        ),
        [],
        'Confirm tasks',
      )
    case 'sabotage': {
      const lines = r.lines.map((l, k) => ['Sentence ' + (k + 1), l])
      if (s === 'first')
        return screen(
          order[t] === i ? 'Add your sentence' : P[order[t]].name + ' is writing…',
          'Build one argument in order. ' +
            (t ? 'Connect your sentence to the last one.' : 'Start by answering the question.'),
          order[t] === i ? [text('line', 'Your sentence', 220)] : [],
          [
            [
              'Your private role',
              i === r.spy
                ? 'Weaken the argument in a subtle way. Try a weak reason or an unfair comparison.'
                : 'Make the argument stronger. Give a clear reason or example.',
            ],
            ...sources,
            ...lines,
          ],
          'Add sentence',
          true,
          1,
        )
      return screen(
        'Find the weak link',
        'Discuss the reasoning, then pick the sentence you think was added to weaken it.',
        [
          pick(
            'vote',
            'Which sentence?',
            order.flatMap((j, k) => (j === i ? [] : ['Sentence ' + (k + 1)])),
          ),
        ],
        lines,
        'Vote',
        true,
      )
    }
    case 'lexicon':
      if (s === 'first')
        return screen(
          'What does this word mean?',
          keeper
            ? 'You have the real definition. Read it and think of an example for later.'
            : 'Write a short, believable meaning. Try to win votes.',
          keeper ? [] : [text('line', 'Your invented definition', 170)],
          keeper ? [['Real definition', d[2]]] : [],
          keeper ? 'I’m ready' : 'Send definition',
        )
      return screen(
        'Find the real definition',
        keeper
          ? 'You know the answer. Let others guess while you prepare an example.'
          : 'Choose the real meaning from the list.',
        keeper
          ? []
          : [
              pick(
                'vote',
                d[1],
                others.map((j) => definition(r, j)),
              ),
            ],
        keeper ? order.map((j) => ['Definition', r.writing[j].line]) : [],
        'Vote',
      )
    case 'box': {
      const rules = d[2],
        examples = r.history
      if (s === 'first')
        return screen(
          keeper ? 'Choose a hidden rule' : 'The rule keeper is choosing',
          keeper
            ? 'Others will test your rule. Keep it secret.'
            : 'Think of numbers that will help you test different rules.',
          keeper ? [pick('rule', 'Your secret rule', rules)] : [],
          [['Rule keeper', P[lead].name]],
          'Use this rule',
        )
      if (s === 'test')
        return screen(
          'Test ' + (t + 1) + ' of 2',
          keeper
            ? 'Watch the tests. Keep your rule secret.'
            : 'Choose a whole number from 0 to 12. Compare results together.',
          keeper ? [] : [num('x', 'Number to test', 0, 12)],
          [...examples, ...(keeper ? [['Your rule', r.rule]] : [['Possible rules', rules.join('\n')]])],
          'Test number',
          true,
          1,
        )
      return screen(
        'Predict the result',
        keeper
          ? 'Which wrong rule will get the most guesses?'
          : 'Use the tests to work out the rule. Predict the output for 13.',
        keeper
          ? [
              pick(
                'guess',
                'Predict a wrong choice',
                rules.filter((x) => x !== r.rule),
              ),
            ]
          : [pick('rule', 'Which rule?', rules), num('result', 'Output for 13', -1000, 1000)],
        examples,
        'Lock prediction',
      )
    }
    case 'auction': {
      const owned = r.owned[i].map((k) => ['Source ' + (k - 1), d[k]])
      if (s === 'first')
        return screen(
          'Auction ' + (t + 1) + ' of 4',
          'You have ' + r.money[i] + ' credits. The highest bid buys this source. Bid 0 to pass.',
          [num('bid', 'My secret bid', 0, r.money[i])],
          [['For sale · Source ' + (t + 2), d[3 + t]], ...r.history, ...owned],
          'Place bid',
          false,
          1,
        )
      if (s === 'write')
        return screen(
          'Make your case',
          'Use only your sources. Include their numbers and explain how they support your view.',
          [text('line', 'Your argument', 550)],
          owned,
          'Submit argument',
          false,
          3,
        )
      if (s === 'challenge') {
        const { author, draft } = challenge(order, r.drafts, i)
        return screen(
          'Ask the writer a question',
          'Find a point that needs more support. Ask a useful question, such as “How does your source show this?”',
          [text('question', 'Your question', 200)],
          [
            ['A classmate’s argument', draft],
            ...r.owned[author].map((k) => ['Source ' + (k - 1), d[k]]),
          ],
          'Send question',
        )
      }
      if (s === 'revise') {
        const { initial, question } = revision(order, r.drafts, r.questions, i)
        return screen(
          'Improve your answer',
          'Use the question to make your argument clearer. You can keep parts that already work.',
          [{ ...text('line', 'Your final argument', 550), initial }],
          [['Your reader asks', question], ...owned],
          'Send final argument',
        )
      }
      return screen(
        'Judge the arguments',
        'Who made the best use of their evidence?',
        [
          pick(
            'vote',
            'My vote',
            others.map((j) => 'Writer ' + (order.indexOf(j) + 1)),
          ),
        ],
        order.map((j, k) => [
          'Writer ' + (k + 1),
          r.writing[j].line +
            '\n\n' +
            r.owned[j].map((a) => 'Source ' + (a - 1) + ': ' + d[a]).join('\n'),
        ]),
        'Vote',
      )
    }
    case 'commons':
      return screen(
        'Season ' + (t + 1) + ' of 5',
        'Discuss a fair catch before you choose. After fishing, the remaining fish grow by ' +
          d[2] +
          '%. The lake holds up to 100 fish.',
        [num('catch', 'My catch (0–' + Math.min(r.stock, d[3]) + ')', 0, Math.min(r.stock, d[3]))],
        [
          ['Fish in the lake', r.stock + ' / 100 · Team target: 80 or more at the end'],
          ...r.history.slice(-1),
        ],
        'Choose catch',
        true,
        1,
      )
    case 'bias':
      return screen(
        s === 'first' ? 'Make a private choice' : 'Would you decide differently?',
        s === 'first'
          ? 'Read the situation. Keep it private until the reveal.'
          : 'Discuss your reasons without reading the question aloud. Then choose again.',
        [pick('choice', d[4], ['Yes', 'No', 'Unsure'])],
        [
          ['Your situation', d[2 + (order.indexOf(i) % 2)]],
          ...(s === 'first' ? [] : [['Your first choice', r.first[i].choice]]),
        ],
        'Save choice',
        s !== 'first',
      )
    case 'diagnosis': {
      const cards = [['Study only · fictional case', r.clues[i].join('\n')]]
      if (s === 'first')
        return screen(
          'Request one more clue',
          'Choose a classmate. You will receive one of their clues after everyone chooses.',
          [pick('ask', 'Request from', names)],
          cards,
          'Request clue',
          false,
          1,
        )
      if (s === 'think')
        return screen(
          'Compare the clues',
          'Share your evidence. Choose your own first answer.',
          [
            pick('guess', 'Most likely diagnosis', r.options),
            text('why', 'Which clue helped you?', 180),
          ],
          [...cards, ['From ' + r.requests[i].ask, r.extra[i]]],
          'Send first answer',
          true,
        )
      const captain = lead === i
      return screen(
        'Agree on a diagnosis',
        'Discuss the first answers. ' + P[lead].name + ' sends the final choice for the team.',
        captain ? [pick('team', 'Team answer', r.options)] : [],
        order.map((j) => [P[j].name + ' · ' + r.first[j].guess, r.first[j].why]),
        'Send team answer',
        true,
      )
    }
  }
}
export function active(r, i) {
  if (['lobby', 'end'].includes(r.stage)) return false
  if (r.game === 'sabotage' && r.stage === 'first') return i === r.order[r.turn]
  if (r.game === 'lexicon' && r.stage === 'vote') return i !== r.lead
  if (r.game === 'box' && r.stage !== 'predict') return r.stage === 'first' ? i === r.lead : i !== r.lead
  if (r.game === 'diagnosis' && r.stage === 'team') return i === r.lead
  return true
}
export function submit(r, i, seq, answers) {
  if (seq !== r.seq || !active(r, i) || r.answers[i]) throw Error('This step has closed.')
  const a = {}
  for (const f of view(r, i).fields) {
    const v = answers?.[f.key]
    if (f.type === 'checks') {
      if (!Array.isArray(v) || v.length > 3 || !v.every((x) => f.options.includes(x)))
        throw Error('Check your tasks.')
      a[f.key] = v
    } else if (f.type === 'number') {
      if (!Number.isInteger(v) || v < f.min || v > f.max)
        throw Error('Enter a whole number from ' + f.min + ' to ' + f.max + '.')
      a[f.key] = v
    } else {
      if (
        typeof v !== 'string' ||
        (f.options ? !f.options.includes(v) : !v.trim() || v.length > f.limit)
      )
        throw Error('Please complete each part.')
      a[f.key] = v.trim()
    }
  }
  r.answers[i] = a
  if (r.order.every((j) => !active(r, j) || r.answers[j])) advance(r)
}
function advance(r) {
  const {
    order: ids,
    lead: L,
    stage: s,
    game: g,
    data: d,
    players: P,
    answers: A,
    scores: S,
    report: R,
    turn: t,
  } = r
  const name = (i) => P[i].name
  const add = (title, body) => R.push([title, body])
  const go = (stage) => step(r, stage)
  const list = (fn) => P.map((_, j) => name(j) + ' · ' + fn(j)).join('\n')
  switch (g) {
    case 'smuggle':
    case 'overclaim':
    case 'lexicon':
    case 'auction': {
      if (g === 'auction' && s === 'first') {
        const { highest, winner: w, tied } = auction(r, 'bid', 3 + t)
        r.history.push([
          'Source ' + (t + 2),
          highest
            ? name(w) + ' won for ' + highest + ' credits' + (tied ? ' (tie broken at random)' : '')
            : 'No bids',
        ])
        return go(++r.turn < 4 ? 'first' : 'write')
      }
      if (g === 'auction' && s === 'write') {
        r.drafts = A
        return go('challenge')
      }
      if (g === 'auction' && s === 'challenge') {
        r.questions = A
        return go('revise')
      }
      if (s !== 'vote') {
        if (g === 'lexicon') A[L].line = d[2]
        r.writing = A
        r.order = shuffle(ids)
        return go('vote')
      }
      if (g === 'auction') R.push(...r.history)
      if (g === 'overclaim') add('The writer who went too far', name(L))
      if (g === 'lexicon') add('Real meaning · ' + name(L), definition(r, L))
      for (const j of ids) {
        const w = r.writing[j]
        if (g === 'smuggle') {
          const found = ids.filter((i) => i !== j && A[i]['p' + j].startsWith(w.fake + '.'))
          for (const i of found) S[i] += 2
          S[j] += ids.length - 1 - found.length
          add(
            name(j) + ' · Sentence ' + w.fake + ' was invented',
            range(3)
              .map((k) => k + 1 + '. ' + w['s' + k] + (k + 1 === Number(w.fake) ? ' (invented)' : ''))
              .join('\n') +
              '\nFound by ' +
              toNames(r, found),
          )
        } else if (g === 'overclaim') {
          if (j !== L) {
            if (A[j].vote === name(L)) S[j] += 2
            else S[L]++
          }
          add(name(j) + ' · ' + tally(r, 'vote', name(j)) + ' votes', w.line)
        } else if (g === 'lexicon') {
          const count = tally(r, 'vote', definition(r, j))
          if (j !== L && A[j].vote === definition(r, L)) S[j] += 2
          S[j] += count
          add(name(j) + ' · ' + count + ' votes', definition(r, j))
        } else {
          S[j] = 2 * tally(r, 'vote', 'Writer ' + (ids.indexOf(j) + 1))
          add(name(j) + ' · ' + S[j] / 2 + ' votes', w.line)
        }
      }
      if (['overclaim', 'smuggle'].includes(g)) add('Check the evidence', d[2] + '\n' + d[3])
      break
    }
    case 'seminar':
      if (s === 'first') {
        r.first = A
        return go('confirm')
      }
      for (const j of ids) {
        const lines = r.tasks[j].map((k) => {
          const m = missions[k][0],
            done = r.first[j].done.includes(missions[k].join(' · '))
          const heard = votes(r, 'p' + j, m)
          if (done && heard.length) S[j]++
          heard.forEach((i) => S[i]++)
          return m + (done ? ' ✓' : '') + ' — recognised by ' + toNames(r, heard)
        })
        add(name(j) + ' · tasks marked ✓ were completed', lines.join('\n'))
      }
      break
    case 'sabotage':
      if (s === 'first') {
        r.lines.push(A[ids[t]].line)
        return go(++r.turn < ids.length ? 'first' : 'vote')
      }
      ids.forEach((j, k) => {
        if (j !== r.spy) {
          if (A[j].vote === 'Sentence ' + (ids.indexOf(r.spy) + 1)) S[j] += 2
          else S[r.spy]++
        }
        add(
          k + 1 + '. ' + name(j) + (j === r.spy ? ' · secret saboteur' : ''),
          r.lines[k] + '\n' + tally(r, 'vote', 'Sentence ' + (k + 1)) + ' votes',
        )
      })
      break
    case 'box': {
      if (s === 'first') {
        r.rule = A[L].rule
        return go('test')
      }
      const fn = formulas[r.topic][d[2].indexOf(r.rule)]
      if (s === 'test') {
        r.history.push([
          'Test ' + (t + 1),
          ids
            .filter((j) => j !== L)
            .map((j) => name(j) + ' tested ' + A[j].x + ' → ' + fn(A[j].x))
            .join('\n'),
        ])
        return go(++r.turn < 2 ? 'test' : 'predict')
      }
      add(r.rule, '13 → ' + fn(13))
      r.scores = scorePredictions(ids, A, L, r.rule, fn(13))
      add(
        'Predictions',
        list((j) => {
          if (j === L) return 'Expected mistake: ' + A[L].guess
          return A[j].rule + ' → ' + A[j].result
        }),
      )
      R.push(...r.history)
      break
    }
    case 'commons': {
      const old = r.stock
      const { caught, remaining, stock } = harvest(
        P.map((_, j) => A[j].catch),
        old,
        d[2],
        100,
      )
      r.stock = stock
      caught.forEach((n, j) => (S[j] += n))
      r.history.push([
        'Season ' + (t + 1) + ' · ' + old + ' → ' + r.stock + ' fish',
        list((j) => caught[j] + ' caught') + '\n' + remaining + ' left before growth.',
      ])
      if (++r.turn < 5 && r.stock) return go('first')
      add(
        r.stock >= 80 ? 'Team target reached' : 'Team target missed',
        r.stock + ' fish left. You caught ' + S.reduce((a, b) => a + b, 0) + ' as a group.',
      )
      R.push(...r.history)
      break
    }
    case 'bias':
      if (s === 'first') {
        r.first = A
        return go('again')
      }
      add(d[5], d[6] + ' A small group cannot show that wording caused any change.')
      for (const k of [0, 1])
        add(
          'Version ' + (k + 1),
          d[2 + k] +
            '\n' +
            ids
              .filter((_, i) => i % 2 === k)
              .map((j) => name(j) + ' · ' + r.first[j].choice + ' → ' + A[j].choice)
              .join('\n'),
        )
      break
    case 'diagnosis':
      if (s === 'first') {
        r.requests = A
        r.extra = P.map((_, j) => shuffle(r.clues[P.findIndex((p) => p.name === A[j].ask)])[0])
        return go('think')
      }
      if (s === 'think') {
        r.first = A
        return go('team')
      }
      add('Case answer · ' + d[3][0], d[4])
      add(
        'Team choice · ' + A[L].team,
        list((j) => r.first[j].guess),
      )
      add('All clues', d[2].join('\n'))
      ids.forEach(
        (j) => (S[j] = Number(r.first[j].guess === d[3][0]) + 2 * Number(A[L].team === d[3][0])),
      )
      break
  }
  go('end')
}
