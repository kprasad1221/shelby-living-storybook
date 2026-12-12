import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

function check(plan, report) {
  const issues = []
  const {poses, cues, loops, minSeconds, minSignal} = plan
  assert.ok([poses,cues,loops].every(x => Array.isArray(x) && x.every(k=>typeof k==='string' && k.length)))
  assert.ok(poses.length && cues.length+loops.length, 'Declare the expected looks and sounds first')
  assert.ok(Number.isFinite(minSeconds) && minSeconds>0 && Number.isFinite(minSignal) && minSignal>=0)
  const sources = [...loops, ...cues]
  assert.equal(new Set(sources).size, sources.length, 'Declare each sound once')
  assert.equal(new Set(poses).size, poses.length, 'Declare each pose once')
  for (const id of poses) {
    const seconds = report.poses?.[id]
    if (!Number.isFinite(seconds) || seconds < minSeconds) issues.push(id+' missing or too brief')
  }
  for (const id of sources) {
    const entry = report.ledger?.[id], peak = report.audible?.[id]
    if (!entry) { issues.push(id+' missing source'); continue }
    if (entry.loaded !== true) issues.push(id+' did not decode')
    if (entry.loop !== loops.includes(id)) issues.push(id+' wrong playback type')
    if (!Number.isInteger(entry.started) || entry.started < 1) issues.push(id+' never started')
    if (!loops.includes(id) && (!Number.isInteger(entry.finished) || entry.finished < 1 || entry.finished > entry.started))
      issues.push(id+' no valid natural finish')
    if (!Number.isFinite(peak) || peak <= minSignal) issues.push(id+' no measured signal above threshold')
  }
  for (const [map, expected] of [[report.poses, poses], [report.ledger, sources], [report.audible, sources]])
    for (const id of Object.keys(map||{})) if (!expected.includes(id)) issues.push(id+' unexpected')
  return [...new Set(issues)]
}
const [spec, path] = process.argv.slice(2)
if (spec==='--test') {
  const plan={poses:['lean'], cues:['hum'], loops:['wind'], minSeconds:.16, minSignal:.0002}
  const entry={loaded:true, loop:false, started:1, finished:1}
  const report={poses:{lean:.17}, ledger:{hum:entry, wind:{...entry, loop:true, finished:0}}, audible:{hum:.01,wind:.02}}
  assert.deepEqual(check(plan,report),[])
  for (const [change, error] of [
    [r=>{r.ledger.hum.finished=0; r.ledger.hum.stopped=1}, 'hum no valid natural finish'],
    [r=>delete r.ledger.hum, 'hum missing source'],
    [r=>r.audible.wind=0, 'wind no measured signal above threshold'],
    [r=>r.poses.lean=.016, 'lean missing or too brief'],
    [r=>r.ledger.wind.started=0, 'wind never started'],
    [r=>r.ledger.hum.loaded=false, 'hum did not decode']
  ]) {
    const bad=structuredClone(report)
    change(bad)
    assert.ok(check(plan,bad).includes(error),error)
  }
  console.log('Valid visit and six failure cases passed.')
} else {
  if (!path) throw Error('Usage: node check-visit.mjs expected.json report.json')
  const read=p=>JSON.parse(readFileSync(p,'utf8'))
  const plan=read(spec), issues=check(plan,read(path))
  if (issues.length) { console.error(issues.join('\n')); process.exitCode=1 }
  else console.log('Verified %d looks, %d short sounds, %d loops.',plan.poses.length,plan.cues.length,plan.loops.length)
}
