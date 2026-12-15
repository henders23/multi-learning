import { courses, symbol } from '/economics/course.js'
import { lessons } from './lessons.js'
import { art } from './art.js'
import { print, orbits } from './prints.js'

const writing = [
  {
    id: 'upgrade',
    name: 'Upgrade',
    description:
      'Improve an AI draft using two sources. Vote on anonymous revisions and compare the edits.',
    time: 10,
  },
  {
    id: 'imposter',
    name: 'Imposter',
    description: 'Write an academic opening. Can your classmates tell it apart from a published text?',
    time: 10,
  },
].map((g) => ({
  ...g,
  category: 'Writing',
  min: 2,
  max: 8,
  kind: 'writing',
  topics: [{ title: 'Law', subject: 'Writing' }],
}))

const workspace = {
  id: 'analytica',
  name: 'Analytica',
  category: 'Close reading',
  min: 2,
  max: 6,
  kind: 'workspace',
  description:
    'Highlight passages, discuss them in the margins and return to add evidence between classes.',
  topics: [{ subject: 'Law', title: 'Duty of care' }],
}

export function catalogue(games) {
  return [
    ...writing,
    ...games,
    ...lessons.map((a) => ({
      ...a,
      kind: 'lesson',
      min: 2,
      max: 5,
      category: a.skill,
      description: a.intro,
      topics: [{ subject: a.skill, title: a.title }],
    })),
    workspace,
    ...courses.map((c) => ({
      ...c,
      kind: 'economics',
      min: 3,
      max: 20,
      category: c.topic,
      topics: c.cases.map((title) => ({ title, subject: 'Economics' })),
    })),
  ]
}
const groups = {
  activities: ['Activities', 'Play a short game and compare your decisions.'],
  lessons: ['Lessons', 'Work through a shared text, slide deck or dataset in stages.'],
  economics: ['Economics', 'Investigate markets and use evidence to defend a decision.'],
  workspaces: ['Workspaces', 'Keep a discussion open for classmates to revisit.'],
}
const section = (g) =>
  g.kind === 'economics'
    ? 'economics'
    : g.kind === 'workspace'
      ? 'workspaces'
      : g.kind === 'lesson'
        ? 'lessons'
        : 'activities'
function picture(g) {
  if (g.kind === 'economics') return symbol(g.id)
  if (g.id === 'circles') return orbits()
  if (g.kind === 'lesson') return print(g.id)
  return art(g.id)
}
const params = new URLSearchParams(location.search)
const current = params.has('games')
  ? 'activities'
  : Object.keys(groups).find((k) => params.has(k)) || 'all'
