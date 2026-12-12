/** Build a local ES module bundle from the pinned Three.js npm package. */
import {mkdirSync,copyFileSync,readFileSync,writeFileSync} from 'node:fs'
import {basename} from 'node:path'
const dir='dist/study/vendor/', root='node_modules/three/'
mkdirSync(dir,{recursive:true})
for (const src of ['LICENSE','build/three.core.js','build/three.module.js']) {
  copyFileSync(root+src,dir+basename(src))
}
for(const src of ['loaders/GLTFLoader','utils/BufferGeometryUtils','utils/SkeletonUtils','environments/RoomEnvironment']){
  const js=readFileSync(root+'examples/jsm/'+src+'.js','utf8')
    .replaceAll("from 'three'", "from './three.module.js'").replaceAll("from '../utils/", "from './")
  writeFileSync(dir+basename(src)+'.js',js)
}
