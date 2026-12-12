import * as T from './vendor/three.module.js';

// A near field in the same world space as Shelby. All flowers, leaves, soil
// and grass share a single indexed draw. The view only changes during orbit.
const {sin,cos,hypot,max,min,pow,PI,exp} = Math;
const tau=PI*2;
const clamp=t=>max(0,min(1,t));
const lerp=(a,b,t)=>a+(b-a)*t;
const color=(a,b,t)=>a.map((x,i)=>lerp(x,b[i],t));
const tint=(a,t)=>a.map(x=>x*t);
const point=(c,along,up,u,v)=>c.map((x,i)=>x+u*along[i]+v*up[i]);
const up=[0,1,0];
const X=[1,0,0],Z=[0,0,1];

function geometry() {
  let seed=93521;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const between=(a,b)=>lerp(a,b,rand());
  const pos=[],rgb=[],ix=[];
  function put(p,c){
    pos.push(...p);
    rgb.push(...c.map(value=>Math.round(max(0,min(255,value)))));
    return pos.length/3-1;
  }
  function patch(steps,n,get){
    const first=pos.length/3;
    for(let j=0;j<=steps;j++)for(let i=0;i<=n;i++){
      get(j/steps,i/n,i,j);
      if(j*i){
        const k=first+j*(n+1)+i;
        ix.push(k-n-2,k-n-1,k, k-n-2,k,k-1);
      }
    }
  }
  function dapple(x,z){
    return .89+.139*sin(4*x+1.84*z)+.065*cos(7*z-2.83*x)+.041*cos(13*x+11*z);
  }
  const radius=(x,z)=>hypot(x/.995,(z+.28)/1.69);
  const rise=(x,z)=>clamp((radius(x,z)-1.29)*.56)*(.115+.059*sin(x*3.2+z*1.6)+.036*cos(z*3.47-x));
  // A low mound opens onto sunlit moss, rubbed down around the resting pads.
  patch(122,122,(a,b)=>{
    const x=12*(a-.5),z=12*(b-.5);
    const r=radius(x,z),h=rise(x,z);
    const moss=color([145,163,85],[231,211,141],clamp(1.64-.86*r+.18*sin(6*x-3*z)+.26*rand()));
    const shadow=.69+.31*clamp((r-.61)*2);
    put([x,h-.002,z],tint(moss,dapple(x,z)*shadow*between(.94,1.055)));
  });
  // Each tuft is made of tapering arced blades with a shaded root.
  const palettes=[[76,132,82],[133,165,76],[141,158,75],[73,139,105],[180,181,82],[94,142,66]];
  for(let i=0;i<4300;i++){
    const x=between(-5.25,5.25),z=between(-5.25,5.25);
    const r=radius(x,z),s=clamp((r-.91)/.95);
    if((Math.abs(x)<2.46&&Math.abs(z+.16)<2.3)||hypot(x,z)>5.24)continue;
    const h=(.029+s*between(.10,.37))*between(.48,1.17);
    const shade=dapple(x,z)*between(.74,1.14);
    const leaf=palettes[Math.floor(rand()*palettes.length)];
    const base=tint(color(leaf,[45,87,55],.68),shade);
    const light=tint(color(leaf,[248,236,121],between(.09,.55)),shade);
    const n=3+Math.floor(4*rand());
    for(let b=0;b<n;b++){
      const a=rand()*tau;
      const bend=between(.22,1.15)*h,len=between(.61,1.23)*h;
      const w=between(.008,.027)*(.57+.62*s);
      const px=x+between(-.065,.065),pz=z+between(-.065,.065),y=rise(px,pz)-.01;
      const start=pos.length/3;
      for(let j=0;j<=3;j++){
        const t=j/3,v=bend*t*(.36+.64*t);
        const kx=px+cos(a)*v,kz=pz+sin(a)*v,ky=y+len*t*(1.27-.27*t);
        const c=color(base,light,Math.sqrt(t));
        const width=w*(1-t*t);
        put([kx-sin(a)*width,ky,kz+cos(a)*width],c);
        if(j<3)put([kx+sin(a)*width,ky,kz-cos(a)*width],tint(c,.87));
        const k=start+j*2;
        if(j>0)ix.push(k-2,k-1,k);
        if(j>0 && j<3)ix.push(k,k-1,k+1);
      }
    }
  }

  // Curved petioles and the creased, three-part leaves of wood sorrel.
  function stalk(foot,tip,bow,w){
    const at=t=>[lerp(foot[0],tip[0],t)+bow*t*(1-t),lerp(foot[1],tip[1],t),lerp(foot[2],tip[2],t)];
    patch(5,5,(t,u)=>{
      const r=w*(1-.44*t),a=u*tau;
      put(point(at(t),X,Z,cos(a)*r,sin(a)*r),tint([113,148,67],.65+.36*t-.19*cos(a)));
    });
    return at;
  }
  function leaflet(o,a,r,tilt,c,detail=5){
    const radial=[cos(a),0,sin(a)],tangent=[-sin(a),0,cos(a)];
    patch(detail,4,(q,u)=>{
      const v=u*2-1,w=Math.sqrt(max(0,1-(2*q-1)**2));
      const reach=r*q*(1-.15*exp(-v*v*18)*q);
      const p=point(o,radial,tangent,reach,w*v*r*.54);
      p[1]+=r*(tilt*q+.16*w+.096*Math.abs(v)*w);
      const l=.67+.37*q+.16*(v<0?1:0)+.09*(v===0?1:0);
      put(p,tint(c,l));
    });
  }
  for(let i=0;i<490;i++){
    const x=between(-4.23,4.23),z=between(-4.23,4.23);
    const r=radius(x,z);
    if(Math.abs(x)<2.51&&Math.abs(z+.16)<2.32)continue;
    const blend=clamp((r-1.)*1.23);
    const y=rise(x,z),h=(.024+.205*blend)*between(.51,1.17);
    const tip=[x+h*.22,y+h,z];
    stalk([x,y-.01,z],tip,-h*.32,.008);
    const a=rand()*tau,size=between(.055,.153)*(.48+.62*blend);
    const c=tint(color([51,137,85],[177,190,75],rand()),dapple(x,z));
    for(let k=0;k<3;k++)leaflet(tip,a+tau*k/3,size,between(.17,.83),tint(c,between(.84,1.10)),4);
  }

  const petals=[
    [[235,179,96],[255,242,196],[255,255,248],11],
    [[255,137,38],[255,204,36],[255,249,127],6],
    [[236,196,138],[129,164,221],[196,210,255],5],
    [[152,97,84],[197,141,179],[255,220,232],8]
  ];
  function flower(x,z,h,r,kind,azimuth,tilt,detail) {
    const origin=[x,rise(x,z)+h,z];
    const at=stalk([x+between(-.11,.11),rise(x,z)-.016,z],origin,between(-.43,.43),.008+.036*r);
    for(let k=0;k<2;k++)leaflet(at(.26+k*.27),azimuth+PI*(.44+k),min(h*.43,.18),between(.42,1.08),[111,156,64]);
    // The flower's own frame can face the sky or lean over the clearing.
    const U=[cos(azimuth),0,-sin(azimuth)];
    const N=[sin(azimuth)*sin(tilt),cos(tilt),cos(azimuth)*sin(tilt)];
    const V=[-sin(azimuth)*cos(tilt),sin(tilt),-cos(azimuth)*cos(tilt)];
    const [base,mid,tip,count]=petals[kind];
    const phase=rand()*tau;
    const warmth=between(.93,1.03)*(.97-.065*sin(azimuth));
    for(let j=0;j<count;j++){
      const a=phase+tau*(j+rand()*.17)/count;
      const spread=.89*PI/count;
      const bend=between(-.13,.21)+(kind===1?.25:0);
      const l=between(.81,1.085);
      const shade=warmth*(.91+between(-.06,.10)+.068*sin(a)-.045*cos(a));
      patch(detail?8:4,detail?4:2,(q,u)=>{
        const v=2*u-1;
        const bulge=Math.sqrt(max(.002,1-(q*2-1)**2))*(.63+.53*q);
        const reach=(.12+q*.88)*l;
        const w=bulge*spread*v;
        const y=.087*sin(q*PI)+bend*q*q+.081*v*v*bulge+.040*v;
        const p=point(origin,U,V,r*(cos(a)*reach-sin(a)*w),r*(sin(a)*reach+cos(a)*w));
        const pigment=color(color(base,mid,clamp(2.9*q)),tip,clamp(q*1.3-.27));
        put(point(p,N,up,r*y,0),tint(pigment,shade+.10*q+.063*v));
      });
    }
    const yellow=kind===2?[255,246,183]:[255,212,53];
    // Golden disc florets with a rolled orange collar.
    patch(detail?6:3,detail?18:9,(q,u)=>{
      const t=q*PI/2,angle=u*tau;
      const size=(kind===2?.226:.31)*r*cos(t);
      const p=point(origin,U,V,cos(angle)*size,sin(angle)*size);
      const c=color([205,99,18],yellow,clamp(q*1.8+.08));
      put(point(p,N,up,r*(.051+.207*sin(t)),0),tint(c,between(.925,1.07)+.08*sin(angle)));
    });
    if(detail)for(let i=0;i<32;i++){
      const a=2.4*i,d=.277*Math.sqrt(i/32);
      const p=point(origin,U,V,r*d*cos(a),r*d*sin(a));
      const b=point(p,N,up,r*(.059+.211*Math.sqrt(1-d*d/.098)),0);
      const k=put(point(b,U,V,-.025*r,-.010*r),[241,140,31]);
      put(point(b,U,V,.024*r,-.008*r),[255,212,79]);
      put(point(b,V,N,.03*r,.029*r),[255,246,138]); ix.push(k,k+1,k+2);
    }
  }
  for(let i=0;i<195;i++){
    const a=tau*rand(),d=between(2.84,5.04);
    const x=cos(a)*d,z=sin(a)*d,k=rand()<.43?0:rand()<.64?1:2;
    const h=between(.24,.77);
    flower(x,z,h,between(.055,.161)*(k===0?1:.71),k,PI*1.5-a+between(-.81,.81),between(.31,1.31),false);
  }
  // Plant each group just beyond the real, rippling edge of the blanket.
  // Silhouettes gather in uneven families with patches of open grass.
  for(const [x,z,h,r,kind] of [
    [-2.81,.96,.73,.167,0],[-2.88,1.31,.5,.124,1],[-2.92,.55,.62,.1,2],
    [-2.86,-1.4,.83,.189,0],[2.84,-.54,.64,.147,0],[2.87,-.21,.52,.09,1],
    [2.92,1.87,.45,.126,0],[2.88,2.08,.35,.09,2],[-.91,2.6,.39,.103,0],
    [1.13,-2.94,.84,.167,0],[.86,-3.03,.53,.128,1],[-1.52,-2.96,.57,.141,0]
  ]){
    const a=Math.atan2(-x,-z);
    flower(x,z,h,r,kind,a,.82,true);
    for(let j=0;j<7;j++){
      const d=between(-.48,.48),k=between(.15,.58);
      flower(x+d*cos(a)-k*sin(a),z-d*sin(a)-k*cos(a),h*between(.42,1.04),
        between(.043,.091),j<3?2:j<5?1:j===5?0:3,a+between(-.84,.84),between(.13,1.04),false);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('paint',new T.Uint8BufferAttribute(rgb,3,true));
  g.setIndex(ix);return g;
}


// Focus is just in front of the stem of the crown. Use real view-space
// depth so the flowers drift out of focus as they pass close to the lens.
// Only refresh the garden buffers if the view changes, leaving the actor live.
export function plantGarden(scene) {
  const beds=new T.Scene();
  const flutter={value:0}, push={value:.2}, downward={value:0};
  scene.userData.breeze=(t,w,p)=>{flutter.value=t;push.value=w;downward.value=p;};
  const plants=new T.Mesh(geometry(),new T.ShaderMaterial({
    uniforms:{time:flutter,wind:push},
    side:T.DoubleSide,
    vertexShader:`
      uniform float time, wind;
      attribute vec3 paint;
      varying vec3 pigment;
      varying vec3 location;
      void main(){
        // Keep the near edge of the clearing low as the lens sweeps past it.
        // Off-axis blooms retain full height at the sides of the composition.
        vec4 view=modelViewMatrix*vec4(position.x,0.,position.z,1.);
        float nearField=smoothstep(.76,1.84,length(cameraPosition.xz)+view.z);
        float sides=smoothstep(1.09,1.72,abs(view.x));
        location=position;
        float force=max(0.,position.y)*wind;
        location.x+=force*(.20+.12*sin(2.4*time-position.x*3.2+position.z*1.2));
        location.z+=.10*force*sin(1.73*time+position.x*1.3-position.z*1.71);
        float edge=max(abs(position.x)/2.58,abs(position.z+.16)/2.40);
        location.y*=mix(.012,1.,smoothstep(.97,1.046,edge));
        location.y*=1.-nearField*(1.-sides)*.80;
        pigment=paint;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(location,1.);
      }`,
    fragmentShader:`
      varying vec3 pigment, location;
      void main(){
        vec3 p=location;
        // The folded bed of grass gradually gives way to the distant meadow.
        float distanceToEdge=length(p.xz);
        float border=distanceToEdge+.114*sin(4.1*p.z+2.7*p.x)+.103*cos(5.2*p.x-1.6*p.z);
        float farFade=smoothstep(3.18,5.43,border);
        float coverage=1.-smoothstep(3.26,5.36,border-.46*clamp(p.y,0.,1.));
        if(coverage<.002)discard;
        float light=.051*cos(4.88*p.x-2.03*p.z)+.029*cos(14.2*p.x+5.3*p.z);
        float air=(.08+.49*farFade)*smoothstep(1.4,3.8,distanceToEdge);
        float moss=1.-smoothstep(.001,.014,p.y);
        float tooth=fract(sin(dot(floor(p.xz*224.),vec2(3.17,2.27)))*371.295);
        vec3 c=pigment*(1.+light+moss*.13*(tooth-.5));
        vec3 normal=normalize(cross(dFdx(p),dFdy(p)));
        float sun=.5+.5*dot(normal,normalize(vec3(-.6,.9,.32)));
        float shaded=smoothstep(.01,.2,p.y);
        c*=1.+.34*(sun-.64)*shaded;
        c+=vec3(.068,.056,.015)*shaded*smoothstep(.72,.94,sun);
        c=mix(c,vec3(.92,.83,.51),air*.72);
        c+=vec3(.056,.038,.021)*smoothstep(.17,.72,p.y);
        gl_FragColor=vec4(c*coverage,coverage);
      }`
  }));
  beds.add(plants);
  const target=new T.WebGLRenderTarget(1,1,{
    depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),
    minFilter:T.LinearFilter,magFilter:T.LinearFilter
  });
  const focus=new T.ShaderMaterial({
    uniforms:{
      photograph:{value:target.texture}, pitch:downward,
      distances:{value:target.depthTexture},
      pixel:{value:new T.Vector2()}, clip:{value:new T.Vector2()}, focal:{value:8.35}
    },
    vertexShader:`
      varying vec2 coord;
      void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
      uniform sampler2D photograph, distances;
      uniform float pitch;
      uniform vec2 pixel,clip;
      uniform float focal;
      varying vec2 coord;
      float depth(float z){
        return clip.x*clip.y/(clip.y-z*(clip.y-clip.x));
      }
      void main(){
        float z=texture2D(distances,coord).x;
        gl_FragDepth=z;
        float d=depth(z);
        if(z>=.999999)discard;
        // Sample a golden angle disc. The plate is already in display space.
        // Keep the focus falloff smooth at the top of a distant bloom.
        float defocus=mix(abs(d-focal),2.8,smoothstep(.49,.77,coord.y));
        defocus=max(defocus,3.7*(1.-smoothstep(-.043,.104,coord.y)));
        float blur=clamp(.00087+.00181*pow(max(0.,defocus-.61),1.44),.00092,.011);
        vec2 delta=vec2(pixel.x/pixel.y,1.)*blur;
        vec4 c=texture2D(photograph,coord);
        vec4 sum=c;
        float weight=1.;
        vec2 dir=vec2(1.,0.);
        for(int i=0;i<12;i++){
          dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
          vec2 offset=delta*dir*sqrt((float(i)+.5)/12.);
          vec4 sampleColor=texture2D(photograph,coord+offset);
          // Luminous blooms and seed heads form discs of defocused light.
          float w=1.+smoothstep(.58,.96,sampleColor.r)*blur*120.;
          sum+=w*sampleColor;
          weight+=w;
        }
        c=sum/weight;
        float separation=1.-smoothstep(.38,.70,coord.y-clamp((pitch-.213)*1.85,-.23,.72));
        float glow=exp(-4.3*dot(coord-vec2(.04,.93),coord-vec2(.04,.93)));
        c.rgb=mix(c.rgb,vec3(1.,.94,.70)*c.a,.31*glow);
        c.rgb*=1.-.25*pow(abs(coord.x-.5)*2.,2.)*(1.-coord.y);
        c.rgb=mix(c.rgb,c.rgb*vec3(.80,.88,.99),1.-smoothstep(-.08,.13,coord.y));
        // Both the geometry and the focus plate carry premultiplied alpha.
        // A smooth shoulder survives overhead shots and every orbit angle.
        gl_FragColor=c*separation;
        if(gl_FragColor.a<.01)discard;
      }`
  });
  const plane=new T.Mesh(new T.PlaneGeometry(2,2),focus);
  plane.name='Windworks_Close_Meadow';
  plane.renderOrder=-10;plane.frustumCulled=false;scene.add(plane);
  let last='';
  const size=new T.Vector2();
  scene.onBeforeRender=(renderer,_,camera)=>{
    if(!plane.visible || !focus.visible)return;
    renderer.getDrawingBufferSize(size);
    const w=Math.round(size.x),h=Math.round(size.y);
    const mark=[w,h,...camera.position.toArray(),camera.fov,Math.floor(flutter.value*15)].join(':');
    if(mark===last)return;
    const orig=renderer.getRenderTarget();
    target.setSize(Math.min(1280,w),Math.min(875,h));
    focus.uniforms.pixel.value.set(1/w,1/h);
    focus.uniforms.clip.value.set(camera.near,camera.far);
    focus.uniforms.focal.value=camera.position.distanceTo(new T.Vector3(0,1,-.12))-.63;
    renderer.setRenderTarget(target);
    renderer.render(beds,camera);
    renderer.setRenderTarget(orig);
    last=mark;
  };
}
