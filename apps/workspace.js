import { Room } from './analytica/lib/room.js'
const rooms = new Map()
function send(ws, msg) {
  if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(msg))
}

function broadcast(code) {
  const entry = rooms.get(code)
  if (!entry) return
  for (const [ws, viewer] of entry.sockets) send(ws, { t: 'state', state: entry.room.view(viewer) })
  // Only send the backup to the owner. Keep it current even on an immediate tab close.
  for (const [ws, v] of entry.sockets)
    if (v.role === 'tutor' && !ws.practice) send(ws, { t: 'snapshot', snapshot: entry.room.snapshot() })
}

function connect(ws, newCode, inUse) {
  let code = null,
    viewer = null,
    owner = null
  let bucket = { n: 0, at: Date.now() }
  const detach = () => {
    const old = rooms.get(code)
    if (!old) return
    old.sockets.delete(ws)
    if (viewer?.role === 'student' && ![...old.sockets.values()].some((v) => v.id === viewer.id)) {
      old.room.setConnected(viewer.id, false)
      broadcast(code)
    }
    code = null
    viewer = null
  }
  const attach = (c, v) => {
    if (code && code !== c) detach()
    rooms.get(c).sockets.set(ws, v)
    code = c
    viewer = v
  }
  const requireOwner = () => {
    if (!owner) throw Error('Open the workspace from the browser that created it.')
  }
  ws.on('message', (data) => {
    let msg
    try {
      msg = JSON.parse(data)
    } catch {
      return
    }
    if (!msg || typeof msg.t !== 'string') return
    // Simple flood control: 12 messages per 3 seconds.
    const now = Date.now()
    if (now - bucket.at > 3000) bucket = { n: 0, at: now }
    if (++bucket.n > 12 && msg.t !== 'typing')
      return send(ws, { t: 'error', message: 'Slow down a little.' })
    if (bucket.n > 30) return

    try {
      if (
        viewer &&
        viewer.role !== 'tutor' &&
        ['create', 'restore', 'tutor-open', 'join', 'rejoin', 'watch'].includes(msg.t)
      )
        throw Error('Already in a room.')
      switch (msg.t) {
        case 'tutor-hello': {
          if (owner || typeof msg.token !== 'string' || !/^[a-f0-9-]{36}$/.test(msg.token))
            throw Error('Use your original host browser.')
          owner = msg.token
          return send(ws, { t: 'auth', ok: true })
        }
        case 'create': {
          requireOwner()
          const c = newCode()
          const room = new Room({
            code: c,
            activity: msg.activity,
            activities: msg.activities,
            className: msg.className,
          })
          if (msg.study) room.setPhase('discuss')
          rooms.set(c, { room, owner, practice: ws.practice, sockets: new Map() })
          attach(c, { role: 'tutor' })
          send(ws, { t: 'created', code: c, key: room.tutorKey })
          return broadcast(c)
        }
        case 'tutor-open': {
          requireOwner()
          const c = String(msg.code || '').toUpperCase()
          const entry = rooms.get(c)
          if (!/^[A-Z]{4}$/.test(c)) throw Error('Invalid room code.')
          if (!entry) return send(ws, { t: 'missing', code: c })
          if (entry.owner !== owner || entry.practice !== ws.practice)
            throw Error('Only the original host can reopen this workspace.')
          attach(c, { role: 'tutor' })
          return broadcast(c)
        }
        case 'restore': {
          requireOwner()
          const snap = msg.snapshot || {}
          const c = String(snap.code || '').toUpperCase()
          if (!/^[A-Z]{4}$/.test(c)) throw new Error("That backup can't be used.")
          if (inUse(c) || ws.practice) throw Error('That code is already in use. Try later.')
          newCode() // apply the shared capacity limit
          const room = Room.restore(snap)
          if (!room.slot) throw Error('Invalid backup.')
          rooms.set(c, { room, owner, practice: '', sockets: new Map() })
          send(ws, { t: 'restored' })
          attach(c, { role: 'tutor' })
          return broadcast(c)
        }
        case 'join': {
          const c = String(msg.code || '')
            .trim()
            .toUpperCase()
          const entry = rooms.get(c)
          if (!entry || entry.practice !== ws.practice)
            throw new Error('There is no session with that code. Check it with your tutor.')
          if (entry.room.students.size >= 120) throw new Error('This session is full.')
          const s = entry.room.addStudent(msg.name)
          attach(c, { role: 'student', id: s.id })
          send(ws, { t: 'joined', code: c, id: s.id, token: s.token })
          return broadcast(c)
        }
        case 'rejoin': {
          const c = String(msg.code || '').toUpperCase()
          const entry = rooms.get(c)
          const s = entry?.room.student(msg.id)
          if (!entry || entry.practice !== ws.practice || !s || s.token !== msg.token)
            return send(ws, { t: 'gone' })
          entry.room.setConnected(s.id, true)
          attach(c, { role: 'student', id: s.id })
          send(ws, { t: 'joined', code: c, id: s.id, token: s.token })
          return broadcast(c)
        }
        case 'watch': {
          const c = String(msg.code || '').toUpperCase()
          if (!rooms.has(c) || rooms.get(c).practice !== ws.practice) return send(ws, { t: 'gone' })
          attach(c, { role: 'projector' })
          return send(ws, { t: 'state', state: rooms.get(c).room.view(viewer) })
        }
      }

      const entry = rooms.get(code)
      if (!entry || !viewer || !entry.sockets.has(ws)) return
      const room = entry.room
      const author = viewer.role === 'tutor' ? 'tutor' : viewer.role === 'student' ? viewer.id : null
      if (!author) return
      const tutorOnly = () => {
        if (viewer.role !== 'tutor') throw new Error('Only the tutor can do that.')
      }

      switch (msg.t) {
        case 'thread': {
          const t = room.createThread(author, msg)
          send(ws, { t: 'posted', threadId: t.id, ref: msg.ref })
          break
        }
        case 'reply':
          room.reply(author, msg.threadId, msg.text)
          break
        case 'delete':
          room.deleteComment(author, msg.threadId, msg.commentId)
          break
        case 'typing': {
          if (room.phase !== 'discuss') return
          for (const [other, v] of entry.sockets) {
            if (other === ws) continue
            if (v.role === 'projector') continue
            send(other, { t: 'typing', threadId: msg.threadId, name: room.displayName(author, v) })
          }
          return
        }
        case 'phase':
          tutorOnly()
          room.setPhase(msg.phase)
          if (msg.minutes) room.setTimer(msg.minutes)
          break
        case 'timer':
          tutorOnly()
          room.setTimer(msg.minutes)
          break
        case 'addtime':
          tutorOnly()
          room.addTime(msg.minutes)
          break
        case 'names':
          tutorOnly()
          room.namesHidden = !!msg.hidden
          break
        case 'follow':
          tutorOnly()
          room.setFollow(msg.p)
          break
        case 'spotlight':
          tutorOnly()
          room.setSpotlight(msg.threadId)
          break
        case 'delete-thread':
          tutorOnly()
          room.deleteThread(msg.threadId)
          break
        case 'switch':
          tutorOnly()
          room.switchTo(msg.index)
          break
        case 'add-activity':
          tutorOnly()
          room.switchTo(room.addActivity(msg.activity))
          break
        case 'end': {
          tutorOnly()
          for (const [other] of entry.sockets) send(other, { t: 'gone' })
          rooms.delete(code)
          return
        }
        default:
          return
      }
      room.touched = Date.now()
      broadcast(code)
    } catch (err) {
      send(ws, { t: 'error', message: err.message, ref: msg.ref })
    }
  })

  ws.on('close', detach)
}
setInterval(() => {
  for (const [code, r] of rooms) {
    if (!r.sockets.size && Date.now() - r.room.touched > (r.practice ? 30000 : 90 * 86400000))
      rooms.delete(code)
  }
}, 25000).unref()
const files = {
  '': 'index.html',
  join: 'room.html',
  tutor: 'tutor.html',
  projector: 'projector.html',
  'styles.css': 'styles.css',
}
for (const name of ['intro', 'projector', 'common', 'reader', 'sample', 'student', 'tutor'])
  files['js/' + name + '.js'] = 'js/' + name + '.js'
export const analytica = { rooms, connect, files }
