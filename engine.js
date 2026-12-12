import {
  range,
  shuffle,
  votes,
  tally,
  distribute,
  dealMissions,
  auction,
  peer,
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
  [(x) => x % 3, (x) => x % 4, (x) => (x * x) % 10, (x) => (2 * x) % 10],
  [
    (x) => Math.abs(x - 5),
    (x) => Math.abs(x - 8),
    (x) => 2 * Math.abs(x - 4),
    (x) => Math.abs(x - 3) + 1,
  ],
]
const text = (key, label, limit = 320) => ({ key, label, type: 'text', limit })
const num = (key, label, min, max) => ({ key, label, type: 'number', min, max })
const pick = (key, label, options, type = 'radio') => ({ key, label, type, options })
const definition = (r, j) => 'Definition ' + (r.order.indexOf(j) + 1) + ' · ' + r.writing[j].line
const toNames = (r, ids) => ids.map((i) => r.players[i].name).join(', ') || 'Nobody'
const tricks = ['Claim a cause', 'Apply it to everyone', 'Claim it always happens']
const advice = [
  'Turn a link into proof of a cause.',
  'Extend the finding to a much bigger group.',
  'Make a limited finding sound true at all times.',
]
const files = ['Follow-up A', 'Follow-up B', 'Follow-up C']
const biasNames = [
  'Framing',
  'Order effect',
  'Social influence',
  'Default effect',
  'Anchoring',
  'Sunk cost',
  'Availability',
]
const effects = biasNames.map(
  (name, k) =>
    name +
    ' · ' +
    [
      'gain or loss',
      'what comes first',
      'what others choose',
      'the starting option',
      'a reference number',
      'money already spent',
      'a memorable story',
    ][k],
)
const tallyFrom = (answers, key, value) => Object.values(answers).filter((a) => a[key] === value).length
const entry = (order, j) => 'Entry ' + (order.indexOf(j) + 1)
const phases = {
  smuggle: { first: 'Write', vote: 'Detect', explain: 'Explain', review: 'Review' },
  overclaim: { first: 'Write', question: 'Question', defend: 'Defend', vote: 'Vote' },
  seminar: { first: 'Open', talk: 'Discuss', confirm: 'Recognise' },
  sabotage: { first: 'Build', vote: 'Detect', repair: 'Repair', jury: 'Vote' },
  lexicon: { first: 'Define', vote: 'Guess', apply: 'Apply' },
  box: { first: 'Set rule', test: 'Test', predict: 'Predict' },
  auction: { first: 'Bid', write: 'Write', challenge: 'Question', revise: 'Revise', vote: 'Judge' },
  commons: { first: 'Agree', fish: 'Fish', pact: 'Renegotiate' },
  bias: { first: 'Choose', again: 'Discuss', identify: 'Compare', jury: 'Vote' },
  diagnosis: {
    first: 'Request',
    think: 'Diagnose',
    check: 'Investigate',
    analyse: 'Compare',
    team: 'Decide',
  },
}
function growth(r) {
  const events = [
    [5, 'A cold spell'],
    [0, 'Drought'],
    [15, 'Low rainfall'],
    [0, 'Dry summer'],
    [40, 'Warm water'],
  ]
  return r.turn === 2 ? events[r.topic] : [r.data[2], 'Normal conditions']
}
function board(r, i) {
  const { game: g, stage: s, play: b, turn: t, players: P } = r
  if (g === 'commons')
    return { seasons: b.seasons, limit: b.limit, rate: growth(r)[0], max: r.data[3], stock: r.stock }
  if (g === 'box') return { points: b.points, target: b.target }
  if (g === 'auction')
    return { credits: r.money[i], boost: b.boost[i], owned: r.owned[i].length, lot: Math.min(4, t + 1) }
  if (g === 'sabotage')
    return {
      count: r.lines.length,
      weak: ['repair', 'jury', 'end'].includes(s) ? r.order.indexOf(r.spy) : -1,
      lines: r.lines,
    }
  if (g === 'bias' && ['jury', 'identify', 'end'].includes(s))
    return { yes: [r.first, r.second].map((a) => tallyFrom(a, 'choice', 'Yes')) }
  if (g === 'diagnosis')
    return {
      clues: r.clues[i].length,
      files: ['analyse', 'team', 'end'].includes(s) ? b.tests.length : 0,
    }
  return {}
}

