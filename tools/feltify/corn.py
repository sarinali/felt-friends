"""Dress the scanned cob with rows of kernels and folded husk leaves."""
import bpy
from mathutils.bvhtree import BVHTree
import numpy as np
from numpy import sin, cos, pi


def surface(rows, cols):
    t, a = np.meshgrid(np.linspace(.001, pi-.001, rows+1),
                       np.arange(cols)*2*pi/cols, indexing='ij')
    i = np.arange(rows*cols)
    j = i+1-(i%cols == cols-1)*cols
    faces = np.vstack([np.c_[i,i+cols,j],np.c_[j,i+cols,j+cols]])
    return t.ravel(), a.ravel(), faces


def dress(obj, pigment):
    src = obj.data
    rng = np.random.default_rng(106)
    # Work in viewer coordinates, in millimetres. Retain the scan as the core.
    p = np.array([v.co[:] for v in src.vertices])[:,[0,2,1]]*[1000,1000,-1000]
    p[:,[0,2]] *= .86
    p[:,1] = .94*p[:,1]-2
    points = [p]
    colors = [pigment*[.52,.36,.12]]
    src.calc_loop_triangles()
    indices = [np.array([f.vertices[:] for f in src.loop_triangles])]
    count = len(p)

    def add(x,y,z,c,faces):
        nonlocal count
        points.append(np.c_[x,y,z])
        colors.append(c)
        indices.append(faces+count)
        count += len(x)

    t,a,faces = surface(12,16)
    def rounded(v):
        return np.sign(v)*abs(v)**.62
    u,v,w = rounded(sin(t)*cos(a)),rounded(cos(t)),rounded(-sin(t)*sin(a))
    for row in range(16):
        y = -35+row*5.2
        radius = np.interp(y,[-35,-12,10,25,33,38,43],[16,16.4,15.7,14,11.8,9.4,5.7])
        columns = 14 if row < 13 else (12,10,7)[row-13]
        for j in range(columns):
            angle = 2*pi*j/columns+.025*sin(row*.6)
            width = radius*sin(pi/columns)*.94
            radial = radius-2.8+2.85*w+rng.uniform(-.18,.18)
            hue = rng.uniform(.36,.61)
            dye = (.55+.45*np.maximum(w,0))[:,None]*[.99,hue,.018]
            add(radial*sin(angle)+width*u*cos(angle), y+2.52*v+rng.uniform(-.14,.14),
                radial*cos(angle)-width*u*sin(angle),dye,faces)

    # Wrap the bottom and flare the leaf tips away from the cheeks.
    t,a,faces = surface(84,64)
    h = (1+cos(t))/2
    across = cos(a)*sin(t)**.72
    for side in (-1,1):
        for layer,(height,start,turn) in enumerate([(62,2.5,.44),(57,1.08,.62),(37,.32,.81)]):
            angle = side*(start+turn*h)+across*(1.03-.4*h)
            radius = 12+6.5*(1-np.exp(-11*h))+layer*.88+10*h**4
            radius += -1.2*sin(a)*sin(t)+.32*cos(13*across)
            y = -47.5+(height+side*(2+layer))*h
            light = .74+.3*h+.14*cos(14*across)+.33*np.exp(-80*across**2)
            dye = light[:,None]*[[.10,.32,.024],[.17,.45,.032],[.059,.26,.018]][layer]
            add(radius*sin(angle),y,radius*cos(angle),dye,faces)

    g = bpy.data.meshes.new('Husk and kernels')
    xyz = np.vstack(points)[:,[0,2,1]]*[.001,-.001,.001]
    g.from_pydata(xyz.tolist(),[],np.vstack(indices).tolist())
    g.materials.append(src.materials[0])
    g.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
    g.polygons.foreach_set('use_smooth',np.ones(len(g.polygons),dtype=bool))
    g.update()
    obj.data = g
    # Keep a little wool in the seams. Spend most strands on exposed surfaces.
    tree = BVHTree.FromPolygons(xyz.tolist(), np.vstack(indices).tolist(), all_triangles=True)
    def exposure(face):
        normal = face.normal
        hit = tree.ray_cast(face.center + normal*.00002, normal)[3]
        if hit is None:
            return 1.
        return .035 + .32*min(1., hit/.004)

    weights = np.fromiter((exposure(f) for f in g.polygons), dtype='f')
    g.attributes.new('wool_density', 'FLOAT', 'FACE').data.foreach_set('value', weights)
    obj['wool_scale'] = .62
    return np.vstack(colors)
