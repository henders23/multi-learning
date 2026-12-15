import {
  markets,
  byId,
  roles,
  prompts,
  graphRoles,
  graphTasks,
  readings,
  indicators,
  choices,
  model,
} from './public/course.js'
export function check(ok, message = 'Check your answer and try again.') {
  if (!ok) throw Error(message)
}
export function clean(v, max = 450, min = 8) {
  check(
    typeof v === 'string' && v.trim().length >= min && v.length <= max,
    `Use ${min}–${max} characters.`,
  )
  return v.trim()
}
function num(x, min, max) {
  check(Number.isInteger(x) && x >= min && x <= max, `Choose a whole number from ${min} to ${max}.`)
  return x
}
const briefs = [
  [
    'Prices',
    'Inflation is 4.2%, up from 3.5%. Imported energy explains half of the increase.',
    'Inflation is 1.1%, down from 1.6%. Retailers are cutting prices.',
    'Inflation is 3.6%, up from 2.8%. Services are rising faster than goods.',
  ],
  [
    'Employment',
    'Unemployment rose from 4.2% to 4.8%. Wage growth slowed to 3%.',
    'Unemployment rose from 5.2% to 6.4%. Job vacancies fell by 18%.',
    'Unemployment fell from 4% to 3.3%. Wages are rising by 6% a year.',
  ],
  [
    'Production',
    'Output is 0.4% below capacity. Industrial production fell after energy costs rose.',
    'Output is 2.4% below capacity. Investment fell for the third quarter.',
    'Output is 1.8% above sustainable capacity. Firms report long order queues.',
  ],
  [
    'International trade',
    'The currency fell by 8%. Imported fuel costs more in local currency.',
    'Exports fell by 6% as trading partners entered recession. The exchange rate was stable.',
    'The currency rose by 5%. Exporters are losing sales overseas.',
  ],
  [
    'Financial stability',
    'One third of borrowers must renew loans this year. Late payments rose from 2% to 3%.',
    'New lending fell by 12%. Banks report weaker demand for mortgages.',
    'House prices rose by 11%. Household lending grew by 15% in a year.',
  ],
]
const checks = {
  market: [
    [
      'A buyer values a bag at £30. A seller pays £15 to supply it. They trade at £24 with a £4 tax on the seller. What does the seller gain?',
      ['£5', '£9', '£6'],
      0,
      '£24 − £15 − £4 = £5. The buyer gains £6 and the government receives £4.',
    ],
    [
      'Demand rises while the supply curve stays fixed and slopes upwards. What happens at the new competitive equilibrium?',
      ['Price falls', 'Both price and quantity rise', 'Quantity falls'],
      1,
      'At the old price, buyers want more than sellers offer. A higher price encourages more supply.',
    ],
  ],
  bank: [
    [
      'Why might a rate rise reduce inflation?',
      [
        'It cuts energy costs immediately',
        'Borrowing becomes cheaper',
        'Borrowing becomes more expensive and spending slows',
      ],
      2,
      'Higher debt costs may reduce spending and demand pressure. The effect takes time.',
    ],
    [
      'An oil supply shock raises prices and cuts output. What is the risk of raising rates?',
      ['Demand could weaken further', 'Oil supply must increase', 'Unemployment must fall'],
      0,
      'Tighter policy can reduce demand but cannot directly repair a supply disruption.',
    ],
  ],
  graph: [
    [
      'A competitive market has equilibrium wage 18. Is a minimum wage of 16 binding?',
      ['Yes', 'No', 'Only if demand rises'],
      1,
      'Firms already pay more than the legal minimum. With one powerful employer the outcome can differ.',
    ],
    [
      'A binding rent cap reduces quantity supplied to 8 and raises quantity demanded to 16. How many units can be rented?',
      ['24', '16', '8'],
      2,
      'At most 8 units can be rented. Eight more are wanted at that price.',
    ],
  ],
  'econ-circles': [
    [
      'An outcome improves after a policy. What would most strengthen a causal claim?',
      [
        'A credible comparison group with similar prior trends',
        'A longer quotation',
        'A larger headline figure',
      ],
      0,
      'The comparison helps estimate what might have happened without the policy.',
    ],
    [
      'The evaluation follows only people who stayed in a programme. What is missing?',
      ['The title of the report', 'Outcomes for those who left', 'An opinion poll of officials'],
      1,
      'People who leave may have different outcomes. Ignoring them can bias the result.',
    ],
  ],
  observatory: [
    [
      'Inflation falls from 5% to 3%. What does this mean?',
      ['Prices fell by 2%', 'Prices are still rising, more slowly', 'Prices stayed constant'],
      1,
      'Inflation fell by two percentage points. The price level is still rising.',
    ],
    [
      'Unemployment rises from 4% to 5%. What is the change in percentage points?',
      ['25', '0.25', '1'],
      2,
      'The difference is one percentage point, equivalent to a 25% relative increase.',
    ],
  ],
}
export function sizes(n, cap) {
  check(n >= 3 && n <= 200 && cap >= 5 && cap <= 20, 'A class needs 3–200 students.')
  const count = Math.ceil(n / cap)
  return Array.from({ length: count }, (_, i) => Math.floor(n / count) + (i < n % count ? 1 : 0))
}
const rotate = (n, offset) => Array.from({ length: n }, (_, i) => (i + offset) % n)
function deal(g) {
  const n = g.people.length
  const buyers = Math.ceil(n / 2)
  const scenario = markets[g.k]
  const tax = g.round === 2 ? scenario.tax : 0
  // Keep the same private values across rounds so each shock has a clear baseline.
  if (g.round === 0)
    g.original = rotate(n, g.cycle).map((i) => {
      const buy = i % 2 === 0,
        rank = Math.floor(i / 2)
      const value = buy
        ? 36 - Math.round((rank * 15) / Math.max(1, buyers - 1))
        : 10 + Math.round((rank * 17) / Math.max(1, n - buyers - 1))
      return { buy, value }
    })
  g.cards = g.original.map((c) => {
    const value = c.value + (g.round > 0 && c.buy ? scenario.rise : 0)
    return { buy: c.buy, value, limit: c.buy ? value : value + tax }
  })
  g.tax = tax
  g.orders = {}
  g.trades = []
  g.acted = {}
  g.clock = 0
}
export function group(id, k, people, period = '', history = [], cycle = 0) {
  check(byId(id) && people.length >= 3 && people.length <= 20)
  num(k, 0, byId(id).cases.length - 1)
  const g = {
    id,
    k,
    people,
    cycle,
    period,
    history,
    round: 0,
    phase: 0,
    seq: 0,
    posts: {},
    votes: {},
    answers: {},
    chat: [],
    rounds: [],
    memo: '',
    winner: null,
  }
  if (id === 'market') deal(g)
  return g
}
export function role(g, i) {
  const seat = (i + g.cycle) % g.people.length
  const keys = Array.from({ length: 5 }, (_, k) => k).filter((k) => k % g.people.length === seat)
  if (!keys.length) keys.push(seat % 5)
  const k = g.k
  switch (g.id) {
    case 'market':
      return { name: g.cards[i].buy ? 'Buyer' : 'Seller', ...g.cards[i] }
    case 'bank':
      return {
        name: keys.map((j) => briefs[j][0]).join(' + '),
        brief: keys.map((j) => briefs[j][k + 1]).join(' '),
      }
    case 'graph':
      return {
        name: keys.map((j) => graphRoles[j]).join(' + '),
        brief: keys.map((j) => graphTasks[j]).join(' '),
      }
    case 'econ-circles':
      return {
        name: keys.map((j) => roles[j]).join(' + '),
        brief: keys.map((j) => prompts[j]).join(' '),
      }
    case 'observatory':
      return { name: keys.map((j) => indicators[j][0]).join(' + '), keys }
  }
}
function order(g, i, m) {
  const c = g.cards[i]
  check(!g.trades.some((t) => t.b === i || t.s === i), 'You already traded this round.')
  if (m.pass) {
    delete g.orders[i]
    g.acted[i] = true
    return
  }
  const price = num(m.price, 1, 60)
  check(
    c.buy ? price <= c.limit : price >= c.limit,
    'That price would give you a loss. Check your private limit.',
  )
  const other = Object.values(g.orders)
    .filter((o) => c.buy !== g.cards[o.i].buy && (c.buy ? o.price <= price : o.price >= price))
    .sort((a, b) => (c.buy ? a.price - b.price : b.price - a.price) || a.time - b.time)[0]
  delete g.orders[i]
  if (other) {
    delete g.orders[other.i]
    g.trades.push({ b: c.buy ? i : other.i, s: c.buy ? other.i : i, price: other.price })
  } else g.orders[i] = { i, price, time: ++g.clock }
  g.acted[i] = true
}
export function settle(g) {
  const demand = g.cards
    .filter((c) => c.buy)
    .map((c) => c.value)
    .sort((a, b) => b - a)
  const supply = g.cards
    .filter((c) => !c.buy)
    .map((c) => c.limit)
    .sort((a, b) => a - b)
  const q = supply.filter((cost, i) => demand[i] >= cost).length
  const possible = supply.slice(0, q).reduce((total, cost, i) => total + demand[i] - cost + g.tax, 0)
  const low = Math.max(supply[q - 1] || 0, demand[q] || 0),
    high = Math.min(demand[q - 1] ?? 60, supply[q] ?? 60)
  const gains = g.cards.map((c, i) => {
    const t = g.trades.find((t) => t.b === i || t.s === i)
    return !t ? 0 : c.buy ? c.value - t.price : t.price - c.limit
  })
  const revenue = g.trades.length * g.tax
  const total = gains.reduce((s, v) => s + v, 0) + revenue
  const avg = g.trades.length
    ? +(g.trades.reduce((s, t) => s + t.price, 0) / g.trades.length).toFixed(2)
    : null
  return {
    tax: g.tax,
    demand,
    supply,
    q,
    possible,
    low,
    high,
    gains,
    trades: g.trades,
    revenue,
    total,
    avg,
  }
}
export function privateCheck(g, i) {
  return checks[g.id][g.id === 'graph' ? g.k : (i + g.cycle) % 2]
}
export function submit(g, i, m) {
  num(i, 0, g.people.length - 1)
  if (m.type === 'chat') {
    g.chat.push({ i, text: clean(m.text, 320, 1) })
    g.chat = g.chat.slice(-45)
    return
  }
  if (g.phase === 0) {
    if (g.id === 'market') return order(g, i, m)
    const post = { text: clean(m.text) }
    if (g.id === 'graph') {
      post.price = num(m.price, 9, 25)
      post.alt = !!m.alt
      post.pin = num(m.pin, 0, 2)
      post.values = model(g.k, post.alt, post.price)
    }
    if (g.id === 'econ-circles') {
      post.p = num(m.p, 1, 4)
      const source = readings[g.k][post.p]
      post.quote = clean(m.quote, 500, 1)
      check(source.includes(post.quote), 'Select a phrase from this paragraph.')
    }
    if (g.id === 'observatory') {
      post.data = role(g, i).keys.map((j) => {
        if (!g.k)
          return { j, value: indicators[j][2][g.history.length + 3], source: 'Fictional release' }
        const entry = m.data?.find((x) => x.j === j)
        check(Number.isFinite(entry?.value) && Math.abs(entry.value) < 1e8, 'Enter a valid figure.')
        if (j === 2)
          check(entry.value >= 0 && entry.value <= 100, 'Unemployment must be between 0 and 100%.')
        if (j === 4) check(entry.value > 0, 'Enter a positive exchange rate.')
        return { j, value: entry.value, source: clean(entry.source, 180, 3) }
      })
    }
    g.posts[i] = post
  } else if (g.phase === 1) {
    const peer = num(m.peer, 0, g.people.length - 1)
    check(peer !== i && g.posts[peer], 'Choose another person’s contribution.')
    g.votes[i] = { peer, choice: num(m.choice, 0, 2), text: clean(m.text) }
  } else if (g.phase === 2) {
    check(!g.answers[i], 'Your answer is already recorded.')
    g.answers[i] = { choice: num(m.choice, 0, 2), text: clean(m.text) }
  } else check(false, 'This round is complete.')
}
export const tally = (g) =>
  [0, 1, 2].map((k) => Object.values(g.votes).filter((v) => v.choice === k).length)
