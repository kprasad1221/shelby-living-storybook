// The same six portable modules run here and in the individual exercises.
import {visit} from '../../skills/design-companion-interactions/scripts/visit.mjs'
import {repertoire} from '../../skills/vary-companion-reactions/scripts/rotation.mjs'
import {plate, bite, styles, traceOpacity} from '../../skills/choreograph-companion-feeding/scripts/bites.mjs'
import {attention} from '../../skills/direct-companion-idles/scripts/attention.mjs'
import {blinkPair, dance, hold, pulse, ease} from '../../skills/animate-grounded-companions/scripts/motion.mjs'

const replies = {
  crown:[['A leaf pat!','Mmm…'],['That tickles.','Both leaves!'],['My feet knew first!','Up we go!','One more turn?']],
  nose:[['Pip!','A little tap.'],['Back for two?','Boop boop!'],['Stay here.','I fit right here.','Warm nose.']],
  berry:[['A little pop.','Cold inside!'],['A sip and a bite!','My cheeks are full.'],['I saved a drop.','My dancing berry!','Sweet to my toes!']]
}
const ends = {crown:['step','reach','hop'],nose:['nestle','peek','rub'],berry:['hop','step','reach']}
const openers=['peek','bow','curl','flick']
const lines={inspect:'A visitor?',sniff:'Smells like sun.',follow:'There you are.',dream:'A good leaf dream.'}
const approach = 1.05
export function picnic(seed=70) {
  const history=visit(), moves=repertoire(seed), rest=attention()
  let time=0, action=null, idle=null, slept=0, closed=0, mark=-200
  function stop() {
    if (!action) return
    const {cue,food,piece}=action
    if (food?.phase==='offer') food.withdraw(piece)
    if (food?.phase==='chew') food.finish(piece)
    history.end(cue)
    action=null
  }
  function start(key) {
    if (!Object.hasOwn(replies,key)) throw Error('Unknown gesture')
    if (key==='berry' && action?.food) {
      if (action.food.phase==='offer') stop()
      return
    }
    const previous=action
    const cue=history.begin(key,{food:key==='berry'})
    if(previous?.cue===cue) { action.echo=time; return }
    if(previous) stop() // stale owners cannot end the new cue
    idle=null
    rest.interrupt()
    const food=cue.food?plate({flavor:key}):null
    action={cue,food,piece:food?.offer(),start:time,echo:-100}
    if (food) action.bite=moves.reserve('bite.'+key,styles)
    else accept()
  }
  function accept() {
    const a=action,{cue,food}=a
    if(food){
      const portion=food.contact(a.piece)
      if(!portion)return
      rest.feed(portion)
      mark=time
    }
    if(!history.accept(cue))return
    const {key,level}=cue
    a.hit=time
    a.opening=moves.reserve('opening.'+key,openers)
    if(level===3)a.ending=moves.reserve('finish.'+key,ends[key],
      {family:key==='nose'?'palm':'dance'})
    a.line=moves.reserve('speech.'+key+level,replies[key][level-1])
    a.length=level===3?3.32:level===2?2.14:1.7
  }
  function frame(dt,{reduced=false}={}) {
    dt=Math.min(.1,Math.max(0,dt))
    time+=dt
    if(action?.food?.phase==='offer' && time-action.start>=approach)accept()
    if(action?.cue.accepted && time-action.hit>=action.length)stop()
    const touching=action?.cue.key==='crown' && time-action.start<.52
    const interest=rest.advance(dt,{busy:!!action,pressure:touching ? .95 : 0})
    if(interest!==idle){ idle=interest; slept=time }
    const a=action, key=a?.cue.key, level=a?.cue.level
    const age=a?time-(a.hit??a.start):time-slept
    const name=a?.opening?.name, ending=a?.ending?.name
    const p={x:0,y:0,z:0,tilt:0,yaw:0,nod:0,scale:1,tail:0,gaze:0,pawL:0,pawR:0,
      head:0,smile:0,cheek:0,fruit:0,reach:0,mark:traceOpacity(time-mark),
      text:'',key,level,age,serial:a?.cue.id,name,ending,idle:idle?.kind,reduced,voice:'warm',time}
    let blink=0
    if(!a){
      const drift=Math.sin(time*1.8)
      p.head=.018*drift
      blink=hold(time%4.13,2.65,2.75,2.81,2.97)
      if(idle){
        const nap=idle.kind==='dream',sniff=idle.kind==='sniff',follow=idle.kind==='follow'
        const k=hold(age,0,.57,idle.length-.52,idle.length)
        p.gaze=k*(follow?-Math.cos(age*1.9):-1)
        p.yaw=.38*p.gaze
        p.nod=k*(nap?.21:sniff?.18:.06)
        p.head=k*(nap?-.28:sniff?-.12:.09)
        p.scale=1-(nap?.14:.025)*k
        p.tail=.13*k
        if(nap||sniff)blink=k
        p.voice=nap?'dream':'warm'
        if(age<idle.length-.27) p.text=lines[idle.kind]
      }
    }else if(!a.cue.accepted){
      const t=age/approach
      p.text='For me?'
      p.fruit=1
      p.reach=ease(.01,.92,t)
      p.gaze=-.89*(1-p.reach)
      p.z=.22*ease(.52,1,t)
      p.nod=.14*ease(.48,.94,t)
      p.smile=.95*ease(.62,1,t)
    }else{
      const wave=pulse(age,.36,.17),accent=pulse(time-a.echo,.11,.076)
      const second=level>1?pulse(age,.79,.16):0
      p.text=age<a.length-.19?a.line.name:''
      p.voice=level===3?'laugh':'warm'
      p.tail=.32*wave+.51*second+.34*accent
      if(name==='peek')p.yaw=.32*wave
      if(name==='bow')p.nod=.21*wave
      if(name==='curl')p.pawL=.14*wave
      if(name==='flick')p.tail+=.77*pulse(age,.48,.16)
      p.smile=.38*wave+.68*second
      blink=Math.min(1,wave+second)
      if(key==='crown')p.head=-.15*wave-.09*second
      if(key==='nose')p.z=.27*wave+.35*second
      if(a.food){
        const b=bite(a.bite.name,age,{reduced})
        p.reach=1
        p.fruit=b.size
        p.z=.22*(1-ease(.42,.96,age))
        p.nod+=.14*(1-ease(.39,.82,age))
        p.cheek=b.cheek
        p.smile=b.gape+.39*second
        p.tail+=b.tail
        blink=b.closed
      }
      if(ending){
        const t=age-.83, high=hold(t,.04,.6,1.68,2.34)
        if(key==='nose'){
          p.z+=.42*high
          p.yaw+=high*(ending==='rub'?.43*Math.cos(t*2.3):.28)
          p.nod+=.13*high
          blink=Math.max(blink,high*(ending==='peek'?1-pulse(t,1.39,.23):1))
        }else if(ending==='step'){
          const d=dance(t,1,reduced)
          p.gaze=d.gaze;p.yaw+=d.yaw;p.tilt=d.tilt;p.head+=d.chest
          p.pawL+=d.leftPaw;p.pawR=d.rightPaw;p.tail+=d.tail
          blink=Math.max(blink,d.blink)
        }else if(ending==='hop'){
          const x=Math.max(0,Math.min(1,(t-.55)/.67))
          p.y=.46*4*x*(1-x)
          p.scale=1-.115*(pulse(t,.41,.114)+pulse(t,1.32,.12))
          p.tail+=.76*pulse(t,1.42,.17)
          blink=Math.max(blink,hold(t,1.19,1.31,1.57,1.98))
        }else{
          p.head+=.24*high;p.pawL+=.14*high;p.pawR=.18*high
          p.nod-=.14*high;p.tail+=high*.5
          blink=Math.max(blink,hold(t,.86,1.11,1.68,2))
        }
        p.smile+=.84*high
      }
    }
    if(reduced) {
      p.x=p.y=p.z=p.tilt=p.yaw=p.nod=p.tail=p.pawL=p.pawR=p.head=0
      p.scale=1
    }
    p.eyes=blinkPair(closed,blink,dt,reduced)
    closed=p.eyes.closed
    return p
  }
  function presented(p,readable) {
    const a=action
    if(!a?.cue.accepted || p.time!==time || a.cue.id!==p.serial)return
    const t=p.age
    moves.present(a.line,time,{visible:readable,finish:readable&&t>.63,active:readable})
    if(p.reduced) {a.cue.landed=t>1.7;return}
    const show=(ticket,visible,finish)=>moves.present(ticket,time,{visible,finish})
    show(a.opening,t>.11&&t<.61,t>=.55)
    if(a.bite)show(a.bite,t>=0&&t<.62,t>=.47)
    if(!a.ending)return
    const airborne=a.ending.name==='hop'
    const visible=airborne?p.y>.05:t>1.3&&t<2.53
    show(a.ending,visible,t>=2.48&&p.y===0)
    a.cue.landed=a.ending.seen
  }
  return {start,frame,presented,get cue(){return history.current},get phase(){return action?.food?.phase}}
}
