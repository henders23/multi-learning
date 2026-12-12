import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import WebSocket from 'ws'

test(
  'Real sockets · private state, host permissions, refresh and game change',
  { timeout: 10000 },
  async (t) => {
    const child = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT: '0' } })
    t.after(() => child.kill())
    const [line] = await once(child.stdout, 'data')
    const port = String(line).trim().split(' ').pop()
    async function connect() {
      const ws = new WebSocket('ws://127.0.0.1:' + port + '/play')
      t.after(() => ws.terminate())
      await once(ws, 'open')
      return ws
    }
    async function request(ws, body) {
      const answer = once(ws, 'message')
      ws.send(JSON.stringify(body))
      return JSON.parse((await answer)[0])
    }
    const phone = new WebSocket('ws://127.0.0.1:' + port + '/play', {
      headers: { 'User-Agent': 'iPhone Mobile' },
    })
    const [err] = await once(phone, 'error')
    assert.match(err.message, /401/)
    const a = await connect(),
      b = await connect()
    const { room: h } = await request(a, { type: 'create', game: 'bias', topic: 0, name: 'Ada' })
    const { room: guest } = await request(b, { type: 'join', code: h.code, name: 'Bee' })
    assert.notEqual(guest.token, h.token)
    assert.ok(!JSON.stringify(guest).includes(h.token))
    assert.ok((await request(b, { type: 'start', seq: h.seq })).error)
    const { room: first } = await request(a, { type: 'start', seq: h.seq })
    assert.equal(first.stage, 'first')
    const c = await connect()
    const { room: other } = await request(c, { type: 'resume', code: h.code, token: guest.token })
    assert.notEqual(first.screen.cards[0][1], other.screen.cards[0][1])
    assert.ok(!JSON.stringify(first).includes(other.screen.cards[0][1]))
    assert.equal((await request(a, { type: 'lobby', seq: first.seq })).room.stage, 'lobby')
    const { room: next } = await request(a, {
      type: 'settings',
      seq: first.seq + 1,
      game: 'box',
      topic: 1,
    })
    assert.equal(next.game, 'box')
    assert.equal(next.players.length, 2)
  },
)
