// Public teaching material. Private briefs and assessment keys stay on the server.
export const markets = [
  { event: 'A coffee festival', rise: 6, tax: 6 },
  { event: 'A rail strike', rise: 9, tax: 3 },
  { event: 'A sell-out concert', rise: 4, tax: 9 },
]
export const courses = [
  {
    id: 'market',
    name: 'The Market',
    kind: 'Activity',
    time: 18,
    topic: 'Supply and demand',
    color: '#99512a',
    description:
      'Negotiate a price for one unit. Find out who gains when demand rises and a tax follows.',
    steps: [
      'Keep your value or cost private. Post one bid or asking price. You can revise it until it matches.',
      'Trade again after a demand shock and a tax. Compare prices, quantities and gains.',
      'Use another trader’s result to explain why the market did or did not reach an efficient outcome.',
    ],
    terms:
      'Surplus is the gain from a trade. A buyer gains value minus price. A seller gains price minus cost and tax.',
    cases: ['Coffee beans · per bag', 'Bike hire · per day', 'Festival food · per meal'],
    options: ['Demand mattered most', 'Tax mattered most', 'Bargaining mattered most'],
    question: 'Which factor best explains your market’s results?',
    product:
      'Explain the changes in price and quantity. Compare actual gains with possible gains. Name one limitation.',
    stem: 'Between rounds … and … the price changed by … because …',
  },
  {
    id: 'bank',
    name: 'Central Bank',
    kind: 'Lesson',
    time: 25,
    topic: 'Monetary policy',
    color: '#295790',
    description:
      'Pool five confidential briefings. Set an interest rate and defend the trade-off in a policy statement.',
    steps: [
      'Read your private briefing. Explain what the evidence implies for borrowing, spending or prices.',
      'Read the other reports. Cite a colleague, then vote to cut, hold or raise the policy rate.',
      'Compare projections. Write a joint announcement and explain what could change your decision.',
    ],
    terms:
      'The policy rate influences borrowing costs. Inflation measures rising prices. An output gap below zero means production is below its sustainable level.',
    cases: ['A cost-of-living squeeze', 'A weakening economy', 'A credit boom'],
    options: ['Cut 0.5 points', 'Hold the rate', 'Raise 0.5 points'],
    question: 'What should the committee do today?',
    product:
      'Announce a rate, cite two different indicators, explain the transmission mechanism and name a risk.',
    stem: 'A change in borrowing costs could … However, the evidence on … suggests …',
  },
  {
    id: 'graph',
    name: 'Graph Lab',
    kind: 'Lesson',
    time: 25,
    topic: 'Economic modelling',
    color: '#10736b',
    description:
      'Adjust a price control, compare model predictions and annotate a shared economic diagram.',
    steps: [
      'Move the policy line. Read quantities from the graph and pin your explanation to a point.',
      'Compare everyone’s pins. Test another assumption and vote for a policy level.',
      'Inspect the group diagram. Explain why the outcome depends on the model.',
    ],
    terms:
      'An equilibrium is where supply equals demand. A binding control prevents that price. Monopsony means one buyer has market power.',
    cases: ['Minimum wages · labour market', 'Rent controls · housing market'],
    options: [],
    question: 'Which policy would you recommend?',
    product:
      'Use quantities from the diagram to compare two policies. State an assumption that could change the outcome.',
    stem: 'Holding … constant, moving the line to … changes … from … to …',
  },
  {
    id: 'econ-circles',
    name: 'Economics Circles',
    kind: 'Lesson',
    time: 35,
    topic: 'Critical reading',
    color: '#81516e',
    description:
      'Read a policy case through five roles. Link a claim to a passage and build a joint recommendation.',
    steps: [
      'Read the case through your assigned role. Select a passage or highlight words within it.',
      'Compare the annotated evidence. Respond to another role and vote on the proposal.',
      'Use the five perspectives to write a recommendation. Explain one unresolved uncertainty.',
    ],
    terms:
      'A mechanism explains how a change produces an effect. A counterfactual asks what would have happened without the intervention.',
    cases: ['A cap on rents', 'A charge for driving', 'A subsidy for training'],
    options: ['Adopt', 'Revise and pilot', 'Reject'],
    question: 'How should the council respond?',
    product:
      'Write a recommendation for the council. Explain a mechanism, cite evidence, identify winners and losers and address a challenge.',
    stem: 'The author assumes … The evidence in paragraph … supports / challenges this because …',
  },
  {
    id: 'observatory',
    name: 'Economic Observatory',
    kind: 'Workspace',
    time: 20,
    topic: 'Economic indicators',
    color: '#316556',
    description:
      'Track economic releases, connect indicators and publish a group bulletin to revisit next week.',
    steps: [
      'Study your indicator. Report the latest figure, the change and a possible explanation.',
      'Compare indicators. Connect your release to a colleague’s and assess the outlook.',
      'Publish a bulletin. Download the record or save the series to continue with the next release.',
    ],
    terms:
      'Annual rates compare a period with a year earlier. A percentage point is the difference between two percentages. Correlation alone does not establish cause.',
    cases: ['Guided releases · fictional economy', 'Bring your own data · one economy'],
    options: ['Outlook improving', 'Mixed signals', 'Outlook worsening'],
    question: 'What is the balance of risks for the economy?',
    product:
      'Write a headline and short bulletin. Connect two indicators, consider another explanation and predict what to watch next.',
    stem: 'The latest figure is … compared with … This may be linked to … because …',
  },
]
export const byId = (id) => courses.find((c) => c.id === id)
export const readings = [
  [
    'Should the city cap rents?',
    'The council proposes a two-year ceiling of £800 per month for new and existing tenancies. Similar flats currently rent for £950. Tenants say rising rents force them to move away from work.',
    'In a neighbouring district with a cap, average rent paid by existing tenants fell by 8%. The number of advertised flats fell from 500 to 420. The survey covered only tenants who remained in their homes.',
    'The district also closed a large residential block for repairs. A local university expanded its intake that year. No figures were collected for a comparable district without controls.',
    'The council could instead fund targeted housing support or speed up planning approvals. The budget covers one policy this year. The tenants’ union prioritises immediate stability. New renters worry about queues.',
  ],
  [
    'Should the city charge drivers?',
    'The city proposes a £6 weekday charge for entering the centre. Each driver considers their own travel time but adds delays and air pollution for others.',
    'During a four-week trial, daily car entries fell from 40,000 to 35,000. Average bus journeys became six minutes faster. Air quality improved at two central monitoring stations.',
    'A rail strike ended in the first week. There were no monitoring stations on the ring road. The city counted vehicles but did not ask people why they changed routes.',
    'The council plans to spend charge revenue on buses. Night workers say services finish before their shifts end. Retailers fear fewer customers. A low-income exemption would reduce revenue.',
  ],
  [
    'Should the city subsidise training?',
    'The council proposes to pay half the cost of technical courses. Firms say trained staff often leave for competitors. Workers with little savings struggle to pay fees in advance.',
    'One year after a pilot, 78% of 200 course completers had jobs. The employment rate was 64% among 200 eligible people who did not enrol. The evaluation excluded 40 people who dropped out.',
    'Places were allocated to early applicants. Previous grades and job search activity were not recorded. A new factory opened beside the college during the pilot.',
    'Employers want more places. Carers want evening classes and travel support. The same budget could fund 300 standard places or 200 places with extra support.',
  ],
]
export const indicators = [
  [
    'Inflation',
    'Consumer prices · annual %',
    [2.3, 2.6, 3.1, 3.8, 4.1, 3.5, 2.9, 2.5],
    'https://data.worldbank.org/indicator/FP.CPI.TOTL.ZG',
  ],
  [
    'GDP growth',
    'Real GDP · annual %',
    [2.4, 2.1, 1.6, 1.1, 0.4, -0.3, 0.2, 1.3],
    'https://data.worldbank.org/indicator/NY.GDP.MKTP.KD.ZG',
  ],
  [
    'Unemployment',
    'Share of labour force · %',
    [4.2, 4.3, 4.4, 4.6, 4.9, 5.5, 5.8, 5.4],
    'https://data.worldbank.org/indicator/SL.UEM.TOTL.ZS',
  ],
  [
    'Interest rates',
    'Real interest rate · %',
    [1.4, 1.2, 1.1, 1.4, 1.8, 2.1, 1.9, 1.5],
    'https://data.worldbank.org/indicator/FR.INR.RINR',
  ],
  [
    'Exchange rate',
    'Local currency units per US dollar',
    [1.1, 1.12, 1.19, 1.25, 1.28, 1.2, 1.16, 1.13],
    'https://data.worldbank.org/indicator/PA.NUS.FCRF',
  ],
]
export const roles = ['Theorist', 'Empiricist', 'Sceptic', 'Stakeholder', 'Policymaker']
export const prompts = [
  'Explain the economic mechanism. What would a simple model predict?',
  'Use a number from the case. What comparison does it support?',
  'Identify a missing comparison or a competing explanation.',
  'Who benefits, who bears the cost and whose interests are missing?',
  'Compare the proposal with an alternative. How could you test it?',
]
export const graphRoles = [
  'Demand analyst',
  'Supply analyst',
  'Policy analyst',
  'Model critic',
  'Distribution analyst',
]
export const graphTasks = [
  'Read demand at two prices. Explain why it changes.',
  'Read supply at two prices. Explain the response.',
  'Measure the gap between the two quantities. Is the control binding?',
  'Switch models. Identify which assumption changes the result.',
  'Compare those who secure a place with those who miss out.',
]
export function model(housing, alternative, p) {
  const d = 30 - p,
    s = housing && alternative ? 12 : p - 6
  const wage = alternative && !housing ? Math.max(14, p) : Math.max(18, p)
  const actual = housing ? Math.min(18, p) : wage
  const demand = 30 - actual,
    supply = housing && alternative ? 12 : actual - 6
  return { d, s, actual, demand, supply, q: Math.min(demand, supply), gap: Math.abs(demand - supply) }
}
export const choices = (id, k) =>
  id === 'graph'
    ? k
      ? ['No cap', 'Cap at 16', 'Cap at 12']
      : ['No floor', 'Floor at 16', 'Floor at 20']
    : byId(id).options
