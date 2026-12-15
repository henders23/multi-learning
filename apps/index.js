import { economics } from './economics/rooms.js'
import { Game as Imposter } from './imposter/lib/game.js'
import { Game as Upgrade } from './upgrade/lib/game.js'
import { loadSubjects as imposterContent } from './imposter/lib/content.js'
import { loadSubjects as upgradeContent } from './upgrade/lib/content.js'
import { analytica } from './workspace.js'
import { fileURLToPath } from 'node:url'

function writing(id, Game, load) {
  const SUBJECTS = load(fileURLToPath(new URL('./' + id + '/content/', import.meta.url)))
  const rooms = new Map()
  function send(ws, msg) {
    if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(msg))
  }

  function broadcast(code) {
    const room = rooms.get(code)
    if (!room) return
    for (const [ws, pid] of room.sockets) send(ws, { t: 'state', state: room.game.view(pid) })
  }

  function afterChange(code, before) {
    const room = rooms.get(code)
    if (!room) return
    broadcast(code)
  }

  function connect(ws, newCode) {
    let code = null
    let pid = null
    let messages = 0,
      since = 0

    ws.on('message', (data) => {
      if (Date.now() - since > 1000) {
        since = Date.now()
        messages = 0
      }
      if (++messages > 40 || data.length > 16384) return ws.close(1008)
      let msg
      try {
        msg = JSON.parse(data)
      } catch {
        return
      }
      try {
        if (pid && ['create', 'join', 'rejoin'].includes(msg.t)) throw Error('Leave your room first.')
        if (msg.t === 'create') {
          const subject = SUBJECTS.byId[msg.subject]
          if (!subject || !subject.ready) throw new Error("That subject isn't ready yet.")
          const c = newCode()
          const game = new Game({ code: c, subject })
          const p = game.addPlayer(msg.name)
          rooms.set(c, { game, practice: ws.practice, sockets: new Map([[ws, p.id]]) })
          code = c
          pid = p.id
          send(ws, { t: 'joined', code, playerId: pid, token: p.token })
          return broadcast(code)
        }
        if (msg.t === 'join') {
          const c = String(msg.code || '')
            .trim()
            .toUpperCase()
          const room = rooms.get(c)
          if (!room || ws.practice !== room.practice) throw new Error("There's no room with that code.")
          const p = room.game.addPlayer(msg.name)
          room.sockets.set(ws, p.id)
          code = c
          pid = p.id
          send(ws, { t: 'joined', code, playerId: pid, token: p.token })
          return broadcast(code)
        }
        if (msg.t === 'rejoin') {
          const room = rooms.get(String(msg.code || '').toUpperCase())
          const p = room?.game.player(msg.playerId)
          if (!room || ws.practice !== room.practice || !p || p.token !== msg.token)
            return send(ws, { t: 'gone' })
          room.sockets.set(ws, p.id)
          room.game.setConnected(p.id, true)
          code = room.game.code
          pid = p.id
          send(ws, { t: 'joined', code, playerId: pid, token: p.token })
          return broadcast(code)
        }

        const room = rooms.get(code)
        if (!room || !pid) return
        const g = room.game
        const before = g.phase
        g.touched = Date.now()
        switch (msg.t) {
          case 'settings':
            g.setSettings(pid, msg)
            break
          case 'start':
            g.start(pid)
            break
          case 'choose':
            g.choose(pid, msg.conceptId)
            break
          case 'tag':
            g.tag(pid, msg.entryId, msg.value)
            break
          case 'goal':
            g.setGoal(pid, msg.goal)
            break
          case 'draft':
            g.draft(pid, msg.text)
            break
          case 'submit':
            g.submit(pid, msg.text)
            break
          case 'vote':
            g.vote(pid, { place: msg.place, entryId: msg.entryId ?? null })
            break
          case 'guessGoal':
            g.guessGoal(pid, msg.entryId, msg.goal ?? null)
            break
          case 'lock':
            g.lock(pid)
            break
          case 'next':
            g.nextRound(pid)
            break
          case 'leave':
            g.removePlayer(pid)
            room.sockets.delete(ws)
            pid = null
            break
          default:
            return
        }
        afterChange(code, before)
      } catch (err) {
        send(ws, { t: 'error', message: err.message })
      }
    })

    ws.on('close', () => {
      const room = rooms.get(code)
      if (!room) return
      room.sockets.delete(ws)
      if (pid && ![...room.sockets.values()].includes(pid)) {
        const before = room.game.phase
        room.game.setConnected(pid, false)
        afterChange(code, before)
      }
    })
  }

  // Deadlines, and clearing out old rooms.
  setInterval(() => {
    const now = Date.now()
    for (const [code, room] of rooms) {
      const before = room.game.phase
      if (room.game.tick()) afterChange(code, before)
      if (
        now - room.game.touched > (room.practice ? 30000 : 3 * 60 * 60 * 1000) &&
        room.sockets.size === 0
      )
        rooms.delete(code)
    }
  }, 1000).unref()

  return {
    rooms,
    connect,
    subjects: SUBJECTS.list,
    files: { '': 'index.html', 'styles.css': 'styles.css', 'app.js': 'app.js' },
  }
}
export const apps = {
  economics,
  imposter: writing('imposter', Imposter, imposterContent),
  upgrade: writing('upgrade', Upgrade, upgradeContent),
  analytica,
}
export function appFor(code) {
  return Object.keys(apps).find((id) => apps[id].rooms.has(code))
}
export const occupied = () => Object.values(apps).reduce((n, app) => n + app.rooms.size, 0)
