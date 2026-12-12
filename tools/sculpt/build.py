"""Build an editable field sculpt and its optical surfaces into a self-contained GLB."""
import argparse
from io import BytesIO
import json
import math
from pathlib import Path
import struct

import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates
from scipy.sparse import coo_matrix

from form import derivative, hem, mesh, sculpt, smooth, unit


def lighting(p, normals, triangles, field, origin, step):
    """Integrate sky visibility, the broad key and the grazing backlight at rest."""
    light = np.zeros((len(p),3))
    normalizer = np.zeros_like(light)

    def visible(ids, direction):
        base = p[ids] + .012*normals[ids]
        distance = np.full(len(ids), 2.)
        for t in (.032,.062,.108,.176,.27,.39,.56,.78,1.04,1.33,1.67):
            q = ((base-origin)+t*direction)/step
            f = map_coordinates(field, q[:,::-1].T, order=1, cval=1.)
            distance = np.minimum(distance, f/(.018+.08*t))
        return smooth(-.72,.85,distance)

    for k in range(80):
        y = 2*(k+.5)/80-1
        r = math.sqrt(1-y*y)
        a = k*2.399963
        d = np.array([r*math.cos(a), y, r*math.sin(a)])
        cosine = normals@d
        ids = np.flatnonzero(cosine>0.)
        floor = 1 - .83*np.maximum(0,-y)*np.exp(-p[ids,1]*5)
        weight = cosine[ids]*(.75+.25*y)
        light[ids,0] += visible(ids,d)*weight*floor
        normalizer[ids,0] += weight
    for j, axis in enumerate(([-.64,.79,.61],[-.42,.57,-.83]),1):
        a = np.array(axis)/np.linalg.norm(axis)
        right = np.cross(a,[0,1,0])
        up = np.cross(right,a)
        for i in range(20):
            angle = i*2.399963
            d = a+.40*math.sqrt((i+.5)/20)*(right*np.sin(angle)+up*np.cos(angle))
            d /= np.linalg.norm(d)
            ids = np.flatnonzero(normals@d>-.22)
            weight = smooth(-.22,.28,normals[ids]@d)
            light[ids,j] += visible(ids,d)*weight
            normalizer[ids,j] += weight
    light /= np.maximum(normalizer,1e-6)
    # Remove sampling chatter along narrow creases. Wire the graph on the
    # geometric shell before assembling separate corneal surfaces.
    edges = np.concatenate([triangles[:,[0,1]],triangles[:,[1,2]],triangles[:,[2,0]]])
    graph = coo_matrix((np.ones(len(edges)),edges.T),shape=(len(p),len(p))).tocsr()
    for _ in range(3):
        light = .50*light+.50*(graph@light)/np.maximum(graph.sum(axis=1).A,1)
    return light


def mantle_paint():
    # A continuous cross section normal to the hem, independent of facial markings.
    h,w=768,8
    d = .5-(np.arange(h)[:,None]+.5)/h
    def between(a,b,c):
        return np.array(a)+(np.array(b)-np.array(a))*c[...,None]
    pink = (245,171,167)
    gold = (249,207,116)
    cream = (255,242,211)
    rim = between(gold,(255,226,139),np.exp(-((d-.015)/.024)**2))
    color = between(cream,rim,smooth(-.046,-.040,d))
    color = between(color,pink,smooth(.039,.045,d))
    color = np.broadcast_to(color,(h,w,3))
    return np.uint8(np.clip(color,0,255))


def optical_surface(side):
    """Reproject the entire amber bed onto the cheek, with a convex corneal cap."""
    rings, sectors = 17, 80
    uv = [(0.,0.)]
    faces = [(0,1+i,1+(i+1)%sectors) for i in range(sectors)]
    for j in range(1,rings+1):
        for i in range(sectors):
            a = i*math.tau/sectors
            uv.append((j/rings*math.cos(a), j/rings*math.sin(a)))
            if j>1:
                start=1+(j-2)*sectors
                left=start+i
                right=start+(i+1)%sectors
                faces.extend([(left,left+sectors,right+sectors),(left,right+sectors,right)])
    u,v=np.array(uv).T
    t = side*(.544-.017*v)+u*.254*(1+.057*v)
    y = .785 + v*.277 - side*u*.008
    dx,dz = np.sin(t),np.cos(t)
    low,high = np.full(len(t),.47),np.full(len(t),1.24)
    for _ in range(19):
        r=(low+high)*.5
        inside=sculpt(dx*r,y,.61+dz*r)<0
        low[inside]=r[inside]
        high[~inside]=r[~inside]
    q=np.column_stack((r*dx,y,.61+r*dz))
    n=unit(derivative(q))
    radius=u*u+v*v
    points=q+n*(.003+.030*np.maximum(0.,1-radius)**1.37)[:,None]
    # Tilt the corneal normals toward the edge for a travelling light reflection.
    tangent=np.column_stack((dz,np.zeros_like(dz),-dx))
    n=unit(n+.507*tangent*u[:,None]+np.column_stack((0*v,.38*v,0*v)))
    return points,n,np.asarray(faces),np.column_stack((.5+.5*u,.5-.5*v))


