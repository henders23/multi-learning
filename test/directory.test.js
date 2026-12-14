import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import WebSocket from 'ws'

async function start(t) {
  const child = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT: '0' } })
  t.after(() => child.kill())
  const [line] = await once(child.stdout, 'data')
  const base = '127.0.0.1:' + line.toString().trim().split(' ').pop()
  return async (app = '', practice = '') => {
    const ws = new WebSocket('ws://' + base + '/play?' + new URLSearchParams({ app, practice }))
    t.after(() => ws.terminate())
    await once(ws, 'open')
    const buffer = []
    ws.on('message', (d) => buffer.push(JSON.parse(d)))
    return async (data, match = () => true) => {
      if (data) ws.send(JSON.stringify(data))
      for (;;) {
        while (buffer.length) {
          const item = buffer.shift()
          if (match(item)) return item
          if (item.error || item.t === 'error') assert.fail(JSON.stringify(item))
        }
        await once(ws, 'message')
      }
    }
  }
}
test(
  'Shared join codes route writers, students and test seats separately',
  { timeout: 10000 },
  async (t) => {
    const connect = await start(t)
    const home = await connect()
    for (const app of ['imposter', 'upgrade']) {
      const host = await connect(app)
      const { code } = await host({ t: 'create', subject: 'law', name: 'Ana' })
      assert.match(code, /^[A-Z]{4}$/)
      assert.equal((await home({ type: 'join', name: 'Bea', code })).destination, app)
      const reader = await connect(app)
      assert.equal((await reader({ t: 'join', name: 'Bea', code })).t, 'joined')
      const state = await host({ t: 'start' }, (m) => m.state?.phase === 'choosing')
      assert.equal(state.state.players.length, 2)
      const practice = await connect(app, randomUUID())
      assert.equal((await practice({ t: 'join', code, name: 'Test' })).t, 'error')
    }
    const bench = await connect('', randomUUID())
    const { room } = await bench({ type: 'create', lesson: 'circles', name: 'Host' })
    assert.match((await home({ type: 'join', name: 'Reader', code: room.code })).error, /private test/)
  },
)

test(
  'Workspace privilege, live discussion and recovery after server restart',
  { timeout: 10000 },
  async (t) => {
    let connect = await start(t)
    const token = randomUUID()
    const host = await connect('analytica')
    await host({ t: 'tutor-hello', token })
    const { code } = await host({
      t: 'create',
      study: true,
      activities: [{ title: 'Claim', text: 'Evidence matters.' }],
    })
    assert.equal((await host(null)).state.phase, 'discuss')
    const home = await connect()
    assert.equal((await home({ type: 'join', code, name: 'Ben' })).destination, 'analytica')
    const intruder = await connect('analytica')
    await intruder({ t: 'tutor-hello', token: randomUUID() })
    assert.equal((await intruder({ t: 'tutor-open', code })).t, 'error')
    const reader = await connect('analytica')
    const credentials = await reader({ t: 'join', code, name: 'Ben' })
    const { state } = await reader(null)
    assert.equal(state.tutorKey, undefined)
    await reader({ t: 'thread', text: 'Which source?', p: 0, start: 0, end: 8 })
    const { snapshot } = await host(null, (m) => m.snapshot?.slots[0].threads.length === 1)
    assert.equal((await intruder({ t: 'restore', snapshot })).t, 'error')
    connect = await start(t)
    const next = await connect('analytica')
    await next({ t: 'tutor-hello', token })
    assert.equal((await next({ t: 'tutor-open', code })).t, 'missing')
    assert.equal((await next({ t: 'restore', snapshot })).t, 'restored')
    const returning = await connect('analytica')
    assert.equal((await returning({ ...credentials, t: 'rejoin' })).t, 'joined')
    const thread = (await returning(null)).state.threads[0]
    assert.equal(thread.comments[0].text, 'Which source?')
    assert.equal(thread.comments[0].mine, true)
  },
)