function step(r, stage) {
  r.stage = stage
  r.seq++
  r.answers = {}
  r.started = Date.now()
}
export function start(r) {
  const ids = range(r.players.length)
  const order = shuffle(ids),
    lead = ['overclaim', 'sabotage'].includes(r.game)
      ? randomInt(ids.length)
      : (r.rotation?.[r.round % ids.length] ?? order[0]),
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
  r.spy = lead
  r.fact = ''
  r.notes = ids.map(() => [])
  r.play = {
    points: [],
    seasons: [],
    boost: ids.map(() => true),
    usage: shuffle(data.slice(3, 5)),
    target: randomInt(13, 22),
  }

  if (r.game === 'overclaim') r.play.trick = tricks[randomInt(tricks.length)]
  if (r.game === 'diagnosis') {
    r.play.tests = shuffle(range(3))
    r.play.fileMap = shuffle(range(3))
  }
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
  const { stage: s, game: g, order, lead, data: d, players: P, turn: t, play: b } = r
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
    board: board(r, i),
    steps: g === 'commons' ? ['Agree', 'Fish', 'Renegotiate', 'Finish'] : Object.values(phases[g]),
    step: g === 'commons' && t >= 2 && s === 'fish' ? 3 : Object.keys(phases[g]).indexOf(s),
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
  if (s === 'end')
    return { ...screen('Round complete', meta(g).discuss, [], r.report, '', true, 0), notes: r.notes[i] }
  const draft = (j) => r.writing[j].line
  const taskList = r.game === 'seminar' ? r.tasks[i].map((k) => missions[k].join(' · ')) : []
  const target = peer(order, i)
  const ballots = (label, body, caption = 'Option') =>
    screen(
      label,
      'Read every entry. Choose the best one using the question below.',
      [
        pick(
          'vote',
          caption,
          others.map((j) => entry(order, j)),
        ),
      ],
      order.map((j) => [entry(order, j) + (j === i ? ' · yours' : ''), body(j)]),
      'Vote',
    )
  const lineCards = r.lines.map((l, k) => ['Sentence ' + (k + 1), l])
  switch (g) {
    case 'smuggle':
      if (s === 'first')
        return screen(
          'Hide one invented detail',
          'Write two sentences supported by the sources. Add one believable invention. Mark it secretly.',
          [
            ...range(3).map((k) => text('s' + k, 'Sentence ' + (k + 1), 180)),
            pick('fake', 'Which one did you invent?', ['1', '2', '3']),
          ],
          sources,
          'Seal my text',
          false,
          4,
        )
      if (s === 'vote')
        return screen(
          'Inspect the texts',
          'Choose one unsupported sentence in each text. Read both sources carefully.',
          others.map((j, k) =>
            pick(
              'p' + j,
              'Text ' + (k + 1),
              range(3).map((a) => a + 1 + '. ' + r.writing[j]['s' + a]),
            ),
          ),
          sources,
          'Lock my choices',
        )
      if (s === 'explain')
        return screen(
          'Make your case',
          'Explain why this sentence goes beyond the sources. Name what is missing or different.',
          [text('why', 'The source says … but this sentence …', 240)],
          [['Your choice', r.ballots[i]['p' + target]], ...sources],
          'Send to the writer',
        )
      return screen(
        'Review a reader’s reasons',
        'Compare the reader’s explanation with the detail you invented. Award a point if they explain the difference accurately.',
        [pick('credit', 'Does the explanation fit the evidence?', ['Yes', 'No'])],
        [
          ['Your invented sentence', r.writing[i]['s' + (r.writing[i].fake - 1)]],
          ['The reader chose', r.ballots[peer(order, i, -1)]['p' + i]],
          ['Their reason', r.explanations[peer(order, i, -1)].why],
          ...sources,
        ],
        'Finish review',
      )
    case 'overclaim':
      if (s === 'first')
        return screen(
          'Write a conclusion',
          'Use the findings to write one conclusion. Start with “The results suggest…” or “The study shows…”.',
          [text('line', 'Your conclusion')],
          [
            [
              'Your private role',
              keeper
                ? 'Go too far. Your secret tactic is “' +
                  b.trick +
                  '”. ' +
                  advice[tricks.indexOf(b.trick)]
                : 'Stay accurate. Keep the conclusion within the limits of this study.',
            ],
            ...sources,
          ],
          'Send conclusion',
        )
      if (s === 'question')
        return screen(
          'Question a conclusion',
          'Ask how the writer knows this. Focus on the strength of the evidence.',
          [text('question', 'What supports the claim that…?', 180)],
          [['A classmate wrote', draft(target)], ...sources],
          'Ask writer',
        )
      if (s === 'defend')
        return screen(
          'Defend your conclusion',
          'Reply to your reader. Keep playing your private role.',
          [text('reply', 'My evidence is…', 220)],
          [
            ['Your conclusion', draft(i)],
            ['A reader asks', r.questions[peer(order, i, -1)].question],
            ...sources,
          ],
          'Send defence',
        )
      return screen(
        'Who went too far?',
        keeper
          ? 'Cast a cover vote. Only missed votes from the other players score for you.'
          : 'Look for the writer who made the claim too strong. Identify the tactic for a bonus.',
        [pick('vote', 'Your vote', names), pick('trick', 'Which tactic?', tricks)],
        [
          ...order.map((j) => [
            P[j].name,
            draft(j) +
              '\n\nQuestion · ' +
              r.questions[peer(order, j, -1)].question +
              '\nReply · ' +
              r.replies[j].reply,
          ]),
          ...sources,
        ],
        'Vote',
        true,
      )
    case 'seminar':
      if (s === 'first')
        return screen(
          'Open the discussion',
          'Give your own view in one sentence. Your three tasks stay secret. Use them in the next step.',
          [text('line', 'My starting view', 180)],
          taskList.map((x, k) => ['Task ' + (k + 1), x]),
          'Share view',
        )
      if (s === 'talk')
        return screen(
          'Complete your missions',
          'Talk aloud or use chat. Respond to one of the opening views. Tick tasks after you do them.',
          [
            pick('done', 'Private tasks', taskList, 'checks'),
            text('line', 'Summarise the group’s main agreement or disagreement', 220),
          ],
          order.map((j) => [P[j].name, r.openings[j].line]),
          'Finish speaking',
          true,
          5,
        )
      return screen(
        'What did you hear?',
        'Recognise a task for each classmate. Then vote for the summary that best represents the group.',
        [
          ...others.map((j) =>
            pick('p' + j, P[j].name, [...missions.map((m) => m[0]), 'I’m not sure'], 'select'),
          ),
          pick('vote', 'Most accurate summary', names),
        ],
        order.map((j) => [P[j].name, r.first[j].line]),
        'Confirm and vote',
      )
    case 'sabotage':
      if (s === 'first')
        return screen(
          order[t] === i ? 'Add a link' : P[order[t]].name + ' is writing…',
          t
            ? 'Connect the next sentence to the argument.'
            : 'Begin with a clear answer to the question.',
          order[t] === i ? [text('line', 'Your sentence', 220)] : [],
          [
            [
              'Your private role',
              i === r.spy
                ? 'Saboteur. Add one weak reason, unfair comparison or unsupported link. Avoid detection.'
                : 'Builder. Make the reasoning stronger with a clear example or reason.',
            ],
            ...lineCards,
            ...sources,
          ],
          'Add sentence',
          true,
          1,
        )
      if (s === 'vote')
        return screen(
          'Spot the weak link',
          'Discuss the chain and identify the sentence that weakens the argument.',
          [
            pick(
              'vote',
              'Which sentence?',
              order.flatMap((j, k) => (j === i ? [] : ['Sentence ' + (k + 1)])),
            ),
          ],
          lineCards,
          'Vote',
          true,
        )
      if (s === 'jury')
        return {
          ...ballots(
            'Choose a repair',
            (j) => r.repairs[j].line,
            'Which replacement gives the best support?',
          ),
          cards: [
            [
              'Argument to repair',
              r.lines.map((x, k) => (order[k] === r.spy ? '[REPLACE HERE]' : x)).join(' '),
            ],
            ...order.map((j) => [entry(order, j) + (i === j ? ' · yours' : ''), r.repairs[j].line]),
          ],
        }
      if (s === 'repair')
        return screen(
          'Repair sentence ' + (order.indexOf(r.spy) + 1),
          'The weak sentence is marked. Replace it so the argument flows and stays close to the evidence.',
          [text('line', 'My replacement', 220)],
          [
            ...lineCards.map(([title, line], k) => [
              title + (order[k] === r.spy ? ' · replace this' : ''),
              line,
            ]),
            ...sources,
          ],
          'Submit repair',
        )
      throw Error('Unknown repair step.')
    case 'lexicon':
      if (s === 'first')
        return screen(
          'Build a dictionary entry',
          keeper
            ? 'You have the real definition. Write an example using this word. It will appear after the vote.'
            : 'Invent a short definition that could fool a reader. Include the kind of information you would expect in a dictionary.',
          keeper
            ? [text('example', 'An example sentence', 200)]
            : [text('line', 'Your invented definition', 170)],
          keeper
            ? [['Real definition', d[2]]]
            : [
                ['Word to define', d[1]],
                ['Field', d[0]],
              ],
          keeper ? 'Save example' : 'Submit definition',
        )
      if (s === 'vote')
        return screen(
          keeper ? 'Predict the best bluff' : 'Find the real definition',
          keeper
            ? 'Which invented meaning will attract a vote?'
            : 'You cannot vote for your own definition.',
          [
            pick(
              'vote',
              keeper ? 'Choose a bluff' : d[1],
              others.map((j) => definition(r, j)),
            ),
          ],
          [
            ['Word', d[1]],
            ['Subject', d[0]],
          ],
          'Lock prediction',
        )
      return screen(
        'Apply the word',
        'Read the real meaning. Pick the example that fits it.',
        [pick('use', 'Which situation illustrates ' + d[1].toLowerCase() + '?', b.usage)],
        [
          ['Correct meaning', d[2]],
          ['Class example · check this together', r.writing[lead].example],
        ],
        'Check usage',
        true,
      )
    case 'box': {
      const rules = d[2]
      if (s === 'first')
        return screen(
          keeper ? 'Set the secret rule' : 'Waiting for ' + P[lead].name,
          keeper
            ? 'Choose the rule for this round. The others will test it.'
            : 'Look for numbers that would give different results under these rules.',
          keeper ? [pick('rule', 'Your rule', rules)] : [],
          [
            ['Rule keeper', P[lead].name],
            ['Possible rules', rules.join('\n')],
          ],
          'Set rule',
        )
      if (s === 'test')
        return screen(
          'Experiment ' + (t + 1) + ' of 2',
          keeper
            ? 'Predict which input a classmate will try. Keep the rule secret.'
            : 'Choose a test number. Predict its result before the machine runs. Compare your results in chat.',
          keeper
            ? [num('x', 'Your predicted input', 0, 12)]
            : [num('x', 'Input to test', 0, 12), num('y', 'Your predicted output', -1000, 1000)],
          [
            ...(keeper ? [['Secret rule', r.rule]] : [['Possible rules', rules.join('\n')]]),
            ...r.history,
          ],
          'Run experiment',
          true,
          1,
        )
      return screen(
        'The final test',
        keeper
          ? 'Predict a wrong rule that might attract a vote.'
          : 'Use the tests to choose a rule and predict the output for ' + b.target + '.',
        keeper
          ? [
              pick(
                'guess',
                'Expected mistake',
                rules.filter((x) => x !== r.rule),
              ),
            ]
          : [pick('rule', 'Which rule?', rules), num('result', 'Output for ' + b.target, -1000, 1000)],
        r.history,
        'Lock prediction',
      )
    }
    case 'auction': {
      const owned = (j) => r.owned[j].map((k) => ['Source ' + (k - 1), d[k]])
      if (s === 'first')
        return screen(
          'Auction ' + (t + 1) + ' of 4',
          'Spend your 10 credits carefully. The highest offer wins. Bid 0 to pass. A boost adds 2 to a positive bid, even if you lose the auction.',
          [
            num('bid', 'My secret bid', 0, r.money[i]),
            ...(b.boost[i] && r.money[i]
              ? [pick('boost', 'One boost per round', ['Use my +2 boost now'], 'checks')]
              : []),
          ],
          [['For sale · Source ' + (t + 2), d[3 + t]], ...r.history, ...owned(i)],
          'Place bid',
          false,
          1,
        )
      if (s === 'write')
        return screen(
          'Make your case',
          'Include source numbers and explain how the evidence supports your view.',
          [text('line', 'Your argument', 550)],
          owned(i),
          'Submit argument',
          false,
          3,
        )
      if (s === 'challenge') {
        const { author, draft } = challenge(order, r.drafts, i)
        return screen(
          'Challenge the writer',
          'Ask about a point that needs more support. For example, “How does this figure support your conclusion?”',
          [text('question', 'Your question', 200)],
          [['A classmate’s argument', draft], ...owned(author)],
          'Send question',
        )
      }
      if (s === 'revise') {
        const { initial, question } = revision(order, r.drafts, r.questions, i)
        return screen(
          'Respond to the challenge',
          'Revise your original draft. The group will compare both versions.',
          [{ ...text('line', 'Final argument', 550), initial }],
          [['Your reader asks', question], ...owned(i)],
          'Send revision',
        )
      }
      const labels = others.map((j) => entry(order, j))
      return screen(
        'Award the prizes',
        'Compare each final argument with its first draft. You can choose the same writer twice.',
        [pick('vote', 'Best evidence', labels), pick('improve', 'Most improved', labels)],
        order.map((j) => [
          entry(order, j) + (j === i ? ' · yours' : ''),
          'First draft\n' +
            r.drafts[j].line +
            '\n\nFinal argument\n' +
            draft(j) +
            '\n\n' +
            owned(j)
              .map((x) => x.join(' · '))
              .join('\n'),
        ]),
        'Award prizes',
      )
    }
    case 'commons': {
      const max = Math.min(r.stock, d[3])
      if (s === 'first' || s === 'pact')
        return screen(
          t ? 'Renegotiate the limit' : 'Make a fishing agreement',
          'Suggest a fair catch per player. The middle proposal becomes the group’s promise. For an even number of players we round the middle average down.',
          [num('limit', 'Proposed limit per player', 0, max)],
          [
            ['Community target', 'Finish five seasons with at least 80 fish. The lake holds 100.'],
            ['Growth this season', growth(r)[0] + '%'],
            ...r.history.slice(-1),
          ],
          'Propose limit',
          true,
        )
      return screen(
        'Season ' + (t + 1) + ' of 5',
        'The promise is voluntary. Choose privately. The group can see everyone’s catch after the season.',
        [num('catch', 'My catch (0–' + max + ')', 0, max)],
        [
          [growth(r)[1], 'The remaining fish grow by ' + growth(r)[0] + '% this season.'],
          ['Agreed limit', b.limit + ' per player · ' + b.proposals.join(', ') + ' proposed'],
          ...r.history.slice(-1),
        ],
        'Choose catch',
        true,
        1,
      )
    }
    case 'bias': {
      if (s === 'identify')
        return screen(
          'Spot the influence',
          'Compare the two versions. Which effect was the question designed to explore? Then write a fairer version of the information.',
          [
            pick('effect', 'Which effect?', effects, 'select'),
            text('neutral', 'My neutral description', 240),
          ],
          [
            ['Version A', d[2]],
            ['Version B', d[3]],
            ['Question', d[4]],
          ],
          'Share rewrite',
        )
      if (s === 'jury')
        return ballots(
          'Review the rewrites',
          (j) => r.interpret[j].neutral,
          'Which version gives the fairest picture?',
        )
      return screen(
        s === 'first' ? 'Make a private choice' : 'Would you decide differently?',
        s === 'first'
          ? 'Keep the exact wording private. Predict how many people in this group will answer Yes, including you.'
          : 'Share reasons without showing the question. Then decide again.',
        [
          pick('choice', d[4], ['Yes', 'No', 'Unsure']),
          ...(s === 'first' ? [num('forecast', 'How many Yes answers?', 0, P.length)] : []),
        ],
        [
          ['Your situation', d[2 + (order.indexOf(i) % 2)]],
          ...(s === 'first' ? [] : [['Your first choice', r.first[i].choice]]),
        ],
        'Save choice',
        s !== 'first',
      )
    }
    case 'diagnosis': {
      const cards = [['Fictional patient · your clues', r.clues[i].join('\n')]]
      if (s === 'first')
        return screen(
          'Request one more clue',
          'Ask the others what sort of information they have. Choose a person to share one clue with you.',
          [pick('ask', 'Request from', names)],
          cards,
          'Request clue',
          true,
          1,
        )
      if (s === 'think')
        return screen(
          'Compare the clues',
          'Share your evidence. Make your first diagnosis before seeing the follow-up information.',
          [
            pick('guess', 'Most likely diagnosis', r.options),
            text('why', 'Which clue helped you?', 180),
          ],
          [...cards, ['From ' + r.requests[i].ask, r.extra[i]]],
          'Send first answer',
          true,
        )
      const opinions = order.map((j) => [P[j].name + ' · ' + r.first[j].guess, r.first[j].why])
      if (s === 'check')
        return screen(
          'Ask a follow-up question',
          'Each person can open one file. Coordinate in chat so the team covers more ground.',
          [pick('file', 'Which file?', files)],
          opinions,
          'Open file',
          true,
        )
      if (s === 'analyse')
        return screen(
          'Weigh the new evidence',
          'Share your finding. Compare the files your group opened. Which clue helps most to separate the diagnoses?',
          [
            pick('clue', 'Most useful evidence', [
              ...b.tests.map((k) => d[5][k]),
              'We need more evidence',
            ]),
          ],
          [
            ['Your file · ' + r.checks[i].file, d[5][b.fileMap[files.indexOf(r.checks[i].file)]]],
            ...opinions,
          ],
          'Choose evidence',
          true,
        )
      return screen(
        'Agree on a diagnosis',
        'Discuss together. ' + P[lead].name + ' sends the final team decision.',
        keeper ? [pick('team', 'Team answer', r.options)] : [],
        [
          ...[...b.tests.map((k) => d[5][k]), 'We need more evidence'].map((x) => [
            tallyFrom(r.analysis, 'clue', x) + ' votes',
            x,
          ]),
          ...opinions,
        ],
        'Send team answer',
        true,
      )
    }
  }
}

