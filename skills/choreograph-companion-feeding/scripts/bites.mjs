// Offer -> lip contact -> chew -> next piece. Each offer has its own
// identity. A stale pointer-up cannot consume the next portion.
export const styles = ['pluck','nibble','tuck']
const ease = (a,b,t) => {
  const x = Math.min(1, Math.max(0,(t-a)/(b-a)))
  return x*x*(3-2*x)
}
const pulse = (x,c,w) => Math.exp(-(((x-c)/w)**2))

export function plate({flavor, pieces = 1, honey = false}) {
  if (![1,2,4].includes(pieces)) throw Error('Choose a whole, halves or quarters')
  let left = pieces, active = null, phase = 'ready'
  function offer() {
    if (phase !== 'ready') return null
    phase = 'offer'
    return active = Object.freeze({flavor, honey, piece: pieces-left+1, fraction: 1/pieces})
  }
  function withdraw(piece) {
    if (active !== piece || phase !== 'offer') return false
    active = null
    phase = 'ready'
    return true
  }
  function contact(piece) {
    if (active !== piece || phase !== 'offer') return 0
    phase = 'chew'
    left--
    return piece.fraction
  }
  function finish(piece) {
    if (active !== piece || phase !== 'chew') return false
    active = null
    phase = left ? 'ready' : 'done'
    return true
  }
  return {offer, withdraw, contact, finish, get left(){return left}, get phase(){return phase}}
}

// Zero is first lip contact. 'size' is a visual fraction of this piece,
// never the dose. Hold a second nibble at the lip without spawning food.
export function bite(style, age, {small = false, reduced = false} = {}) {
  if (!styles.includes(style)) throw Error('Unknown bite')
  const duration = reduced ? .255 : ({pluck:.27, nibble:.568, tuck:.419})[style]*(small?.79:1)
  const x = age/duration
  const twice = !reduced && style === 'nibble'
  const tuck = !reduced && style === 'tuck'
  const size = twice ? 1-.47*ease(.02,.34,x)-.53*ease(.59,1,x) : 1-ease(0,1,x)
  const peek = twice ? .8*pulse(x,.53,.15) : 0
  const open = 1-ease(0,twice?.25:.62,x)
  const blink = ease(tuck?-.22:0,twice?.22:.48,x)*(1-peek)
  const swallow = age-duration
  const rest = tuck ? .16 : .035
  return {
    duration, size: Math.max(0,size),
    gape: (small?.62:.9)*Math.max(open,peek),
    closed: blink*(1-ease(rest,rest+.145,swallow)),
    cheek: (tuck?.88:.38)*ease(.15,.95,x)*(1-ease(.07,.42,swallow)),
    tail: reduced ? 0 : .21*pulse(swallow,.19,.133)
  }
}

// Attach the mark to the posed lip, independently of the disposable fruit.
export const traceOpacity = age => ease(.06,.26,age)*(1-ease(82,100,age))
