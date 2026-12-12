"""Shelby's continuous petal crown, cheeks, ribbon edge and weight-bearing mantle.

Right handed, Y up. The nose points toward +Z. The crest and tail are leaned
lofts with unequal end radii. The scallop edge is a shared geometric landmark
for the field, the pigment chart and the moving lip.
"""
import numpy as np
from vtkmodules.vtkCommonDataModel import vtkImageData
from vtkmodules.vtkFiltersCore import vtkFlyingEdges3D, vtkQuadricDecimation
from vtkmodules.util.numpy_support import numpy_to_vtk, vtk_to_numpy


def smooth(a, b, x):
    p = np.clip((x - a) / (b - a), 0., 1.)
    return p * p * (3 - 2 * p)


def union(a, b, width):
    overlap = np.maximum(width - np.abs(a - b), 0)
    return np.minimum(a, b) - overlap * overlap / (4 * width)


def round_body(x, y, z, rx, ry, rz, power=2.0):
    # A circular lower cross section with independently controlled cheek width.
    if power == 2:
        planar = (x/rx)**2 + (z/rz)**2
    else:
        planar = (np.abs(x/rx)**power + np.abs(z/rz)**power)**(2/power)
    return (np.sqrt(planar + (y/ry)**2) - 1) * np.minimum(rx, min(ry, rz))


def lobe(x, y, z, base, tip, radius, root, bend):
    """Inclined petal, narrow at its insertion, with a slightly tilted, full cap."""
    a, b, c = base
    dx, dy, dz = np.subtract(tip, base)
    length = np.hypot(np.hypot(dx, dy), dz)
    dx, dy, dz = dx/length, dy/length, dz/length
    x, y, z = x-a, y-b, z-c
    h = (x*dx + y*dy + z*dz) / length
    t = np.clip(h, 0, 1)
    arc = 4*t*(1-t)
    # Round the shoulder over its last third. The two terminal caps are spherical.
    r = root + (radius-root)*smooth(-.1, .93, t)
    x = x - dx*length*t - bend[0]*arc
    y = y - dy*length*t - bend[1]*arc
    z = z - dz*length*t - bend[2]*arc
    return np.sqrt(x*x+y*y+z*z) - r


def spine(x, z):
    # Slight lateral sweep through the saddle exposes the second rear bud.
    return x-.166*smooth(.15,1.85,-z), z+.19*smooth(.04,2.06,-z)


def hem(x, z):
    x,z=spine(x,z)
    # A very shallow smile flows into the first high point below each cheek.
    # Carry three unequal scallops on the long mantle and turn up at the tail.
    face = .431 + .012*smooth(.00,.31,np.abs(x)) - .013*smooth(.31,.46,np.abs(x)) + .092*smooth(.44,.72,np.abs(x))
    wave = .392 + .078*np.cos((z - .55)*6.94) + .021*np.cos((z-.57)*3.66)
    wave += .048*np.exp(-((z-.55)/.27)**2)
    # Roll the outer folds down, exposing the rose wash over the edge.
    wave = wave - .016*smooth(.77,1.22,np.abs(x))*np.exp(-((z+.19)/.68)**4)
    wave += .037*smooth(1.43, 1.87, -z)
    return face + (wave-face) * (1 - smooth(.55, 1.13, z))