export function active(r, i) {
  if (['lobby', 'end'].includes(r.stage)) return false
  if (r.game === 'sabotage' && r.stage === 'first') return i === r.order[r.turn]

  if (r.game === 'box' && r.stage === 'first') return i === r.lead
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
  const b = r.play
  const reward = (i, n, why) => {
    S[i] += n
    r.notes[i].push('+' + n + ' · ' + why)
  }
  const name = (i) => P[i].name
  const add = (title, body) => R.push([title, body])
  const go = (stage) => step(r, stage)
  const list = (fn) => P.map((_, j) => name(j) + ' · ' + fn(j)).join('\n')
  const save = (key, next) => {
    r[key] = A
    go(next)
  }
  const top = (key, fn) => Math.max(...ids.map((j) => tally(r, key, fn(j))))
  const win = (key, fn) => ids.filter((j) => tally(r, key, fn(j)) === top(key, fn))
  const label = (j) => entry(ids, j)
  switch (g) {
    case 'smuggle': {
      if (s === 'first') return save('writing', 'vote')
      if (s === 'vote') return save('ballots', 'explain')
      if (s === 'explain') return save('explanations', 'review')
      let hits = 0
      for (const j of ids) {
        const w = r.writing[j],
          reader = peer(ids, j, -1)
        const found = ids.filter((i) => i !== j && r.ballots[i]['p' + j].startsWith(w.fake + '.'))
        hits += found.length
        for (const i of ids)
          if (i !== j) reward(i, found.includes(i) ? 2 : 0, name(j) + ' invented sentence ' + w.fake)
        reward(j, ids.length - 1 - found.length, 'Readers fooled')
        reward(
          reader,
          Number(A[j].credit === 'Yes' && found.includes(reader)),
          'Explanation checked by ' + name(j),
        )
        add(
          name(j) + ' · sentence ' + w.fake + ' invented',
          range(3)
            .map((k) => k + 1 + '. ' + w['s' + k] + (k === +w.fake - 1 ? ' ✕' : ''))
            .join('\n') +
            '\nFound by ' +
            toNames(r, found) +
            '\nReader’s reason · ' +
            r.explanations[reader].why,
        )
      }
      r.fact = hits + ' of ' + ids.length * (ids.length - 1) + ' inventions spotted'
      add('Source check', d[2] + '\n' + d[3])
      break
    }
    case 'overclaim': {
      if (s === 'first') return save('writing', 'question')
      if (s === 'question') return save('questions', 'defend')
      if (s === 'defend') return save('replies', 'vote')
      r.fact = name(L) + ' · ' + b.trick
      add('Secret writer · ' + name(L), b.trick + '\n' + r.writing[L].line + '\n' + r.replies[L].reply)
      for (const j of ids) {
        if (j !== L) {
          const right = A[j].vote === name(L)
          reward(j, right ? 2 : 0, 'Secret writer · ' + name(L))
          reward(j, Number(right && A[j].trick === b.trick), 'Tactic · ' + b.trick)
        }
        add(
          name(j) + ' · ' + tally(r, 'vote', name(j)) + ' votes',
          r.writing[j].line + '\nReply · ' + r.replies[j].reply,
        )
      }
      reward(L, ids.length - 1 - tally(r, 'vote', name(L)), 'Readers fooled')
      add('Check the evidence', d[2] + '\n' + d[3])
      break
    }
    case 'seminar': {
      if (s === 'first') return save('openings', 'talk')
      if (s === 'talk') return save('first', 'confirm')
      let confirmed = 0
      for (const j of ids) {
        const lines = r.tasks[j].map((k) => {
          const m = missions[k][0],
            done = r.first[j].done.includes(missions[k].join(' · '))
          const heard = votes(r, 'p' + j, m)
          if (done && heard.length) {
            reward(j, 1, 'Confirmed · ' + m)
            confirmed++
          }
          if (done) for (const i of heard) reward(i, 1, 'Heard ' + name(j) + ' · ' + m)
          return m + (done ? ' ✓' : '') + ' · recognised by ' + toNames(r, heard)
        })
        reward(j, tally(r, 'vote', name(j)), 'Summary votes')
        add(
          name(j) + ' · ' + tally(r, 'vote', name(j)) + ' summary votes',
          r.first[j].line + '\n' + lines.join('\n'),
        )
      }
      r.fact = confirmed + ' speaking tasks confirmed'
      break
    }
    case 'sabotage': {
      if (s === 'first') {
        r.lines.push(A[ids[t]].line)
        return go(++r.turn < ids.length ? 'first' : 'vote')
      }
      if (s === 'vote') return save('ballots', 'repair')
      if (s === 'repair') return save('repairs', 'jury')
      const k = ids.indexOf(r.spy),
        hits = tallyFrom(r.ballots, 'vote', 'Sentence ' + (k + 1))
      const best = win('vote', label)
      r.fact = 'Best repair · ' + toNames(r, best)
      add(
        'Saboteur · ' + name(r.spy),
        'Sentence ' + (k + 1) + ' · ' + r.lines[k] + '\nSpotted by ' + hits + ' readers.',
      )
      for (const j of best)
        add(
          'Rebuilt by ' + name(j),
          r.lines.map((s, n) => (n === k ? '★ ' + r.repairs[j].line : s)).join(' '),
        )
      for (const j of ids) {
        if (j === r.spy) reward(j, ids.length - 1 - hits, 'Readers fooled')
        else
          reward(
            j,
            r.ballots[j].vote === 'Sentence ' + (k + 1) ? 2 : 0,
            'Weak link · sentence ' + (k + 1),
          )
        reward(j, tally(r, 'vote', label(j)), 'Repair votes')
        add(name(j) + ' · ' + tally(r, 'vote', label(j)) + ' repair votes', r.repairs[j].line)
      }
      break
    }
    case 'lexicon': {
      if (s === 'first') {
        A[L].line = d[2]
        return save('writing', 'vote')
      }
      if (s === 'vote') return save('ballots', 'apply')
      r.fact = d[1] + ' · ' + d[2]
      add('Correct example', d[3])
      for (const j of ids) {
        const count = ids.filter((i) => i !== L && r.ballots[i].vote === definition(r, j)).length
        const right = r.ballots[j].vote === definition(r, L)
        if (j !== L) reward(j, right ? 2 : 0, 'Real definition by ' + name(L))
        reward(j, count, 'Votes for your definition')
        if (r.ballots[L].vote === definition(r, j))
          reward(L, Number(count > 0), 'Predicted a convincing bluff')
        reward(j, Number(A[j].use === d[3]), 'Correct example · ' + d[3])
        add(
          name(j) + (j === L ? ' · real meaning' : ' · bluff') + ' · ' + count + ' votes',
          r.writing[j].line,
        )
      }
      break
    }
    case 'box': {
      if (s === 'first') {
        r.rule = A[L].rule
        return go('test')
      }
      const fn = formulas[r.topic][d[2].indexOf(r.rule)]
      if (s === 'test') {
        const students = ids.filter((j) => j !== L)
        reward(
          L,
          Number(students.some((j) => A[j].x === A[L].x)),
          'Predicted an input in test ' + (t + 1),
        )
        const lines = students.map((j) => {
          const { x, y } = A[j],
            result = fn(x)
          reward(
            j,
            Number(y === result),
            'Test ' + (t + 1) + ' · ' + x + ' → ' + result + ' (your guess ' + y + ')',
          )
          b.points.push({ x, y: result })
          return name(j) + ' · ' + x + ' → ' + result + ' (predicted ' + y + ')'
        })
        r.history.push(['Experiment ' + (t + 1), lines.join('\n')])
        return go(++r.turn < 2 ? 'test' : 'predict')
      }
      r.fact = r.rule + ' · ' + b.target + ' → ' + fn(b.target)
      const scores = scorePredictions(ids, A, L, r.rule, fn(b.target))
      ids.forEach((j) =>
        reward(
          j,
          scores[j],
          j === L
            ? 'Correct outputs and predicted mistakes'
            : 'Final prediction · ' + A[j].rule + ' → ' + A[j].result,
        ),
      )
      add(
        'Predictions',
        list((j) => (j === L ? 'Keeper expected ' + A[L].guess : A[j].rule + ' → ' + A[j].result)),
      )
      add(
        'Compare the rules at ' + b.target,
        d[2].map((rule, k) => rule + ' → ' + formulas[r.topic][k](b.target)).join('\n'),
      )
      R.push(...r.history)
      break
    }
    case 'auction': {
      if (s === 'first') {
        for (const j of ids) {
          const use = A[j].boost?.length && A[j].bid > 0
          if (use) b.boost[j] = false
          A[j].offer = A[j].bid + (use ? 2 : 0)
        }
        const { highest, winner: w, tied } = auction(r, 'offer', 3 + t, 'bid')
        r.history.push([
          'Source ' + (t + 2),
          highest
            ? name(w) +
              ' paid ' +
              A[w].bid +
              ' credits' +
              (A[w].bid < highest ? ' with boost' : '') +
              (tied ? ' (random tie-break)' : '')
            : 'No bids',
        ])
        return go(++r.turn < 4 ? 'first' : 'write')
      }
      if (s === 'write') return save('drafts', 'challenge')
      if (s === 'challenge') return save('questions', 'revise')
      if (s === 'revise') {
        r.order = shuffle(ids)
        return save('writing', 'vote')
      }
      r.fact = 'Best evidence · ' + toNames(r, win('vote', label))
      add('Most improved', toNames(r, win('improve', label)))
      ids.forEach((j) => {
        reward(j, 2 * tally(r, 'vote', label(j)), 'Evidence votes × 2')
        reward(j, tally(r, 'improve', label(j)), 'Revision votes')
        add(label(j) + ' · ' + name(j), r.writing[j].line + '\nSpent ' + (10 - r.money[j]) + ' credits')
      })
      R.push(...r.history)
      break
    }
    case 'commons': {
      if (s === 'first' || s === 'pact') {
        const proposals = ids.map((j) => A[j].limit).sort((a, b) => a - b)
        b.limit = Math.floor(
          (proposals[Math.floor(ids.length / 2)] + proposals[Math.floor((ids.length - 1) / 2)]) / 2,
        )
        b.proposals = proposals
        return go('fish')
      }
      const old = r.stock,
        [rate, event] = growth(r)
      const { caught, remaining, stock } = harvest(
        P.map((_, j) => A[j].catch),
        old,
        rate,
        100,
      )
      r.stock = stock
      b.seasons.push({ old, stock, rate, limit: b.limit, catch: old - remaining })
      caught.forEach((n, j) =>
        reward(
          j,
          n,
          'Season ' + (t + 1) + ' · ' + (A[j].catch <= b.limit ? 'kept promise' : 'over limit'),
        ),
      )
      r.history.push([
        'Season ' + (t + 1) + ' · ' + old + ' → ' + stock + ' fish',
        event +
          ' · ' +
          remaining +
          ' before growth\n' +
          list((j) => caught[j] + ' caught' + (A[j].catch > b.limit ? ' · over limit' : '')),
      ])
      if (++r.turn < 5 && stock) return go(r.turn === 2 ? 'pact' : 'fish')
      const success = stock >= 80
      ids.forEach((j) => reward(j, success ? 10 : 0, 'Shared target · 80 fish'))
      r.fact = (success ? 'Lake protected' : 'Target missed') + ' · ' + stock + ' fish left'
      add('Team catch', b.seasons.reduce((n, h) => n + h.catch, 0) + ' fish caught.')
      R.push(...r.history)
      break
    }
    case 'bias': {
      if (s === 'first') return save('first', 'again')
      if (s === 'again') return save('second', 'identify')
      if (s === 'identify') return save('interpret', 'jury')
      const yes = tallyFrom(r.first, 'choice', 'Yes')
      r.fact =
        d[5] +
        ' · ' +
        ids.filter((j) => r.first[j].choice !== r.second[j].choice).length +
        ' changed their mind'
      add(d[5], d[6] + ' A small group cannot show that wording caused the change.')
      for (const k of [0, 1])
        add(
          'Version ' + (k + 1),
          d[2 + k] +
            '\n' +
            ids
              .filter((_, n) => n % 2 === k)
              .map((j) => name(j) + ' · ' + r.first[j].choice + ' → ' + r.second[j].choice)
              .join('\n'),
        )
      for (const j of ids) {
        reward(j, Number(r.first[j].forecast === yes), 'First Yes votes · ' + yes)
        reward(
          j,
          2 * Number(r.interpret[j].effect === effects[biasNames.indexOf(d[5])]),
          'Effect · ' + d[5],
        )
        reward(j, tally(r, 'vote', label(j)), 'Neutral rewrite votes')
        add(name(j) + ' · ' + tally(r, 'vote', label(j)) + ' rewrite votes', r.interpret[j].neutral)
      }
      break
    }
    case 'diagnosis': {
      if (s === 'first') {
        r.extra = P.map((_, j) => shuffle(r.clues[P.findIndex((p) => p.name === A[j].ask)])[0])
        return save('requests', 'think')
      }
      if (s === 'think') return save('first', 'check')
      if (s === 'check') {
        b.tests = b.tests.filter((k) => ids.some((j) => A[j].file === files[b.fileMap.indexOf(k)]))
        return save('checks', 'analyse')
      }
      if (s === 'analyse') return save('analysis', 'team')
      const right = A[L].team === d[3][0]
      r.fact = (right ? 'Team solved' : 'Case review') + ' · ' + d[3][0]
      add('Team answer · ' + A[L].team, d[4])
      add('Key follow-up evidence', d[5][0] + (b.tests.includes(0) ? '' : ' (file unopened)'))
      add(
        'First answers',
        list((j) => r.first[j].guess),
      )
      add('All clues', d[2].join('\n'))
      ids.forEach((j) => {
        reward(j, Number(r.first[j].guess === d[3][0]), 'First answer · ' + r.first[j].guess)
        reward(
          j,
          Number(r.analysis[j].clue === (b.tests.includes(0) ? d[5][0] : 'We need more evidence')),
          'Key evidence',
        )
        reward(j, right ? 2 : 0, 'Team decision')
      })
      break
    }
  }
  go('end')
}
