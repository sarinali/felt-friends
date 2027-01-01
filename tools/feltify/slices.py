"""Prepare the melon and papaya characters from the downloaded Mint meshes."""
from pathlib import Path
import sys
import bpy, bmesh
import numpy as np
from mathutils import Matrix, Vector
from felting import rebuild, export, colors_for
from mathutils.bvhtree import BVHTree
from mathutils.interpolate import poly_3d_calc

sources = Path(__file__).resolve().parents[2]/'sources'
names = ['watermelon-slice', 'cantaloupe-half', 'honeydew-melon', 'papaya-half']

def center(mesh):
    p = np.array([v.co[:] for v in mesh.vertices])
    mesh.transform(Matrix.Translation(-Vector((p.max(0)+p.min(0))*.5)))
    mesh.transform(Matrix.Scale(.096 / np.ptp(p,axis=0).max(),4))

def cut(mesh,axis,offset,positive=False):
    bm=bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=.00001)
    n=Vector();n[axis]=1
    result=bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],
        plane_co=n*offset,plane_no=n,clear_inner=positive,clear_outer=not positive,dist=.000001)
    rim=[e for e in result['geom_cut'] if isinstance(e,bmesh.types.BMEdge) and e.is_boundary]
    bmesh.ops.holes_fill(bm,edges=rim,sides=0)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()

def front_sample(m):
    """Return front depth (mm) and base dye from the source UV triangles."""
    m.calc_loop_triangles()
    vertices=[v.co.copy() for v in m.vertices]
    triangles=[tuple(t.vertices) for t in m.loop_triangles]
    loops=[tuple(t.loops) for t in m.loop_triangles]
    tree=BVHTree.FromPolygons(vertices,triangles,all_triangles=True)
    uv=[l.uv.copy() for l in m.uv_layers.active.data]
    _,tex=colors_for(m.materials[0])
    h,w=tex.shape[:2]
    def sample(x,z):
        p,_,idx,_=tree.ray_cast((x/1000,-.1,z/1000),(0,1,0))
        if idx is None:return None
        weights=poly_3d_calc([vertices[j] for j in triangles[idx]],p)
        u,v=sum((uv[j]*a for j,a in zip(loops[idx],weights)),Vector((0,0)))
        return p.y*1000,tex[int(v%1*h),int(u%1*w)]
    return sample

