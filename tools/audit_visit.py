"""V12 interaction test. Called from review_companion.py --audit.
The scene uses a stepped clock. The browser plays the production audio graph
on a real clock. Each source has a temporary analyzer on its panner output.
"""
import json

def audit(page, out, pic):
    ev=page.evaluate
    def step(seconds):
        ev("s=>proof.advance(s)",seconds)
    def wait(ms):
        page.wait_for_timeout(ms)
    def click(selector):
        page.locator(selector).click(timeout=20000)
        step(.12)
    def key(letter):
        page.keyboard.press(letter)
        step(.07)
    def saved(name):
        print(name,ev("()=>[proof.u.emotion,proof.u.food.phase,document.getElementById('speech').hidden?'':document.getElementById('letters').textContent]"),flush=True)
        # GPU readback blocks JS sampling on slow renderers. Sample short
        # replies before freezing the video frame for the optional gallery.
        if name in ('crown','lean','again','tickle','near','sour','honey','halves','flower'):
            wait(840)
        pic(name)
    def screen(x,y,z):
        return ev("p=>proof.screen(proof.u.lip().p.set(...p)).toArray()",[x,y,z])
    def tally():
        return ev("()=>Object.fromEntries(Object.entries(proof.sound.ledger).map(([k,v])=>[k,[v.started,v.finished,v.stopped,v.skipped]]))")
    def heard():
        return ev('()=>Object.keys(window.audible||{})')
    click('#sound')
    page.wait_for_function("proof.sound.ready===proof.sound.total",timeout=30000)
    wait(290)
    step(1.34)
    saved('welcome')
    # Ensure one full valley phrase even on a fast device.
    wait(4200)
    step(.14)
    wait(4060)
    key('p')
    step(.66)
    saved('crown')
    wait(790)
    step(2.63)
    # A slow stroke, followed by a longer hold, release, and look back.
    x,y=screen(.76,.78,1.08)
    page.mouse.move(x,y)
    page.mouse.down()
    step(.18)
    for i in range(6):
        page.mouse.move(x+i*3,y-i*4)
        step(.064)
        wait(150)
    step(.69)
    assert ev('proof.u.pet.zone==="cheek"&&proof.u.pet.answered')
    saved('lean')
    wait(910)
    step(1.98)
    assert ev('proof.u.pet.warm')
    saved('stay')
    page.mouse.up()
    step(1.5)
    assert ev("proof.u.pet.follow&&proof.u.emotion==='hopeful'")
    assert ev("document.querySelector('#ink:not([hidden])')!==null")
    saved('again')
    wait(1080)
    step(2.4)
    key('t')
    step(.24)
    saved('tickle')
    wait(1040)
    step(3.5)
    click('#help')
    click('[data-touch=chin]')
    step(1.58)
    wait(1510)
    step(2.66)
    print('touch',heard(),flush=True)
    click('#berry')
    click('[data-flavor=favorite]')
    step(.89)
    saved('favorite')
    step(3.56)
    assert ev('proof.u.food.waited')
    saved('waiting')
    # Actual pointer dwell, moving out first. Never spend a second
    # portion on pointer-up and never allow a held pointer to buy another.
    def drag():
        x,y=ev("proof.screen(proof.u.food.position).toArray()")
        a,b=ev("proof.screen(proof.u.lip().p).toArray()")
        page.mouse.move(x,y)
        page.mouse.down()
        page.mouse.move(a-12,b,steps=5)
        step(.28)
        assert ev("proof.u.food.close&&proof.u.food.phase==='ready'")
        page.mouse.move(x,y,steps=4)
        step(.26)
        assert ev('proof.u.food.dwell===0')
        page.mouse.move(a-18,b,steps=5)
        step(.39)
        saved('near')
        step(.3)
        assert ev("proof.u.food.phase==='offer'")
        page.mouse.up()
    drag()
    step(1.01)
    wait(500)
    step(1.52)
    saved('proud')
    wait(950)
    step(1.15)
    assert ev("proof.u.food.phase==='done'")
    click('[data-flavor=sour]')
    step(.71)
    click('#offer')
    step(1.52)
    saved('sour')
    wait(1040)
    step(1.31)
    saved('more')
    wait(730)
    step(2.5)
    click('[data-flavor=fresh]')
    step(.5)
    click('#honey')
    step(.42)
    saved('honey')
    wait(1720)
    step(1.2)
    click('#split')
    wait(610)
    step(.85)
    saved('halves')
    step(.77)
    click('#offer')
    step(1.01)
    wait(1610)
    step(1.96)
    assert ev('proof.u.food.left===1')
    click('#offer')
    step(.97)
    wait(1430)
    step(1.16)
    wait(880)
    step(1.13)
    assert ev("proof.u.food.left===0&&proof.u.food.phase==='done'")
    print('meal',heard(),flush=True)
    # An unprompted visit. Advance the pose clock without triggering any
    # effects directly. Wait for actual tails before the next interruption.
    click('#pet')
    page.mouse.move(9,88)
    for sec,label in [(9.1,'flower'),(6.7,'butterfly'),(8.33,'wind'),(7.4,'petal'),(41,'sleep')]:
        step(sec)
        saved(label)
        wait(740)
    wait(3800)
    step(.35)
    click('#help')
    click('#diary summary')
    step(.4)
    saved('visit')
    info=ev("""()=>({
      poses:proof.u.mind.seen,ledger:proof.sound.ledger,
      audible:window.audible, caption:document.getElementById('visit-count').textContent,
      idles:[...new Set(proof.u.mind.log.filter(e=>e.event==='idle').map(e=>e.interest))],
      handFed:proof.u.mind.log.filter(e=>e.event==='hand-fed').length,
      bites:proof.u.mind.log.filter(e=>e.event==='bite').length,
      events:proof.u.mind.log.filter(e=>e.event==='sound'||e.event==='cancel-sound')
    })""")
    (out/'audit.json').write_text(json.dumps(info,indent=2))
    print(info['caption'],info['idles'],flush=True)
    missing=[k for k,v in info['ledger'].items() if not (v['started'] if v['loop'] else v['finished']) or k not in info['audible']]
    print('missing',missing,'levels',tally(),flush=True)
    assert not missing
    assert len(info['poses'])==12 and min(info['poses'].values())>=.16,info['poses']
    assert info['handFed']==1 and info['bites']==4
    assert {'inspection','butterfly','breeze','ticklish petal','nap'}<=set(info['idles'])