def sculpt(x, y, z):
    edge = hem(x,z)
    x,z = spine(x,z)
    # The crown sits back from the brow. A broader cheek below the equator
    # gives her the low, full face in the three-quarter berry drawing.
    head_z = .61 - .080*(y-.91)
    head_width = .894 - .041*(y-.90) + .019*np.exp(-((y-.7)/.23)**2)
    shape = round_body(x,y-.935,z-head_z,head_width,.746,.851,2.09)
    jaw = round_body(x,y-.488,z-.830,.762,.310,.642,2.24)
    shape = union(shape, jaw, .175)

    # A shallow socket, with a soft roll around the amber eye. The optical
    # surfaces are sampled from this same field and follow the change in slope.
    vertical=(y-.785)/.277
    angle=np.arctan2(np.abs(x),z-.61)
    radius=np.hypot((angle-.544+.017*vertical)/.254,vertical)
    recess=.0032*(1.-smooth(.59,1.13,radius))
    roll=.0015*np.exp(-((radius-1.12)/.153)**2)
    shape += (recess-roll)*smooth(.86,1.13,z)

    # An unbroken oval saddle, narrowing where it passes under the tail buds.
    body = round_body(x, y-.464, z+.485, .730,.475,1.295, 2.30)
    shape = union(shape, body, .240)
    width = .954 - .048*np.cos(6.94*(z-.51)) + .038*np.exp(-((z-.12)/.37)**2)
    # The two fans behind each cheek are cross sections of the skirt itself.
    # Let their tangent run back into the belly without an extra joint.
    width += .115*np.exp(-((z-.123)/.296)**2)+.184*np.exp(-((z+.427)/.302)**2)
    skirt = round_body(x, y-(.373+.58*(edge-.389)), z+.377, width,.212,1.558,2.65)
    skirt += .21*smooth(.42,1.08,z)
    shape = union(shape, skirt, .103)
    sole = round_body(x,y-.236,z+.332,.789,.244,1.383,2.48)
    shape = union(shape,sole,.128)

    for sign in (-1, 1):
        sx = sign*x
        foot = round_body(sx-.672, y-.118, z-.493, .284,.152,.372,2.32)
        shape = union(shape,foot,.090)
        hind = round_body(sx-.529,y-.130,z+.541,.285,.145,.339,2.24)
        shape = union(shape,hind,.082)

        # Each pair has a different depth and lean, so the negative spaces
        # between them open in sequence around the silhouette.
        tall = sign < 0
        inner = lobe(sx,y,z,(.164,1.382,.609),
                     (.293 if tall else .324,2.016 if tall else 1.952,.274 if tall else .147),
                       .302 if tall else .291,.153,(-.015,.006,.025))
        outer = lobe(sx,y,z,(.461,1.347,.521),
                     (.811,1.771 if tall else 1.711,.226 if tall else .082),
                     .265,.157,(-.009,.014,.012))
        petals = union(inner, outer, .037)
        shape = union(shape,petals,.098)
        tail = lobe(sx,y,z,(.155,.574,-1.074),(.119 if tall else .395,.916 if tall else .868,-1.573 if tall else -1.493),
                    .196,.135,(-.015,.022,.010))
        shape = union(shape,tail,.110)

    # Roll a single lip into the field and cut a shallow trough above it.
    # Attenuate this detail on the back of the head and under the mantle.
    outer = smooth(.39,.73,np.abs(x)) + smooth(1.01,1.22,z) + smooth(1.43,1.78,-z)
    thickness = .054 + .004*smooth(.78, 1.25, z)
    d = y-edge
    # A flattened skirt has a smaller field gradient along its edge.
    # Compensate before rolling the bead, particularly at the rear tip.
    gain = .234 + .065*smooth(.56,1.22,z)
    rim = gain*(.041*np.exp(-(d/thickness)**2) - .004*np.exp(-((d-.061)/.024)**2))
    shape -= np.minimum(outer,1.)*rim
    # The front of the seam flattens into a soft lower lip. The small
    # depression above it is continuous with the two corners of the mouth.
    pad=smooth(1.08,1.38,z)*(1-smooth(.25,.53,np.abs(x)))
    shape -= pad*(.030*np.exp(-((d+.017)/.080)**2)-.009*np.exp(-((d-.058)/.029)**2))
    # Small paired nose dimples stay part of the face when she smiles.
    shape += .009*np.exp(-((np.abs(x)-.086)/.022)**2-((y-.575)/.021)**2)*smooth(1,1.28,z)
    # Smooth compression against the ground, including the two front pads.
    return -union(-shape, y-.018, .044)


def unit(v):
    return v/np.maximum(1e-9, np.linalg.norm(v, axis=1)[:,None])


def derivative(p, h=.0015):
    return np.stack([(sculpt(*(p+d).T)-sculpt(*(p-d).T))/(2*h) for d in np.eye(3)*h],axis=1)


def mesh(step=.015, budget=76400):
    origin = np.array([-1.4303,-.1014,-2.3018])
    xyz = [np.arange(a,b,step,dtype=np.float32)
           for a,b in zip(origin,(1.43,2.45,1.69))]
    x,y,z = xyz
    data = np.empty((len(z),len(y),len(x)),np.float32)
    for k in range(0,len(z),12):
        data[k:k+12] = sculpt(x[None,None,:],y[None,:,None],z[k:k+12,None,None])
    image = vtkImageData()
    image.SetDimensions(*map(len,xyz))
    image.SetSpacing(step,step,step)
    image.SetOrigin(*origin)
    image.GetPointData().SetScalars(numpy_to_vtk(data.ravel(),deep=True))
    surface = vtkFlyingEdges3D()
    surface.SetInputData(image)
    surface.SetValue(0,0.)
    surface.ComputeNormalsOff()
    surface.Update()
    poly = surface.GetOutput()
    reduce = vtkQuadricDecimation()
    reduce.SetInputData(poly)
    reduce.SetTargetReduction(max(0.,1-budget/poly.GetNumberOfCells()))
    reduce.VolumePreservationOn()
    reduce.Update()
    poly = reduce.GetOutput()
    p = vtk_to_numpy(poly.GetPoints().GetData()).astype('f8')
    ids = vtk_to_numpy(poly.GetPolys().GetConnectivityArray()).reshape(-1,3).copy()
    # Reproject after simplification. Analytic normals remove grid-bias from
    # specular highlights, especially on the small radii of the gold seam.
    for _ in range(2):
        g = derivative(p)
        p -= g*(sculpt(*p.T)/np.maximum((g*g).sum(1),.12))[:,None]
    n = unit(derivative(p))
    a,b,c = p[ids].transpose(1,0,2)
    if (np.cross(b-a,c-a)*n[ids[:,0]]).sum()<0:
        ids = ids[:,[0,2,1]]
    return p,n,ids,data,origin,step
