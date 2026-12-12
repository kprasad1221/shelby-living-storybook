import * as T from './vendor/three.module.js';

export const volumeBounds = {
  min: [-1.12, -0.08, -1.53],
  max: [1.12, 2.37, 1.63],
  size: [116, 118, 112],
};
const toLinear = Uint8Array.from({ length: 256 }, (_, i) => {
  const s = i / 255;
  return Math.round(255 * (s < 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4));
});

async function pigmentVolume() {
  const bitmap = await new T.ImageLoader().loadAsync('hero/mantle-volume.webp');
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(bitmap, 0, 0);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const [nx, ny, nz] = volumeBounds.size,
    columns = 14;
  const volume = new Uint8Array(nx * ny * nz * 4);
  for (let z = 0; z < nz; z++) {
    const left = (z % columns) * nx,
      top = Math.floor(z / columns) * ny;
    for (let y = 0; y < ny; y++) {
      let src = 4 * ((top + y) * canvas.width + left);
      let dst = 4 * (z * ny * nx + y * nx);
      for (let x = 0; x < nx; x++, src += 4, dst += 4) {
        volume[dst] = toLinear[pixels[src]];
        volume[dst + 1] = toLinear[pixels[src + 1]];
        volume[dst + 2] = toLinear[pixels[src + 2]];
        volume[dst + 3] = Math.min(243, Math.round(174 + (210 - pixels[src + 1]) * 0.31));
      }
    }
  }
  const texture = new T.Data3DTexture(volume, nx, ny, nz);
  texture.type = T.UnsignedByteType;
  texture.format = T.RGBAFormat;
  texture.minFilter = T.LinearFilter;
  texture.magFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

// Both renderers use the warm rose wash sparingly. Honey and cream
// follow the model's hand-controlled cross section.
export function tissueMix(r,g,b,y,z) {
  const rose = Math.min(1,Math.max(0,(b-.107)*9)) * Math.min(1,Math.max(0,(r-g-.18)*4));
  return .31 * rose * Math.min(1,Math.max(0,(y-.32)*7));
}

export async function finishMantle(skin) {
  const volume = await pigmentVolume();
  const m = skin.material;
  m.roughness = .70;
  m.userData.pigmentVolume = volume.image;
  m.onBeforeCompile = shader => {
    shader.uniforms.watercolorVolume = {value:volume};
    shader.vertexShader = `
      attribute vec3 _light;
      varying vec3 pigmentPosition, visibility;
    ` + shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      pigmentPosition=position;
      visibility=_light;
    `);
    shader.fragmentShader = `
      varying vec3 pigmentPosition, visibility;
      uniform highp sampler3D watercolorVolume;

      // The pore pattern stays still in material space when the pet is touched.
      float fleck(vec3 p) {
        p = fract(p * vec3(.1031,.11369,.13787));
        p += dot(p, p.yzx + 19.19);
        return fract((p.x+p.y)*p.z);
      }
      float grain(vec3 p) {
        vec3 i=floor(p), f=fract(p);
        f=f*f*(3.-2.*f);
        vec3 a=vec3(1,0,0), b=vec3(0,1,0), c=vec3(0,0,1);
        return mix(mix(mix(fleck(i),fleck(i+a),f.x),mix(fleck(i+b),fleck(i+a+b),f.x),f.y),
                   mix(mix(fleck(i+c),fleck(i+a+c),f.x),mix(fleck(i+b+c),fleck(i+a+b+c),f.x),f.y),f.z);
      }
    `+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec3 coords=(pigmentPosition-vec3(-1.12,-.08,-1.53))/vec3(2.24,2.45,3.16);
      vec3 wash=texture(watercolorVolume,clamp(coords,0.,1.)).rgb;
      vec3 base=diffuseColor.rgb;
      float tissue=saturate((base.b-.107)*9.)*saturate((base.r-base.g-.18)*4.);
      float tooth=grain(pigmentPosition*142.)-.5;
      float stipple=grain(pigmentPosition*36.+7.31)-.5;
      float wrinkle=stipple*.4+tooth;
      diffuseColor.rgb=mix(base,wash,.31*tissue);
      diffuseColor.rgb*=1.+.155*tooth+.114*stipple+.15*(grain(pigmentPosition*8.)-.5);
    `);
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);
      vec3 rx=cross(sy,normal),ry=cross(normal,sx);
      float det=dot(sx,rx);
      vec3 grad=rx*dFdx(wrinkle)+ry*dFdy(wrinkle);
      normal=normalize(normal-sign(det)*(.00025/max(abs(det),1.e-10))*grad);
    `);
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      // The first light is the broad opening in the tree canopy. Two stored
      // visibility integrals soften its penumbra and the sun behind the ears.
      vec3 N=inverseTransformDirection(normal,viewMatrix);
      vec3 V=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
      vec3 K=normalize(vec3(-.64,.79,.61));
      vec3 S=normalize(vec3(-.42,.57,-.83));
      float nk=dot(N,K), ns=dot(N,S);
      float nv=saturate(dot(N,V));
      float sky=.5+.5*N.y;
      float occ=visibility.x;
      float roll=smoothstep(-.45,.98,nk);
      float edge=saturate(1.-nv);
      float sun=max(ns,0.)*visibility.z;
      float key=roll*mix(.34,1.,visibility.y);
      // Soft bounce on the lower jaw and cool skylight on the shaded cheek.
      vec3 ambient=mix(vec3(.49,.40,.365),vec3(.34,.41,.56),sky);
      ambient*=mix(.55,1.,occ);
      vec3 light=ambient + vec3(1.22,1.01,.812)*key + vec3(1.94,1.14,.51)*sun;
      float low=smoothstep(.015,.34,pigmentPosition.y);
      vec3 pigment=diffuseColor.rgb;
      vec3 luminous=pigment*light*mix(.64,1.,low);
      // Chromatic diffusion extends further for red light, especially in
      // narrow crown and tail tips. Preserve a cool lavender half shadow.
      float thin=max(smoothstep(1.40,2.13,pigmentPosition.y),
                     smoothstep(1.05,1.74,-pigmentPosition.z));
      float halo=pow(edge,1.81)*smoothstep(-.46,.62,ns);
      // The warm transmission at the edge of each thin lobe wraps toward
      // the camera even where its normal points away from the backlight.
      float crown=smoothstep(1.35,1.92,pigmentPosition.y);
      float kick=pow(saturate(dot(N,normalize(vec3(-.8,1.,-.1)))),3.);
      luminous+=vec3(1.,.54,.255)*kick*mix(.27,.87,crown)*occ;
      luminous+=vec3(.26,.212,.132)*(1.-tissue)*mix(.61,1.,occ)*(.65+.35*low);
      luminous+=tissue*vec3(.162,.037,.016)*(1.-roll)*(.28+.72*sky)*occ;
      luminous+=vec3(1.52,.72,.243)*halo*(.43+thin)*(.27+.73*visibility.z);
      float velvet=pow(edge,3.1)*smoothstep(-.8,.65,N.y);
      luminous+=vec3(.327,.216,.232)*velvet*occ;
      // Two finite, soft sources: a broad satin highlight and its tighter core.
      float h=saturate(dot(N,normalize(V+K)));
      float hSun=saturate(dot(N,normalize(V+S)));
      // Reflection of a second, higher opening in the canopy.
      vec3 window=normalize(vec3(-.32,1.,.01));
      float glint=saturate(dot(N,normalize(V+window)));
      float satin=.080*pow(h,8.)+.124*pow(h,62.+28.*stipple);
      float coat=.19*pow(h,175.+70.*stipple)+.18*pow(hSun,53.)*visibility.z;
      luminous+=vec3(1.,.924,.818)*(satin*visibility.y+coat*visibility.x)*occ;
      luminous+=vec3(1.,.88,.725)*(.069*pow(glint,22.)+.204*pow(glint,160.))*occ*mix(.46,1.,thin);
      outgoingLight=luminous+.20*totalSpecular+.024*totalDiffuse;
      #include <opaque_fragment>
    `);
  };
  m.customProgramCacheKey=()=>'rose-wash-v10';
  m.needsUpdate=true;
  return volume;
}

export function finishFace(mesh) {
  const m=mesh.material;
  if (mesh.name.endsWith('_Iris')) {
    m.roughness=.41;
    m.envMapIntensity=.22;
    m.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        // Amber stays luminous on the shadow side of the head. The aperture
        // keeps a darker pupil with a moving reflection on its curved surface.
        float highlight=smoothstep(.68,.94,diffuseColor.b);
        vec3 optic=diffuseColor.rgb;
        float dark=1.-smoothstep(.075,.55,optic.r);
        vec3 irisLight=mix(vec3(1.15,1.04,1.025),vec3(1.2,1.13,1.05),dark);
        outgoingLight=mix(irisLight*optic,.90*totalDiffuse,.27)
                    + totalSpecular*mix(.39,.12,dark)+highlight*.49;
        float film=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.24);
        outgoingLight+=vec3(.115,.16,.193)*film*(.4+.6*dark);
        #include <opaque_fragment>
      `);
    };
  }
}
