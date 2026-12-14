// Seconds, radians and model units. Positive lift is above the floor.
// Sample at event-relative time, so changing the frame rate keeps the pose.
const clip = x => Math.max(0, Math.min(1, x))
export function ease(a, b, t) {
  const x = clip((t - a) / (b - a))
  return x*x*(3 - 2*x)
}
export const pulse = (t, center, width) => Math.exp(-(((t-center)/width)**2))
export const hold = (t,a,b,c,d) => ease(a,b,t)*(1-ease(c,d,t))

// Compute a pair ONCE each frame. Both the painted lid and the surface
// under it should use this value. Mirror iris placement separately.
export function blinkPair(previous, target, dt, reduced = false) {
  const raw = reduced ? clip(target) :
    clip(target) + (previous - clip(target))*Math.exp(-32*Math.max(0,dt))
  const closed = raw > .96 ? 1 : raw < .001 ? 0 : raw
  return {closed, left: closed, right: closed}
}

// A grounded dance, scored around a 2.4 second gesture. Yaw follows
// attention once, while the feet and distal parts carry the faster rhythm.
export function dance(seconds, side = 1, reduced = false) {
  const t = seconds
  const beat = x => pulse(x,.27,.14)-pulse(x,.61,.16)+
    .82*pulse(x,.94,.16)-.62*pulse(x,1.95,.19)
  const rise = hold(t,.83,1.23,1.55,2.08)
  const amount = reduced ? 0 : hold(t,0,.18,2.06,2.4)
  const twist = beat(t)*side*amount
  const look = x => side*hold(x,.04,.39,1.62,2.29)
  return {
    gaze: look(t+.09), yaw: .31*look(t)*amount,
    chest: .20*rise*amount, tilt: .038*twist,
    leftPaw: .09*Math.max(0,twist), rightPaw: .09*Math.max(0,-twist),
    tail: .44*side*beat(t-.14)*amount,
    blink: hold(t,.35,.46,.58,.76)+hold(t,1.8,1.94,2.03,2.19)
  }
}

// Supply final projected or world-space measurements, in consistent units.
// Strip camera motion before comparing runs. Drift concerns planted pads only.
export function measure(rows) {
  if (rows.length < 2) throw Error('Need consecutive samples')
  const out = {pitchTravel:0, lateralTravel:0, lidMismatch:0, soleDrift:0, maxGap:0}
  let previous
  for (const {time, pitch, x, left, right, planted} of rows) {
    if (!Array.isArray(planted) ||
        ![time,pitch,x,left,right,...planted].every(Number.isFinite))
      throw Error('Malformed landmark sample')
    if (previous) {
      if (time <= previous.time) throw Error('Time must increase')
      const d = pitch-previous.pitch
      out.pitchTravel += Math.abs(Math.atan2(Math.sin(d),Math.cos(d)))
      out.lateralTravel += Math.abs(x-previous.x)
      out.maxGap = Math.max(out.maxGap,time-previous.time)
    }
    out.lidMismatch = Math.max(out.lidMismatch,Math.abs(left-right))
    out.soleDrift = Math.max(out.soleDrift,...planted.map(Math.abs))
    previous = {time,pitch,x}
  }
  return out
}
