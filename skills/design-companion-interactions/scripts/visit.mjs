// Dispatch accepted inputs here. Keep pointer sampling and drawing outside.
export const ritual = zone => ['flank','belly','back'].includes(zone) ? 'side' : zone

export function visit() {
  const levels = new Map()
  let serial = 0, owner = null
  const owns = cue => Boolean(cue && owner === cue)
  const level = zone => levels.get(ritual(zone)) ?? 0
  function begin(zone, {food = false} = {}) {
    const key = ritual(zone)
    // Accent an unfinished finale. Don't re-enter the jumping state.
    if (!food && owner?.key === key && owner.level === 3 &&
        owner.accepted && !owner.food && !owner.landed) {
      owner.accents++
      return owner
    }
    owner = {id: ++serial, key, food, level: Math.min(3, level(key) + 1),
      accepted: false, accents: 0, landed: false}
    return owner
  }
  function accept(cue) {
    if (!owns(cue) || cue.accepted) return false
    cue.accepted = true
    levels.set(cue.key, cue.level)
    return true
  }
  function end(cue) {
    if (!owns(cue)) return false
    owner = null
    return true
  }
  return {level, begin, accept, owns, end, get current() { return owner }}
}

// The same triangle and barycentric coordinates locate a point in two
// poses. Provide vertices as [x,y,z] in one coordinate system per call.
export function anchor(vertices, [a,b,c], weights) {
  if (weights.length !== 3 || weights.some(x => !Number.isFinite(x) || x < -1e-5)
      || Math.abs(weights.reduce((x,y) => x + y, 0) - 1) > 1e-5)
    throw Error('Invalid triangle weights')
  return [0,1,2].map(i => vertices[a][i]*weights[0] +
    vertices[b][i]*weights[1] + vertices[c][i]*weights[2])
}

// A dwell latch for a drag. Cancel by discarding it on pointer loss.
export function dwell({enter = .54, exit = .43, duration = .56} = {}) {
  if (!(enter > exit && duration > 0)) throw Error('Check the proximity band')
  let since = null, fired = false
  return (proximity, now) => {
    if (fired) return false
    if (proximity < exit) since = null
    if (since === null && proximity >= enter) since = now
    return fired = since !== null && now - since >= duration
  }
}

// A small second-level accent. Offsets use projected head radii.
// Sample from the owner's contact time, so a cancelled cue leaves no timer.
export function petals(zone,level,age,reduced = false) {
  if (level < 2 || reduced || age < .2 || age >= 1.31) return []
  const out=[]
  for (let i=0;i<6;i++) {
    const t=(age-.2-.045*i)/.88
    if (t<0 || t>=1) continue
    const side=i%2 ? 1 : -1
    const row=Math.floor(i/2)
    out.push({side, x:side*(1.04+.5*t+.11*row),
      y:(zone==='crown'?-.57:.01)-.14*row-.52*t+.13*t*t,
      angle:side*(t*1.45+.83*row), size:Math.sin(Math.PI*t)**.7})
  }
  return out
}
