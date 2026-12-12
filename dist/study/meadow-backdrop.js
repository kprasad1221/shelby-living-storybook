// Light, original placeholder for camera tests. The plate renderer lives in examples/windworks.
export function createMeadowBackdrop(stage){
 const el=document.createElement('canvas'), hero=stage.querySelector('canvas')
 el.setAttribute('aria-hidden','true')
 el.style.cssText='position:absolute;inset:0;pointer-events:none;'
 stage.insertBefore(el,hero)
 hero.style.position='relative'
 const c=el.getContext('2d')
 let last
 function draw(yaw,pitch){
   const w=stage.clientWidth,h=stage.clientHeight, hash=[w,h,yaw.toFixed(3),pitch.toFixed(3)].join(',')
   if(last===hash||!w||!h)return
   last=hash; el.width=w;el.height=h
   const horizon=h*(.44-pitch*.97)
   const sky=c.createLinearGradient(0,0,0,h)
   sky.addColorStop(0,'#aacddd');sky.addColorStop(.34,'#fff0cc');sky.addColorStop(1,'#d7d791')
   c.fillStyle=sky;c.fillRect(0,0,w,h)
   for(let i=0;i<4;i++){
     c.beginPath();c.moveTo(0,h)
     for(let x=0;x<w+5;x+=4){
       const theta=yaw+(x-w/2)*.54/h
       const y=horizon+h*(i*.076+.034*Math.sin(theta*(7+i)+i)+.012*Math.sin(theta*23+i))
       c.lineTo(x,y)
     }
     c.lineTo(w,h);c.fillStyle=['#d1d4a4','#b4c28d','#a0b676','#93a860'][i];c.fill()
   }
   let seed=4
   const rnd=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)
   for(let j=0;j<2200;j++){
     const a=rnd()*2*Math.PI-yaw, depth=rnd()**2
     const x=w/2+Math.atan2(Math.sin(a),Math.cos(a))*h/.54
     const y=horizon+h*(.155+depth*1.96),r=.8+h*depth*.007
     c.fillStyle=['#ede787','#fff9dd','#b5bbd6','#dae391'][j%4]
     c.beginPath();c.ellipse(x,y,r,r*.65,0,0,Math.PI*2);c.fill()
   }
 }
 return {draw,useBakedPlants(){},dispose(){el.remove()}}
}