export const required = (g) =>
  g.phase === 0 ? (g.id === 'market' ? g.acted : g.posts) : g.phase === 1 ? g.votes : g.answers
export const done = (g) => Object.keys(required(g)).length
export function advance(g, m = {}) {
  check(g.phase < 3)
  check(
    done(g) === g.people.length || (m.skip === true && done(g) >= 3),
    'Wait for everyone or continue with at least three submissions.',
  )
  if (g.phase === 0) {
    if (g.id === 'market') {
      g.rounds.push(settle(g))
      if (g.round < 2) {
        g.round++
        deal(g)
        g.seq++
        return
      }
      g.people.forEach((_, i) => {
        g.posts[i] = {
          text: 'Gains in rounds 1, 2 and 3: ' + g.rounds.map((r) => '£' + r.gains[i]).join(' · '),
        }
      })
    }
    if (g.id === 'observatory')
      check(
        new Set(Object.values(g.posts).flatMap((p) => p.data.map((d) => d.j))).size === 5,
        'All five indicators need a report.',
      )
  } else if (g.phase === 1) {
    const votes = tally(g)
    const leaders = votes.flatMap((n, i) => (n === Math.max(...votes) ? [i] : []))
    g.winner = leaders.length === 1 ? leaders[0] : num(m.tie, 0, 2)
    check(leaders.includes(g.winner), 'Choose one of the tied options.')
  } else {
    g.memo = clean(m.memo, 1000, 12)
    if (g.id === 'observatory') {
      const rows = Object.values(g.posts).flatMap((post) => post.data)
      g.history.push({ period: g.period, rows, stance: choices(g.id, g.k)[g.winner], memo: g.memo })
    }
  }
  g.phase++
  g.seq++
}
export function sample(g, i) {
  const r = role(g, i),
    id = g.id
  if (g.phase === 0) {
    if (id === 'market') return { price: r.buy ? Math.min(26, r.limit) : Math.max(22, r.limit) }
    if (id === 'bank')
      return {
        text:
          r.brief +
          ' ' +
          [
            [
              'A rate rise cannot make imported fuel cheaper directly.',
              'Low inflation leaves room to support spending.',
              'Demand for services may be putting pressure on prices.',
            ],
            [
              'Slower wage growth could weaken spending.',
              'Fewer vacancies make it harder for unemployed workers to find work.',
              'Firms may pass rising wage costs on to customers.',
            ],
            [
              'Weaker output makes a further fall in demand risky.',
              'Unused capacity could absorb extra demand without a large rise in prices.',
              'The economy may struggle to meet another rise in demand.',
            ],
            [
              'A weaker currency raises costs for firms using imported inputs.',
              'A rate cut at home cannot guarantee stronger demand abroad.',
              'A stronger currency could reduce import costs.',
            ],
            [
              'Higher rates could leave renewing borrowers with less money to spend.',
              'Cheaper credit could encourage households to borrow again.',
              'A rise in borrowing costs could slow the housing boom.',
            ],
          ][i % 5][g.k],
      }
    if (id === 'graph') {
      const price = (g.k ? 12 : 16) + 2 * (i % 4),
        alt = !!(i % 2),
        v = model(g.k, alt, price)
      return {
        price,
        alt,
        pin: i % 3,
        text: `At a policy level of ${price}, the model predicts ${v.q} trades. The short side limits exchange.`,
      }
    }
    if (id === 'econ-circles') {
      const p = [1, 2, 3, 4, 4][i % 5]
      return {
        p,
        quote: readings[g.k][p].split('.')[0],
        text: [
          [
            'A binding cap may reduce the incentive to let a flat.',
            'A charge makes drivers consider some costs they impose on others.',
            'A subsidy could encourage investment in skills that benefit several employers.',
          ],
          [
            'Listings fell by 80, or 16%. We also need data on how many people wanted to rent.',
            'Daily entries fell by 12.5%. The trial lasted only four weeks.',
            'The 14 percentage point gap excludes those who left the course.',
          ],
          [
            'Repairs might explain part of the fall in listings.',
            'Did drivers switch to trains when the strike ended?',
            'The new factory might explain some of the jobs.',
          ],
          [
            'Current tenants might gain while new renters face longer queues.',
            'Workers on night shifts may have no alternative to driving.',
            'Extra support may help carers but reduce the total number of places.',
          ],
          [
            'Compare the cap with targeted support in two similar areas.',
            'Trial longer bus hours and compare traffic across routes.',
            'Compare employment per pound spent under both course designs.',
          ],
        ][i % 5][g.k],
      }
    }
    return {
      data: r.keys.map((j) => ({ j, value: indicators[j][2][3], source: 'Practice figures' })),
      text:
        'The latest reading for ' +
        r.name +
        ' should be compared with the previous release before we infer a trend.',
    }
  }
  if (g.phase === 1) {
    const peer = (i + 1) % g.people.length
    const reasons = {
      market: [
        'Higher values let buyers bid more, even if the number of sellers stays the same.',
        'The tax raises the lowest price a seller can accept. That can prevent a trade.',
      ],
      bank: [
        'A cut could protect jobs, although it may raise inflation.',
        'I would wait for another release because rate changes take time to affect spending.',
      ],
      graph: g.k
        ? [
            'A binding cap can reduce the supply of homes.',
            'A moderate cap helps tenants who secure a home, but others may face queues.',
          ]
        : [
            'A high floor can reduce hiring in a competitive market.',
            'A floor of 16 may raise employment with a single employer and leave competitive hiring unchanged.',
          ],
      'econ-circles': [
        'The problem is urgent. I would adopt the proposal and monitor who gains.',
        'A pilot would let us compare outcomes with a similar area without the policy.',
      ],
      observatory: [
        'One improving indicator could signal a recovery, but I would check the next release.',
        'Inflation and output can move in different directions after a supply shock.',
      ],
    }
    const choice = i % 3 === 0 ? 0 : 1
    return { choice, peer, text: 'My response to ' + g.people[peer].name + ' — ' + reasons[id][choice] }
  }
  const q = privateCheck(g, i)
  return { choice: q[2], text: q[3] }
}