class Glb:
    """Write indexed surfaces, linear vertex colors and named expression targets."""
    def __init__(self):
        self.binary=bytearray()
        self.doc={'asset':{'version':'2.0','generator':'Pixel Rhythms Labs / Shelby'},
                  'scene':0,'scenes':[{'nodes':[]}],'nodes':[],'meshes':[],
                  'bufferViews':[],'accessors':[],'materials':[],'textures':[],'images':[]}

    def view(self,raw):
        self.binary.extend(bytes(-len(self.binary)%4))
        self.doc['bufferViews'].append(dict(buffer=0,byteOffset=len(self.binary),byteLength=len(raw)))
        self.binary.extend(raw)
        return len(self.doc['bufferViews'])-1

    def attribute(self,array,indices=False,bounds=False):
        a=np.ascontiguousarray(array,dtype=('<u2' if array.max()<65536 else '<u4') if indices else '<f4')
        channels=1 if len(a.shape)==1 else a.shape[1]
        acc=dict(bufferView=self.view(a.tobytes()), componentType={np.dtype('uint16'):5123,np.dtype('uint32'):5125,np.dtype('float32'):5126}[a.dtype],
                 type={1:'SCALAR',2:'VEC2',3:'VEC3',4:'VEC4'}[channels],count=len(a))
        self.doc['bufferViews'][acc['bufferView']]['target'] = 34963 if indices else 34962
        if bounds:
            acc.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
        self.doc['accessors'].append(acc)
        return len(self.doc['accessors'])-1

    def part(self,name,vertices,normals,triangles,attributes,paint,joy=None):
        raw=BytesIO()
        Image.fromarray(paint).save(raw,format='PNG',optimize=True)
        i=len(self.doc['nodes'])
        self.doc['images'].append(dict(bufferView=self.view(raw.getvalue()),mimeType='image/png'))
        self.doc['textures'].append(dict(source=i))
        self.doc['materials'].append(dict(name=name,pbrMetallicRoughness=dict(
            baseColorTexture={'index':i},roughnessFactor=.46 if i==0 else .24,metallicFactor=0)))
        attrs={'POSITION':self.attribute(vertices,bounds=True),'NORMAL':self.attribute(normals)}
        attrs.update({k:self.attribute(a) for k,a in attributes.items()})
        primitive=dict(attributes=attrs,indices=self.attribute(triangles.ravel(),indices=True),material=i)
        part=dict(name=name,primitives=[primitive])
        if joy is not None:
            primitive['targets']=[{'POSITION':self.attribute(joy,bounds=True)}]
            part['weights']=[0.0]
            part['extras']={'targetNames':['Joy']}
        self.doc['meshes'].append(part)
        self.doc['nodes'].append(dict(name=name,mesh=i))
        self.doc['scenes'][0]['nodes'].append(i)

    def save(self,path):
        self.binary.extend(bytes(-len(self.binary)%4))
        self.doc['buffers']=[{'byteLength':len(self.binary)}]
        description=json.dumps(self.doc,separators=(',',':')).encode()
        description+=b' '*(-len(description)%4)
        head=struct.pack('<4sIII4s',b'glTF',2,28+len(description)+len(self.binary),len(description),b'JSON')
        path.write_bytes(head+description+struct.pack('<I4s',len(self.binary),b'BIN\0')+self.binary)


def iris_still(side):
    # Unlit rest painting for interchange. The runtime supplies the articulated lids.
    u,v = np.meshgrid(np.linspace(-1,1,384),np.linspace(1,-1,512))
    r = np.hypot((u+.16*side)/.57,(v+.065)/.706)
    def lerp(a,b,t):
        return np.array(a)+(np.asarray(b)-np.asarray(a))*t[...,None]
    gold=lerp((255,228,139),(224,166,73),smooth(.43,1.,np.hypot(u,v)))
    iris=lerp((49,39,34),(144,119,86),smooth(-.21,.76,-v))
    iris=lerp(iris,(40,32,29),1-smooth(.57,.73,r+.16*(-v)))
    iris=lerp(iris,(66,35,37),smooth(.81,.97,r))
    color=lerp(iris,gold,smooth(.973,1.,r))
    gleam=np.hypot((u+.16*side+.125)/.129,(v-.195)/.158)
    return np.uint8(lerp(color,(255,248,222),1-smooth(.84,1.03,gleam)))