def prep(name):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.import_scene.gltf(filepath=str(sources/(name+'.glb')))
    o=next(ob for ob in bpy.context.scene.objects if ob.type=='MESH')
    m=o.data
    m.transform(o.matrix_world)
    o.matrix_world=Matrix.Identity(4)
    center(m)
    if name=='cantaloupe-half':
        # Isolate one of the two joined halves. Retain a quarter with its rind.
        cut(m,0,.0002,True)
        center(m)
        m.transform(Matrix.Rotation(np.pi/2,4,'Y'))
        center(m)
        sample=front_sample(m)
        cut(m,2,.003)
        cut(m,1,-.028,True)
        cut(m,1,.007)
    elif name=='honeydew-melon':
        # The downloaded asset is a whole honeydew.
        cut(m,2,.004)
        cut(m,1,-.016,True)
        cut(m,1,.016)
    elif name=='papaya-half':
        # Present the seed pocket forward and the long fruit upright.
        p=np.array([v.co[:] for v in m.vertices])
        _,axes=np.linalg.eigh(np.cov(p.T))
        y=-axes[:,0]*np.sign(axes[2,0])
        z=-axes[:,2]*np.sign(axes[0,2])
        m.transform(Matrix(np.array([np.cross(y,z),y,z])).to_4x4())
    center(m)
    if name=='papaya-half':
        sample=front_sample(m)
    o.name=name
    pigment=rebuild(o,915,.00065 if name in ('cantaloupe-half','papaya-half') else .001)
    m=o.data
    xyz=np.array([v.co[:] for v in m.vertices])*1000
    x,y,z=xyz.T
    print(name,xyz.min(0),xyz.max(0),flush=True)
    def fade(t):
        t=t.clip(0,1)
        return t*t*(3-2*t)
    def dye(weight,color):
        w=weight[:,None]
        pigment[:]=pigment*(1-w)+np.asarray(color)*w
    if name=='cantaloupe-half':
        # Transfer actual cantaloupe pulp, seed bed and rind from the original
        # cut plane. Map its lower half to the newly shortened quarter.
        radius=np.hypot(x,(z-z.max())*1.05)
        face=fade((abs(y)-13)/4)
        core=fade((44-radius)/7)
        dye(core,np.array([1,.33,.063]))
        for k in np.flatnonzero(face>0):
            t=sample(x[k]*.94,(z[k]-23)*.89+2.6)
            if t is None:continue
            depth,col=t
            # Reproduce the indentation just below the seed line.
            cavity=np.clip((depth+46)/8,0,1)*np.clip((z[k]-9)/10,0,1)*np.clip((25-abs(x[k]))/6,0,1)
            xyz[k,1]-=np.sign(y[k])*cavity*face[k]*4
            flesh=np.clip(col*[1.33,.84,.55],0,1)
            pigment[k]+=face[k]*(flesh-pigment[k])
        # Pale band below the orange pulp, then a netted tan rind.
        hue=pigment.copy()
        dye(fade((radius-39)/5),[.66,.77,.21])
        dye(fade((radius-42)/4),[.24,.38,.07])
        dye(fade((radius-45)/2)*.85,np.clip(hue*[1.2,.92,.7],.03,.87))
        m.vertices.foreach_set('co',(xyz*.001).astype('f').ravel())
    elif name=='honeydew-melon':
        radius=np.hypot(x,(z-z.max())/1.03)
        rind=fade((radius-41)/4)
        tone=.93+.09*pigment[:,0:1]+.024*np.sin(x[:,None]*.6)
        dye(np.ones(len(x)),np.array([.50,.88,.25])*tone)
        dye(fade((radius-37)/6),[.83,.98,.47])
        dye(rind,[.082,.39,.065])
    elif name=='watermelon-slice':
        # Move the seed pair away from the face and scatter smaller black seeds.
        front=fade((-y-2)*.3)
        dye(front*fade((z+30-.006*x*x)/5),[.94,.06,.1])
        for sx,sz in [(-5,27),(6,18),(-13,11),(0,6),(17,3),(-21,-8),(25,-14),(-29,-17)]:
            r=((x-sx+(z-sz)*sx*.012)/2.2)**2+((z-sz)/3.35)**2
            dye(front*fade(1.55-r),[.045,.009,.012])
    elif name=='papaya-half':
        # Resample only the cut face. The inverse mapping raises the original
        # pocket above the smile without distorting the outer silhouette.
        front=fade((4-y)/5)
        weight=front*fade((22-abs(x))/8)*fade((39-abs(z))/12)
        lookup_z=np.interp(z,[-48,-26,-10,8,24,48],[-48,-36,-29,-7,15,48])
        for k in np.flatnonzero(weight>0):
            t=sample(x[k],lookup_z[k])
            if t is None:continue
            depth,col=t
            xyz[k,1]+=weight[k]*(depth-y[k])
            pigment[k]+=weight[k]*(col-pigment[k])
        # The face occupies orange flesh below the pocket.
        w=fade(2-((x/15)**2+((z+22)/11)**2))*front
        xyz[:,1]+=w*(-12.2+.011*x*x+.007*(z+20)**2-y)
        m.vertices.foreach_set('co',(xyz*.001).astype('f').ravel())
    m.color_attributes['Pigment'].data.foreach_set('color',np.column_stack([pigment,np.ones(len(x))]).astype('f').ravel())
    m.update()
    export(o,pigment,sources/(name+'.bin'),915,.6)
    scene=bpy.context.scene
    scene.render.engine='CYCLES';scene.cycles.samples=24
    scene.world=bpy.data.worlds.new('Graphite');scene.world.color=(.042,.04,.04)
    for p,energy,col in [((-.22,-.15,.19),2.8,(1,.9,.82)),((.16,.18,.11),4,(1,.78,.56)),((.2,-.16,.1),.42,(.8,.87,1))]:
        bpy.ops.object.light_add(type='AREA',location=p)
        lamp=bpy.context.object
        lamp.rotation_euler=(-lamp.location).to_track_quat('-Z','Y').to_euler()
        lamp.data.energy=energy;lamp.data.color=col;lamp.data.size=.17
    bpy.ops.object.camera_add(location=(.07,-.24,.06))
    scene.camera=bpy.context.object
    scene.camera.rotation_euler=(-scene.camera.location).to_track_quat('-Z','Y').to_euler()
    scene.camera.data.clip_start=.001
    scene.render.resolution_x=scene.render.resolution_y=1024
    bpy.ops.wm.save_as_mainfile(filepath=str(sources/(name+'.blend')))

if __name__=='__main__':
    for name in sys.argv[1:] or names:
        prep(name)
