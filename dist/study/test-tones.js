// Short, intentionally synthetic signals for testing the playable without any sound files.
// Loops use integer frequencies for clean zero crossings at both ends.
export function testTone(ctx,id,channel,loop){
 const duration=loop?2:channel==='voice'?.51:.26
 const buf=ctx.createBuffer(1,Math.round(ctx.sampleRate*duration),ctx.sampleRate)
 const x=buf.getChannelData(0)
 const hz=[196,247,294,392,440,494,587,659][id%8]
 let seed=32+id, filter=0
 for(let j=0;j<x.length;j++){
   const t=j/ctx.sampleRate,u=t/duration
   seed=(Math.imul(seed,1664525)+1013904223)>>>0
   filter+=.086*((seed/2147483648-1)-filter)
   const env=loop?.22:Math.sin(Math.PI*u)**2
   const tonal=channel==='music'||channel==='voice'
   const wave=tonal?Math.sin(Math.PI*2*hz*t*(loop?1:.96+.13*(1-u))):filter*2
   x[j]=env*wave*.28
 }
 return buf
}
