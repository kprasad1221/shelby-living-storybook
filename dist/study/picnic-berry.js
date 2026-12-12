// The diary's painted berry is a cluster of drupelets under two folded leaves.
import * as T from './vendor/three.module.js';

function ripeFruit(kind) {
  const lobes = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const count = 24;
  for (let i = 0; i < count; i++) {
    const y = 1 - 2 * (i + .5) / count;
    const r = Math.sqrt(1 - y*y);
    const a = i * goldenAngle;
    lobes.push({
      direction: new T.Vector3(r*Math.cos(a), y, r*Math.sin(a)),
      center: .67 + .025 * Math.sin(3.3*i),
      radius: .36 + .028 * Math.sin(2.1*i),
      blush: .5 + .5 * Math.sin(4.7*i)
    });
  }
  const sphere = new T.IcosahedronGeometry(1, 16);
  const position = sphere.getAttribute('position');
  const vertices = [], indices = [], shared = new Map();
  const colors = [], dir = new T.Vector3();
  const red=new T.Color(kind==='favorite'?0x48418f:kind==='sour'?0x92a92c:0xba2645);
  const rose=new T.Color(kind==='favorite'?0xa683d4:kind==='sour'?0xf2da54:0xef6875);
  const color = new T.Color();
  for (let i = 0; i < position.count; i++) {
    dir.fromBufferAttribute(position,i).normalize();
    const key = [dir.x, dir.y, dir.z].map(v=>Math.round(v*1e6)).join('/');
    const previous = shared.get(key);
    if(previous !== undefined){indices.push(previous);continue;}
    const index = vertices.length/3;
    indices.push(index); shared.set(key,index);
    let best = .70, second = .68, dominant = lobes[0];
    for (const lobe of lobes) {
      const dot = dir.dot(lobe.direction);
      const h = lobe.radius**2 - lobe.center**2 * (1 - dot*dot);
      if (h <= 0 || dot <= 0) continue;
      const distance = lobe.center * dot + Math.sqrt(h);
      if (distance > best) {
        second = best; best = distance; dominant = lobe;
      } else if (distance > second) {
        second = distance;
      }
    }
    // A narrow rounded join keeps the folds while making one continuous skin.
    const difference = best - second;
    const radius = best + Math.max(0, .075 - difference)**2 / .30;
    const fullness = 1 + .13*dir.y;
    vertices.push(.165*dir.x*radius*fullness, .158*dir.y*radius, .157*dir.z*radius*fullness);
    const mottling = Math.sin(dir.x*48 + Math.sin(dir.y*37))*Math.sin(dir.z*31);
    const pigment = T.MathUtils.clamp(.23 + .26*dir.y + .24*dominant.blush + .12*difference + .055*mottling, 0, 1);
    color.copy(red).lerp(rose,pigment).multiplyScalar(.85 + .15*T.MathUtils.smoothstep(difference,0,.07));
    colors.push(color.r,color.g,color.b);
  }
  sphere.dispose();
  const geometry = new T.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.computeVertexNormals();
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const fruit=new T.Mesh(geometry,new T.MeshPhysicalMaterial({
    vertexColors:true,roughness:.58,clearcoat:.08,clearcoatRoughness:.44
  }));
  fruit.name='Raspberry';fruit.castShadow=true;
  return fruit;
}

function calyxLeaf(angle,length,width,lift) {
  const along=14, across=8, positions=[],colors=[],indices=[];
  const dark=new T.Color(0x697644),sun=new T.Color(0xb7ae60),color=new T.Color();
  for(let i=0;i<=along;i++){
    const t=i/along, span=width*(.013+.987*Math.sin(Math.PI*t)**.76)*(i%2?.90:1);
    for(let j=0;j<=across;j++){
      const v=2*j/across-1;
      const midrib=Math.exp(-v*v*24),distance=.016+length*t;
      const lateral=v*span+.015*Math.sin(t*Math.PI);
      positions.push(distance*Math.cos(angle)-lateral*Math.sin(angle),
        .142+lift*Math.sin(t*Math.PI)-.029*t+.011*midrib*Math.sin(t*Math.PI),
        distance*Math.sin(angle)+lateral*Math.cos(angle));
      const vein=Math.max(0,1-8*Math.abs(((t*4-Math.abs(v)*.75+1)%1)-.5));
      color.copy(dark).lerp(sun,.19+.36*midrib+.20*vein+.15*t);
      colors.push(color.r,color.g,color.b);
      if(i<along&&j<across){
        const k=i*(across+1)+j;
        indices.push(k,k+1,k+across+1,k+1,k+across+2,k+across+1);
      }
    }
  }
  const g=new T.BufferGeometry();g.setIndex(indices);
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
  return new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.86}));
}

export function makePicnicBerry(kind){
  const fruit=new T.Group();
  fruit.add(ripeFruit(kind),calyxLeaf(.18,.142,.036,.038),calyxLeaf(2.85,.106,.033,.053));
  const curve=new T.QuadraticBezierCurve3(new T.Vector3(0,.14,0),new T.Vector3(.003,.179,-.003),new T.Vector3(.038,.203,-.014));
  const stem=new T.Mesh(new T.TubeGeometry(curve,8,.008,6,false),new T.MeshStandardMaterial({color:0x8a7747,roughness:.90}));
  fruit.add(stem);return fruit;
}