def build(path, source=None, draft=False):
    if source:
        stored=np.load(source)
        p,n,tri,field,origin,step=(stored[k] for k in ('p','n','t','v','o','s'))
    else:
        p,n,tri,field,origin,step=mesh()
    edges=np.sort(np.vstack([tri[:,[0,1]],tri[:,[1,2]],tri[:,[2,0]]]),axis=1)
    unique,counts=np.unique(edges,axis=0,return_counts=True)
    if not (np.all(counts==2) and len(p)-len(unique)+len(tri)==2):
        bad = unique[counts!=2]
        raise ValueError(f'Mantle topology check failed. Euler {len(p)-len(unique)+len(tri)}. '
                         f'{len(bad)} bad edges. Locations {p[bad[:3]]}')
    print('Closed shell',len(p),'vertices',len(tri),'triangles',flush=True)
    x,y,z=p.T
    edge=hem(x,z)
    d=y-edge
    theta=np.arctan2(x,z-.61)
    # In the sheet the central gold pad is broader than the wavy edge.
    # Keep the upper edge at the same height where the mouth opens.
    pad=smooth(1.08,1.38,z)*(1-smooth(.22,.52,np.abs(x)))
    band=.042+(d-.042)/(1+.59*pad*(1.-smooth(.021,.065,d)))
    paint=np.column_stack((np.full_like(d,.5),np.clip(.5-band,.006,.994)))
    # The original lip chart stays attached as the skin rolls forward in Joy.
    chart=np.column_stack((.5+theta/(2*math.pi),(.46+d)/2.5))
    chart[:,1]=np.clip(chart[:,1],0.,1.)
    front=smooth(.97,1.33,z)
    corners=front*np.exp(-((np.abs(x)-.236)/.14)**2-((d-.018)/.154)**2)
    cushion=front*np.exp(-(x/.215)**2-((d+.070)/.094)**2)
    joy=np.column_stack((x*.038*corners,.034*corners-.046*cushion,.019*cushion))*smooth(.13,.285,y)[:,None]
    irradiance=np.ones_like(p) if draft else lighting(p,n,tri,field,origin,step)
    a = smooth(1.32,2.24,y)
    cheek = np.exp(-((np.abs(x)-.632)/.138)**2-((y-.621)/.107)**2-((z-1.142)/.31)**2)
    pink = smooth(.04,.093,d)
    # Soft pigment pools, blush and cool ambient occlusion under each fold.
    base=np.column_stack((1.-pink*.012,
                          1.-pink*(.14*a+.28*cheek+.148*smooth(.34,.94,-z)),
                          1.-pink*(.071*a+.131*cheek+.084*smooth(.34,.94,-z))))
    # Large grain stays fixed to skin through the front, cheek and tail.
    noise = (np.sin(14*x+6*np.sin(4*z)+7*y)*np.sin(18*y-11*z+np.sin(7*x))+
             .68*np.cos(27*x-14*y+18*z)*np.sin(15*x+29*y+23*z)+
             .42*np.sin(53*y-19*z+37*x)*np.cos(31*y+52*z))
    base *= 1. + pink[:,None]*np.array([.027,.102,.077])*noise[:,None]
    base*=1.-np.array([.42,.68,.76])*(1-irradiance[:,0:1])**1.15*(.46+.54*pink[:,None])
    glb=Glb()
    glb.part('Shelby_Mantle',p,n,tri,
             {'TEXCOORD_0':paint,'TEXCOORD_1':chart,'COLOR_0':np.clip(base,0,1),'_LIGHT':irradiance},
             mantle_paint(),joy)
    for side,name in ((-1,'L'),(1,'R')):
        pos,normal,faces,uv=optical_surface(side)
        glb.part('Eye_'+name+'_Iris',pos,normal,faces,{'TEXCOORD_0':uv},iris_still(side))
    glb.save(path)


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('out',type=Path)
    parser.add_argument('--mesh',type=Path,help='Reuse a local mesh cache while testing lights')
    parser.add_argument('--draft',action='store_true',help='Skip sky and area-light tracing')
    args=parser.parse_args()
    build(args.out,args.mesh,args.draft)
