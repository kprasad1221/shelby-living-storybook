// All measurements are CSS pixels in one local coordinate system.
const clamp = (x,a,b) => Math.min(b,Math.max(a,x))
export function intersects(a,b,gap = 0) {
  return a.x < b.x+b.w+gap && b.x < a.x+a.w+gap &&
    a.y < b.y+b.h+gap && b.y < a.y+a.h+gap
}

// Reserve the tail and ink margin. An empty result asks the caller to
// use a dedicated caption strip outside the stage.
export function place({width,height,ink,face,avoid = [],previous,gap = 14}) {
  const {w,h} = ink
  if (w+gap*2>width || h+gap*2>height) return null
  const mid = face.x+face.w/2
  const middle = face.y+(face.h-h)/2
  const candidates = [
    ['above',mid-w/2,face.y-h-gap*2],
    ['right',face.x+face.w+gap*2,middle],
    ['left',face.x-w-gap*2,middle],
    ['below',mid-w/2,face.y+face.h+gap*2],
    ['upper-right',width-w-gap,gap],['upper-left',gap,gap]
  ]
  let best = null
  for (const [side,x,y] of candidates) {
    const box = {side,x:clamp(x,gap,width-w-gap),y:clamp(y,gap,height-h-gap),w,h}
    if ([face,...avoid].some(r=>intersects(r,box,gap))) continue
    const dx = mid-(box.x+w/2), dy = face.y+face.h*.65-(box.y+h/2)
    const score = Math.hypot(dx,dy)+(side===previous?-32:0)
    if (!best || score<best.score) best = {...box,score,angle:Math.atan2(dy*w,dx*h)}
  }
  return best
}

// Plan the whole line before revealing the first word. Preserve a hold
// for reading and return null if even an instant line won't fit.
export function words(text, duration, {reduced = false, beat = .105, hold = .6} = {}) {
  const parts = text.trim().split(/\s+/u).filter(Boolean)
  if (!parts.length || duration < hold) return null
  const step = reduced || parts.length===1 ? 0 :
    Math.max(0,Math.min(beat,(duration-hold-.12)/(parts.length-1)))
  return parts.map((word,i)=>({word,start:i*step}))
}

// A continuous SVG outline with the pointer cut into the same curve.
// Inset the text within the ellipse, and keep viewBox overflow visible.
export function contour(w,h,angle,voice='warm') {
  const rx=w/2, ry=h/2, points=[]
  const dream = voice==='dream'
  const n = dream?10:voice==='laugh'?7:5
  const amp = dream?.047:voice==='laugh'?.022:.01
  const at = (a,extend=0) => {
    const r=1+amp*Math.cos(n*a+.33)
    const dx=rx*Math.cos(a),dy=ry*Math.sin(a)
    const k=r+extend/Math.hypot(dx,dy)
    return [+(rx+k*dx).toFixed(2),+(ry+k*dy).toFixed(2)]
  }
  const half=dream?0:Math.min(.23,8/Math.hypot(rx*Math.sin(angle),ry*Math.cos(angle)))
  for(let i=0;i<=80;i++) points.push(at(angle+half+(2*Math.PI-2*half)*i/80))
  let d='M'+points[0]
  for(let i=1;i<80;i+=2) d+=' Q'+points[i]+' '+points[i+1]
  if(!dream) d+=' Q'+at(angle-half*.49,1)+' '+at(angle,10)+' Q'+at(angle+half*.09,2)+' '+points[0]
  return d+' Z'
}
