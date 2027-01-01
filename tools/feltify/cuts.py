"""Re-cut the kiwi, star fruit and cherry after harvest.py."""
from pathlib import Path
import sys
import bpy
import numpy as np
from mathutils import Matrix
from slices import center, cut
from felting import rebuild, export

sources = Path(__file__).resolve().parents[2]/'sources'
names = ['star-fruit','red-cherry-pair','fuzzy-kiwi-fruit']

def fade(x):
    f=np.clip(x,0,1)
    return f*f*(3-2*f)

def star_radius(a):
    # Five rounded lobes with inward-curving sides.
    w=.5+.5*np.cos(5*a)
    return 23+27*w**2.4

def star_cut(m):
    cut(m,1,-.010,True)
    cut(m,1,.010)
    # The source has shallow ribs. Draw the rind out into a distinct star
    # before the wool remesh. The original UVs remain attached to the rim.
    for v in m.vertices:
        x,y,z=v.co
        a=np.arctan2(x,z)
        r=star_radius(a)*.001
        v.co=(r*np.sin(a),y,r*np.cos(a))
    m.update()
    center(m)

def kiwi_cut(m):
    m.transform(Matrix.Rotation(np.pi/2,4,'X'))
    cut(m,1,-.009,True)
    cut(m,1,.009)
    center(m)

def cherry(m):
    # Keep the left cherry, its stem and the leaf above it.
    cut(m,0,-.00015)
    for v in m.vertices:
        x,y,z=v.co
        t=fade((z+.006)/.045)
        v.co=(1.18*(x+.0205)-.005*t,1.22*y,z*.83)
    m.update()
    center(m)

def prep(name):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.import_scene.gltf(filepath=str(sources/(name+'.glb')))
    o=next(ob for ob in bpy.context.scene.objects if ob.type=='MESH')
    m=o.data
    m.transform(o.matrix_world)
    o.matrix_world=Matrix.Identity(4)
    center(m)
    if name=='star-fruit':
        star_cut(m)
    elif name=='fuzzy-kiwi-fruit':
        kiwi_cut(m)
    else:
        cherry(m)
    o.name=name
    o['wool_scale']=.7 if name=='fuzzy-kiwi-fruit' else .84
    pigment=rebuild(o,915,.0006)
    m=o.data
    xyz=np.array([v.co[:] for v in m.vertices])*1000
    x,y,z=xyz.T
    print(name,xyz.min(0),xyz.max(0),flush=True)
    def dye(weight,color):
        w=weight[:,None]
        pigment[:]=pigment*(1-w)+np.asarray(color)*w
    if name=='fuzzy-kiwi-fruit':
        # Use concentric bands of lime flesh, pale radial veins and dark,
        # elongated seeds. Keep the dark fuzzy outer skin from the original.
        r=np.hypot(x,z)
        a=np.arctan2(x,z)
        face=fade((abs(y)-8)/3)
        dye(fade((48-r)/4)*face,[.59,.76,.10])
        wave=np.sin(a*17+.15*np.cos(r*.46))**10
        ring=.5+.5*np.sin(r*.56+np.sin(a*7))
        pulp=np.array([.24,.56,.038])+np.column_stack((.18*wave+.07*ring,.1*wave+.035*ring,.05*wave))
        dye(fade((44-r)/6)*face,pulp)
        dye(fade((25-r+wave*8)/10)*face,[.71,.85,.32])
        dye(fade((16-r+np.cos(9*a)*.8)/2.4)*face,[.96,.95,.63])
        rng=np.random.default_rng(815)
        for i in range(34):
            angle=2*np.pi*(i+rng.uniform(-.13,.13))/34
            rad=rng.uniform(20.4,24.7)
            d=((x*np.cos(angle)-z*np.sin(angle))/1.18)**2+((x*np.sin(angle)+z*np.cos(angle)-rad)/2.65)**2
            dye(fade(1.8-d)*face,[.02,.013,.009])
    elif name=='star-fruit':
        a=np.arctan2(x,z+4.8)
        r=np.hypot(x,z+4.8)
        dist=star_radius(a)-r
        face=fade((abs(y)-6.2)/3.1)
        dye(np.ones(len(x))*.68,[.75,.57,.018])
        dye(fade((dist+2)/4),[.68,.63,.04])
        vein=(.5+.5*np.cos(5*a))**36
        pulp=np.array([.99,.72,.085])+np.column_stack((-.10*vein,.12*vein,.26*vein))
        dye(fade((dist-1)/4)*face,pulp)
        dye(fade((12-r)/8)*face,[.99,.92,.45])
        for angle in np.arange(5)*np.pi*2/5:
            d=((x*np.cos(angle)-(z+4.8)*np.sin(angle))/1.65)**2+((x*np.sin(angle)+(z+4.8)*np.cos(angle)-18.7)/3.1)**2
            dye(fade(1.6-d)*face,[.58,.31,.048])
    else:
        pigment*=np.array([1,.48,.38])
        # Blend the clipped stem and small cut seam with neighboring wool.
        dye(fade((z-35)/5)*fade((x-11)/4),[.18,.26,.028])
        dye(fade((x-25)/4)*fade((-z-4)/8),[.65,.024,.046])
    m.color_attributes['Pigment'].data.foreach_set('color',np.column_stack([pigment,np.ones(len(x))]).astype('f').ravel())
    m.update()
    export(o,pigment,sources/(name+'.bin'),915,.55)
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
