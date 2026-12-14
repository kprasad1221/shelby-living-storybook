// Seconds on a visible simulation clock. Hold one live reservation per pool.
// No dependency on a renderer, storage or the application's random stream.
function order(seed, key, round, choices) {
  let n = (seed >>> 0) ^ Math.imul(round + 1, 0x9e3779b1)
  for (const ch of key) n = Math.imul(n ^ ch.codePointAt(0), 16777619)
  const out = choices.slice()
  for (let i = out.length - 1; i > 0; i--) {
    n ^= n << 13
    n ^= n >>> 17
    n ^= n << 5
    const j = (n >>> 0) % (i + 1)
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

export function repertoire(seed = 1) {
  const bags = new Map(), recent = new Map()
  function reserve(key, choices, {family = key, prefer = []} = {}) {
    if (!choices.length || new Set(choices).size !== choices.length ||
        choices.some(c => typeof c !== 'string' || !c)) throw Error('Use distinct, named choices')
    const ids = JSON.stringify([...choices].sort())
    const bag = bags.get(key) ?? {ids, round: 0, queue: [], owner: null}
    if (bag.ids !== ids) throw Error('Give a different eligible set a different key')
    bags.set(key, bag)
    if (!bag.queue.length) bag.queue = order(seed, key, bag.round++, choices)
    // A retry keeps its choice, but earns its own evidence from scratch.
    if (!bag.owner) {
      const score = c => (c !== bag.last ? 4 : 0) + (c !== recent.get(family) ? 2 : 0)
        + Number(prefer.includes(c))
      const best = bag.queue.reduce((a,b) => score(b) > score(a) ? b : a)
      bag.queue.unshift(...bag.queue.splice(bag.queue.indexOf(best), 1))
    }
    const ticket = {key, family, name: bag.queue[0], seen: false, frames: 0, seconds: 0}
    bag.owner = ticket
    return ticket
  }
  // Call after presenting a frame. 'visible' means the defining part
  // (e.g. the second hop) is legible. 'finish' can be a later landing.
  function present(ticket, time, {visible, finish, active = true, minSeconds = .155}) {
    const bag = bags.get(ticket?.key)
    if (!bag || bag.owner !== ticket || ticket.seen) return false
    if (!Number.isFinite(time) || !Number.isFinite(minSeconds) || minSeconds < 0)
      throw Error('Use finite seconds')
    if (ticket.at !== undefined && time <= ticket.at) return false
    const gap = time - ticket.at
    ticket.at = time
    if (!active || gap > .34) {
      ticket.frames = ticket.seconds = 0
      ticket.previous = false
    }
    if (!active) return false
    if (visible) {
      if (ticket.previous) ticket.seconds += Math.min(gap, .12)
      ticket.frames++
    }
    ticket.previous = visible
    if (!finish || ticket.frames < 3 || ticket.seconds < minSeconds) return false
    ticket.seen = true
    bag.last = bag.queue.shift()
    recent.set(ticket.family, ticket.name)
    bag.owner = null
    return true
  }
  return {reserve, present}
}
