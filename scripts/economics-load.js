// Run locally with node scripts/economics-load.js. Never targets a deployed classroom.
import WebSocket from 'ws'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { setTimeout as delay } from 'node:timers/promises'
import assert from 'node:assert/strict'
import { sample, group } from '../apps/economics/engine.js'

const server = spawn(process.execPath, ['server.js'], {
  env: { ...process.env, PORT: '0' },
  stdio: ['ignore', 'pipe', 'inherit'],
})
try {
  const [line] = await once(server.stdout, 'data')
  const url = 'ws://127.0.0.1:' + String(line).trim().split(' ').pop() + '/play?app=economics'
  for (const [id, cap] of [
    ['market', 20],
    ['bank', 5],
    ['graph', 8],
    ['econ-circles', 10],
    ['observatory', 20],
  ]) {
    const start = Date.now(),
      clients = [],
      errors = []
    const wait = async (fn) => {
      const time = Date.now()
      while (!fn()) {
        if (errors.length) throw Error(errors[0])
        if (Date.now() - time > 12000) throw Error('Timed out ' + fn)
        await delay(25)
      }
    }
    function open(msg, expectFull = false) {
      const ws = new WebSocket(url)
      clients.push(ws)
      ws.post = (data) => ws.send(JSON.stringify(data))
      ws.on('open', () => ws.post(msg))
      ws.on('error', (e) => errors.push(e.message))
      ws.on('message', (buf) => {
        const m = JSON.parse(buf)
        if (m.error) {
          if (expectFull) ws.rejection = m.error
          else errors.push(m.error)
        }
        if (m.room) ws.r = m.room
      })
      return ws
    }
    try {
      const tutor = open({ type: 'create', mode: 'class', id, k: 0, name: 'Tutor', cap })
      await wait(() => tutor.r)
      const code = tutor.r.code
      const all = Array.from({ length: 200 }, (_, i) =>
        open({ type: 'join', name: 'Student ' + i, code }),
      )
      await wait(() => all.every((s) => s.r?.total === 200))
      const extra = open({ type: 'join', code, name: 'Extra' }, true)
      await wait(() => extra.rejection)
      assert.match(extra.rejection, /full/)
      tutor.post({ type: 'start' })
      await wait(() => all.every((s) => s.r.board) && tutor.r.groups)
      assert.equal(tutor.r.groups.length, 200 / cap)
      const leads = all.filter((s) => s.r.board.lead)
      assert.equal(leads.length, 200 / cap)
      for (const s of leads) s.post({ type: 'chat', seq: 0, text: 'Only group ' + s.r.number })
      await wait(() => all.every((s) => s.r.board.chat.length))
      for (const s of all) {
        assert.equal(s.r.board.players.length, cap)
        assert.deepEqual(s.r.board.chat, [{ i: 0, text: 'Only group ' + s.r.number }])
      }
      while (all[0].r.board.phase < 3) {
        const { seq, phase } = all[0].r.board
        for (const s of all) {
          const b = s.r.board
          const fields = phase
            ? { choice: 1, peer: (b.me + 1) % cap, text: 'Our data point to the same conclusion.' }
            : id === 'market'
              ? { price: b.my.limit }
              : sample(group(id, 0, b.players), b.me)
          s.post({ type: 'submit', seq, ...fields })
        }
        await wait(
          () =>
            tutor.r.groups.every((g) => g.seq === seq && g.done === cap) &&
            all.every((s) => s.r.board.players.every((p) => p.done)),
        )
        for (const s of all) {
          const b = s.r.board
          if (!phase && id !== 'market') assert.deepEqual(Object.keys(b.posts), [String(b.me)])
          if (phase === 1) assert.deepEqual(Object.keys(b.votes), [String(b.me)])
        }
        if (cap === 20) await delay(515)
        for (const s of leads) {
          const number = s.r.number
          const sender = cap === 20 ? tutor : s
          sender.post({ type: 'next', number, seq, memo: 'Conclusion from group ' + number })
        }
        await wait(() => all.every((s) => s.r.board.seq === seq + 1))
      }
      for (const s of all) assert.equal(s.r.board.memo, 'Conclusion from group ' + s.r.number)
      assert.deepEqual(errors, [])
      tutor.post({ type: 'close' })
      await wait(() => all.every((s) => s.readyState === 3))
      console.log(id, 200 / cap + ' groups of ' + cap, 'completed in', Date.now() - start, 'ms')
    } finally {
      for (const s of clients) s.terminate()
    }
  }
} finally {
  server.kill()
}