export function outlook(k, decision) {
  const [infl, gap, rate] = [
    [4.2, -0.4, 4],
    [1.1, -2.4, 3],
    [3.6, 1.8, 4.5],
  ][k]
  const delta = (decision - 1) * 0.5
  return {
    rate: rate + delta,
    infl: +(2 + 0.7 * (infl - 2) + 0.2 * gap - 0.6 * delta).toFixed(2),
    gap: +(0.7 * gap - 0.8 * delta).toFixed(2),
  }
}
export const phases = ['Investigate', 'Discuss & decide', 'Explain', 'Review']
export const symbol = (id) => {
  const ix = courses.findIndex((c) => c.id === id)
  return `<svg viewBox="0 0 120 84" fill="none" stroke="currentColor" stroke-width="1.1" aria-hidden="true">${Array.from(
    { length: 14 },
    (_, i) =>
      [
        `<path d="M7 ${15 + i * 4} Q65 ${14 + i * 4} 111 ${72 - i * 4}"/>`,
        `<path d="M${9 + i * 3.8} 70V${30 + i * 1.5}L60 ${6 + i * 2}L${111 - i * 3.8} ${30 + i * 1.5}V70Z"/>`,
        `<path d="M8 ${70 - i * 2} Q${50 + i * 3} ${68 - i * 3} 112 ${8 + i * 2}"/>`,
        `<ellipse cx="60" cy="42" rx="48" ry="19" transform="rotate(${i * 12.86} 60 42)"/>`,
        `<path d="M6 ${65 - i * 2} L32 ${32 + i * 2} 55 ${61 - i * 2} 77 ${21 + i * 3} 111 ${12 + i * 1.5}"/>`,
      ][ix],
  ).join('')}</svg>`
}
