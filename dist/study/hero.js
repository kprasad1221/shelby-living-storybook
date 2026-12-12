import * as T from './vendor/three.module.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {registerPigment} from './face-pigment.js';
import {plantGarden} from './garden.js';
import {contactWash} from './contact-wash.js';
import {finishMantle, finishFace} from './mantle-material.js';
import {RoomEnvironment} from './vendor/RoomEnvironment.js';

const motionNames=['Reach','Nuzzle','BackWave','TailWave','Press','Lift','Lean','Turn','Spread','Cheeks','Flop','LastLobe'];
const smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);

// Every patch receives the same displacement field as the skin beneath it.
// Its vertices live in the asset's common Y-up frame. The rest-pose smile
// in the GLB and the lip coating share the same vertex displacements.
function registerMotion(mesh){
  const geometry=mesh.geometry;
  const input=geometry.getAttribute('position');
  const base=new T.BufferAttribute(new Float32Array(input.count*3),3).copyAt(0,input,0);
  // Fit the front and profile together. Apply once to all layers before
  // deriving anchors or deformation fields, with zero lift at the sole.
  for(let j=0;j<input.count;j++){
    const x=input.getX(j),y=input.getY(j),z=input.getZ(j);
    const face=smooth(-.45,.44,z)*smooth(.18,.55,y);
    const lobe=smooth(1.4,2.26,y);
    base.setXYZ(j,x*(.968-.049*face+.024*lobe),
      y-(y-.36)*.043*face+.025*lobe,
      z-(z-.28)*.056*face);
  }
  geometry.setAttribute('position',base.setUsage(T.DynamicDrawUsage));
  mesh.userData.bind=base.clone();
  const old=geometry.morphAttributes.position??[];
  const motions=motionNames.map(()=>new Float32Array(base.count*3));
  for(let i=0;i<base.count;i++){
    const x=base.getX(i), y=base.getY(i), z=base.getZ(i);
    const planted=smooth(.11,.54,y);
    const head=smooth(-.40,.68,z)*smooth(.11,.384,y);
    const crown=planted*smooth(1.35,2.25,y);
    const fan=smooth(1.35,2.16,y)*smooth(-.46,.06,z);
    const muzzle=head*smooth(.91,1.51,z);
    const middle=planted*Math.exp(-((z+.44)**2)/.18);
    const tail=planted*(1-smooth(-1.15,-.40,z));
    const p=i*3;
    motions[0].set([x*.031*head,-.077*head-.069*muzzle+.018*crown,.262*head+.09*crown],p);
    motions[1].set([-.045*head,.105*head+.051*muzzle,.056*head-.058*crown],p);
    motions[2].set([.058*middle,.068*middle,0],p);
    motions[3].set([-.11*tail,.17*tail,-.034*tail],p);
    // A stroke folds the lobes back at their roots. The cheeks then
    // settle a little closer to the ground, with the belly still pinned.
    motions[4].set([x*(.035*head+.096*fan)-.076*fan,
      -.157*head-.289*crown-.027*fan, .046*head-.310*fan],p);
    // The upward look pivots the nose toward a hand or a friend.
    motions[5].set([.020*head,.097*head+.095*muzzle-.020*crown,
      (.835-y)*.107*head-.064*crown],p);
    // Tip into the visitor, turn to track a target, or sink into the cotton.
    // These weights drop to zero under the sole so even a laugh has a contact patch.
    motions[6].set([(.134+.19*(y-.72))*head,-x*.175*head,-.027*x*head],p);
    motions[7].set([.235*(z-.21)*head,-.019*x*head,-.236*x*head],p);
    const bulge=smooth(.095,.39,y)*(1-smooth(.5,1.52,y));
    motions[8].set([.128*x*bulge,-.16*(y-.11)*planted,.081*bulge*(z+.25)],p);
    const cheek=Math.exp(-((Math.abs(x)-.585)**2/.056+(y-.58)**2/.031+(z-1.23)**2/.16));
    motions[9].set([.062*Math.sign(x)*cheek,.018*cheek,.037*cheek],p);
    motions[11].set([.048*fan*smooth(.13,.6,x),-.145*fan*smooth(.13,.6,x),-.16*fan*smooth(.13,.6,x)],p);
    motions[10].set([.131*fan,-.086*fan,.17*fan],p);
  }
  const names=old.map((attribute,i)=>Object.keys(mesh.morphTargetDictionary||{}).find(key=>mesh.morphTargetDictionary[key]===i)||attribute.name||String(i));
  geometry.morphTargetsRelative=true;
  geometry.morphAttributes.position=[...old,...motions.map(a=>new T.BufferAttribute(a,3))];
  // Assign names explicitly; GLTFLoader's accessor names can be empty.
  [...names,...motionNames].forEach((name,i)=>geometry.morphAttributes.position[i].name=name);
  mesh.updateMorphTargets();
  mesh.castShadow=true;
  geometry.computeBoundingSphere();
}

