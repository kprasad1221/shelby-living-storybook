// One visit. Advance only with visible simulation time. Validated bite
// fractions come from the contact owner. Quiet can affect the next look.
const clamp = x => Math.max(0,Math.min(1,x))
const approach = (x, amount) => 1-(1-x)*Math.exp(-amount)

export function attention() {
  let warmth = .18, fill = 0, company = 0, sinceMeal = Infinity
  let quiet = 0, full = false, dreamAvailable = false, current = null, turn = 0
  function interrupt() { quiet = 0; current = null }
  function feed(fraction) {
    if (!(fraction > 0 && fraction <= 1)) throw Error('Expected an accepted portion')
    interrupt()
    fill = clamp(fill + .34*fraction)
    sinceMeal = 0
    if (fill >= .57) full = dreamAvailable = true
  }
  function advance(seconds, {busy = false, pressure = 0, visible = true} = {}) {
    if (!visible) return current
    const dt = Math.min(.13, Math.max(0,seconds))
    const digestion = Math.min(dt,Math.max(0,sinceMeal+dt-18))
    sinceMeal += dt
    fill = clamp(fill-.0028*digestion)
    if (fill < .49) full = dreamAvailable = false
    if (busy || pressure > 0) {
      warmth = approach(warmth,.32*clamp(pressure)*dt)
      interrupt()
      return null
    }
    quiet += dt
    company = approach(company,dt/13)
    if (current && quiet-current.start >= current.length) {
      current = null
      quiet = 0
    }
    if (!current && quiet >= (dreamAvailable ? 3.05 : 4)) {
      const flower = fill >= .245 && warmth > .38 ? 'sniff' : 'inspect'
      const kind = dreamAvailable ? 'dream' : turn++ % 2 ? 'follow' : flower
      // Fix the target and the duration for this entire gesture.
      current = {kind, start:quiet, length:kind==='dream'?4.6:2.65,
        lift:kind==='sniff'?.18:.52, familiar:company>.5}
      if (kind==='dream') dreamAvailable = false
    }
    return current
  }
  return {feed, advance, interrupt, get state(){return {fill, warmth, full, company, quiet}}}
}