export function navigation() {
  return (
    '<div class="collections">' +
    Object.entries({ all: ['All'], ...groups })
      .map(
        ([key, [name]]) =>
          `<a href="/${key === 'economics' ? 'economics/' : key === 'all' ? '' : '?' + key}" ${current === key ? 'aria-current="page"' : ''}>${name}</a>`,
      )
      .join('') +
    '</div>'
  )
}
export function directory(main, games, icon) {
  const all = catalogue(games)
  const modes = current === 'all' ? Object.keys(groups) : [current]
  const entries = all.filter((g) => modes.includes(section(g)))
  const title = groups[current]?.[0] || 'Learning library'
  const description =
    groups[current]?.[1] || 'Start a room with classmates or try every role on your own.'
  main.innerHTML = `<section class="library-head"><div><h1>${title}</h1><p>${description}</p></div>${orbits()}</section>
  <div class="browse">
  <label class="find">${icon('search', 18)}<input type="search" id="lookup" placeholder="Search by name or skill" aria-label="Search by name or skill"></label>
  <select id="skill" aria-label="Filter by skill"><option value="">All skills</option>${[
    ...new Set(entries.map((g) => g.category)),
  ]
    .sort()
    .map((x) => '<option>' + x + '</option>')
    .join('')}</select>
  <select id="size" aria-label="Filter by group size"><option value="0">Any group size</option>${Array.from(
    { length: 19 },
    (_, i) => i + 2,
  )
    .map((n) => '<option value="' + n + '">' + n + ' people</option>')
    .join('')}</select>
  <a href="/test">${icon('panels-top-left', 17)} Test rooms</a></div>
  <div id="shelves" aria-live="polite"></div>`
  const search = main.querySelector('#lookup'),
    skill = main.querySelector('#skill'),
    size = main.querySelector('#size')
  function tile(g, featured = false) {
    const href =
      g.kind === 'economics'
        ? '/economics/?tool=' + g.id
        : g.kind === 'workspace'
          ? '/analytica/'
          : g.kind === 'writing'
            ? '/' + g.id + '/'
            : ''
    const link = href
      ? 'href="' + href + '"'
      : g.kind === 'lesson'
        ? 'data-lesson="setup" data-key="' + g.id + '"'
        : 'data-action="open" data-id="' + g.id + '"'
    const tag = href ? 'a' : 'button'
    const time =
      g.kind === 'workspace'
        ? 'Ongoing'
        : g.time + ' min' + (['lesson', 'economics'].includes(g.kind) ? '' : ' / round')
    return `<article class="entry ${g.id}" data-entry="${g.id}">
      <${tag} class="entry-body" ${link}>
        <span class="entry-top"><span><small>${featured ? groups[section(g)][0] + ' · ' : ''}${g.category}</small><strong>${g.name}</strong></span>
        <span class="etch">${picture(g)}</span></span>
        <span class="blurb">${g.description}</span>
        <span class="entry-meta">${icon('users', 15)} ${g.kind === 'workspace' ? 'Group or class' : g.min + '–' + (g.max || 6)} ${icon('clock-3', 15)} ${time}</span>
      </${tag}>
      <div class="entry-foot"><a href="${g.kind === 'economics' ? '/economics/?test=' : '/test?game='}${g.id}" aria-label="Test room for ${g.name}">${icon('panels-top-left', 16)} Test room</a><${tag} ${link} aria-label="Open ${g.name}">Open ${icon('arrow-right', 16)}</${tag}></div>
    </article>`
  }
  function show() {
    const term = search.value.trim().toLowerCase()
    const list = entries.filter(
      (g) =>
        (!skill.value || g.category === skill.value) &&
        (!+size.value ||
          g.kind === 'workspace' ||
          (+size.value >= g.min && +size.value <= (g.max || 6))) &&
        [
          g.name,
          g.category,
          g.description,
          section(g),
          g.id === 'circles' ? 'academic reading circles' : '',
        ]
          .join(' ')
          .toLowerCase()
          .includes(term),
    )
    const featured = ['upgrade', 'circles', 'analytica']
    const first = current === 'all' && !term && !skill.value && !+size.value
    const shelves = main.querySelector('#shelves')
    shelves.innerHTML =
      (first
        ? '<div class="picks entry-grid">' +
          featured
            .map((id) =>
              tile(
                list.find((g) => g.id === id),
                true,
              ),
            )
            .join('') +
          '</div>'
        : '') +
      modes
        .map((key) => {
          const selected = list.filter((g) => section(g) === key && (!first || !featured.includes(g.id)))
          if (!selected.length) return ''
          const [name, desc] = groups[key]
          return `<section class="shelf-section"><div class="shelf-title"><h2>${key === 'economics' ? '<a href="/economics/">Economics →</a>' : first ? 'More ' + name.toLowerCase() : name}</h2><span>${current === 'all' ? desc : selected.length + ' available'}</span></div><div class="entry-grid">${selected.map((g) => tile(g)).join('')}</div></section>`
        })
        .join('')
    if (!list.length) {
      shelves.innerHTML =
        '<p class="no-results">No matches here. <button type="button">Clear filters</button> or <a href="/">browse all collections</a>.</p>'
      shelves.querySelector('button').onclick = () => {
        search.value = skill.value = ''
        size.value = '0'
        show()
        search.focus()
      }
    }
    if (list.includes(workspace))
      shelves.insertAdjacentHTML(
        'beforeend',
        `<aside class="storage-info"><b>Returning to Analytica?</b> <a href="/analytica/tutor">Reopen a workspace</a> on the host’s original browser. The host keeps a backup there and can restore it if the server sleeps.</aside>`,
      )
  }
  search.oninput = skill.onchange = size.onchange = show
  show()
}