export async function loadShelby(){
  const {scene:group}=await new GLTFLoader().loadAsync('hero/shelby.glb');
  const skin=group.getObjectByName('Shelby_Mantle');
  if(!skin?.isMesh)throw Error('Missing registered mantle surface');
  const [pigment,volume]=await Promise.all([registerPigment(skin,group),finishMantle(skin)]);
  const meshes=[];
  group.traverse(mesh=>{
    if(!mesh.isMesh)return;
    registerMotion(mesh);
    meshes.push(mesh);
    mesh.receiveShadow=mesh===skin;
    const m=mesh.material;
    if(m.map) m.map.anisotropy=4;
    finishFace(mesh,volume);
  });
  return {group,skin,meshes,pigment};
}

// One shared patch of pressure is evaluated in the original surface chart.
// The contact ring displaces a little volume out of the fingertip's path.
// Always start at the bind vertices, including the pigment and corneal layers.
function contact(mesh,patch){
  const dst=mesh.geometry.attributes.position,rest=mesh.userData.bind.array;
  if(!patch||Math.abs(patch.amount)<.0005){
    if(mesh.userData.dented){dst.array.set(rest);dst.needsUpdate=true;mesh.userData.dented=false}
    return;
  }
  const {point:p,normal:n,amount,radius}=patch,inv=1/(radius*radius),a=dst.array;
  a.set(rest);
  for(let i=0;i<a.length;i+=3){
    const x=rest[i]-p.x,y=rest[i+1]-p.y,z=rest[i+2]-p.z;
    const r=(x*x+y*y+z*z)*inv;
    if(r>5.6)continue;
    const d=amount*smooth(.094,.235,rest[i+1])*(.26*Math.exp(-.76*r)-1.26*Math.exp(-r*2.15));
    a[i]+=n.x*d;a[i+1]+=n.y*d;a[i+2]+=n.z*d;
  }
  mesh.userData.dented=true;dst.needsUpdate=true;
}

export function animateShelby(asset,weights,face,dt){
  let moving=false;
  for(const mesh of asset.meshes){
    contact(mesh,face.patch);
    const dict=mesh.morphTargetDictionary, w=mesh.morphTargetInfluences;
    function move(key,goal,speed){
      const index=dict[key];if(index===undefined)return;
      const error=goal-w[index];
      if(Math.abs(error)<.001){if(w[index]!==goal){w[index]=goal;moving=true;}return;}
      w[index]=T.MathUtils.damp(w[index],goal,speed,dt);moving=true;
    }
    motionNames.forEach((name,i)=>move(name,weights[i]??0,face.still?1200:i===10?7:i===4?12:16));
    move('Joy',face.joy,face.still?1200:16);
  }
  const visibleJoy=asset.skin.morphTargetInfluences[asset.skin.morphTargetDictionary.Joy];
  return asset.pigment({...face,joy:visibleJoy??face.joy},dt)||moving;
}

export async function lightMeadow(scene,renderer){
  const room=new RoomEnvironment();
  const prefilter=new T.PMREMGenerator(renderer);
  const environment=prefilter.fromScene(room);
  prefilter.dispose();room.dispose();
  scene.environment=environment.texture;
  scene.environmentIntensity=.40;
  const key=new T.DirectionalLight(0xffecd2,2.14);
  key.position.set(-4.0,4.94,3.81);key.castShadow=true;
  key.shadow.mapSize.set(1536,1536);
  Object.assign(key.shadow.camera,{left:-2.4,right:2.4,top:2.65,bottom:-2.15,near:.1,far:13});
  key.shadow.bias=-.00042;key.shadow.normalBias=.012;key.shadow.radius=8.5;
  scene.add(key);
  const fill=new T.DirectionalLight(0xdceafc,.40);
  fill.position.set(4,3,2);scene.add(fill);
  const rim=new T.DirectionalLight(0xffe1b9,1.95);
  rim.position.set(-2.8,3.8,-5.53);scene.add(rim);
  const bounce=new T.HemisphereLight(0xfff2e4,0xeac6a8,.53);scene.add(bounce);
  // Broad sky reflected from the open field behind the tail. Hemispheric fill
  // opens the reverse angle without adding another reflected spot in the iris.
  const meadowFill=new T.HemisphereLight(0xffeef2,0x19151a,.50);
  meadowFill.position.set(-.35,.45,-1);scene.add(meadowFill);
  // Separate the photographed radiance used on the character from the directed meadow set.
  const receiver=new T.Mesh(new T.PlaneGeometry(30,30),new T.ShadowMaterial({color:0x453653,opacity:.16,depthWrite:false}));
  receiver.rotation.x=-Math.PI/2; receiver.position.y=.012;receiver.receiveShadow=true;scene.add(receiver);
  scene.add(contactWash());scene.userData.sun=key;
  plantGarden(scene);
}
