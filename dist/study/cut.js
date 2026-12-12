import * as T from './vendor/three.module.js';
import {matte,oval,piece} from './picnic.js';
import {makePicnicBerry} from './picnic-berry.js';

const V=T.Vector3;
const sides=[[1,1],[-1,1],[1,-1],[-1,-1]];

// Make every piece from the same unscaled fruit. The turn is carried by the
// parent group, so the section planes and all seed rows stay in fruit space.
export function berry(kind,gold){
  const whole=new T.Group(),fruit=makePicnicBerry(kind),glaze=new T.Group();
  whole.add(fruit,glaze);glaze.name='Glaze';
  oval(glaze,gold,[0,.132,0],[.111,.032,.104]);
  for(const [x,z] of [[-.06,.119],[.048,.138],[.111,.063],[-.089,-.088]]){
    oval(glaze,gold,[x,.08,z],[.018,.06,.017]);
    oval(glaze,gold,[x,.031,z],[.019,.024,.019]);
  }
  whole.updateMatrixWorld(true);
  const surfaces=[];
  whole.traverse(obj=>{
    if(!obj.isMesh)return;
    const g=obj.geometry,a=g.attributes,list=[];
    for(let i=0;i<a.position.count;i++){
      const p=new V().fromBufferAttribute(a.position,i).applyMatrix4(obj.matrixWorld);
      const c=a.color?new V().fromBufferAttribute(a.color,i):null;
      list.push({p,c});
    }
    surfaces.push({mat:obj.material,list,indices:g.index.array,glazed:obj.parent===glaze});
  });
  return {whole,glaze,surfaces};
}
function clip(poly,n,edge){
  const out=[];
  for(let j=0;j<poly.length;j++){
    const a=poly[j],b=poly[(j+1)%poly.length],da=a.p.dot(n),db=b.p.dot(n);
    if(da>=0)out.push(a);
    if((da<0)!==(db<0)){
      const t=da/(da-db),p=a.p.clone().lerp(b.p,t);
      out.push({p,c:a.c?.clone().lerp(b.c,t)});
      if(edge)edge.push(p);
    }
  }
  return out;
}
const push=(array,p)=>array.push(p.x,p.y,p.z);
function geometry(arr,col){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(arr,3));
  if(col?.length)g.setAttribute('color',new T.Float32BufferAttribute(col,3));
  g.computeVertexNormals();return g;
}
export function section(model,kind,axes,index,count){
  const [h,k]=sides[index],dirs=[axes[0].clone().multiplyScalar(h)];
  if(count===4)dirs.push(axes[1].clone().multiplyScalar(k));
  const group=new T.Group(),glaze=new T.Group();group.add(glaze);
  const pulp=matte(({fresh:0xf26d69,sour:0xe7dd75,favorite:0xc686c7})[kind],.46);
  pulp.side=T.DoubleSide;
  const seed=matte(0xffe8ac,.49),core=matte(0xffbd8c,.42);
  core.side=T.DoubleSide;
  const faces=dirs.map(()=>[]);
  for(const {list,indices,mat,glazed} of model.surfaces){
    const arr=[],col=[];
    for(let i=0;i<indices.length;i+=3){
      const tri=[list[indices[i]],list[indices[i+1]],list[indices[i+2]]];
      let poly=tri;
      for(const [j,n] of dirs.entries()){
        // The raspberry is star shaped. Radial fans exactly meet its cut edges.
        if(list===model.surfaces[0].list){
          const edge=[];clip(tri,n,edge);
          if(edge.length===2){
            const tri2=[new V(),...edge].map(p=>({p}));
            const face=dirs.length===2?clip(tri2,dirs[1-j]):tri2;
            for(let q=2;q<face.length;q++)for(const a of [face[0],face[q-1],face[q]])push(faces[j],a.p);
          }
        }
        poly=clip(poly,n);
      }
      for(let j=2;j<poly.length;j++)for(const a of [poly[0],poly[j-1],poly[j]]){
        push(arr,a.p);if(a.c)push(col,a.c);
      }
    }
    if(arr.length)piece(glazed?glaze:group,geometry(arr,col),mat).castShadow=true;
  }
  for(let j=0;j<dirs.length;j++){
    const out=dirs[j].clone().negate(),other=axes[1-j],up=new V().crossVectors(axes[0],axes[1]).normalize();
    // Match winding across the two halves so the radial pulp is evenly lit.
    const a=faces[j],ab=new V(),ac=new V(),o=new V();
    for(let i=0;i<a.length;i+=9){
      o.fromArray(a,i);ab.fromArray(a,i+3).sub(o);ac.fromArray(a,i+6).sub(o);
      if(ab.cross(ac).dot(out)<0){
        for(let k=3;k<6;k++)[a[i+k],a[i+k+3]]=[a[i+k+3],a[i+k]];
      }
    }
    piece(group,geometry(faces[j]),pulp);
    const heart=piece(group,geometry(faces[j]),core);
    heart.scale.setScalar(.38);heart.position.addScaledVector(out,.0013);
    for(let i=0;i<12;i++){
      const a=(i+.5)*Math.PI/6;
      const at=other.clone().multiplyScalar(.096*Math.cos(a)).addScaledVector(up,.091*Math.sin(a)).addScaledVector(out,.002);
      if(count===4&&at.dot(dirs[1-j])<0)continue;
      const pip=oval(group,seed,at.toArray(),[.012,.005,.003]);
      pip.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(at.clone().normalize(),new V().crossVectors(out,at).normalize(),out));
    }
  }
  return {group,glaze,h,k,inside:dirs[0]};
}
