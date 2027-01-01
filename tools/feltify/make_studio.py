from felting import rebuild, export
import bpy, math, os, json
from mathutils import Vector, Matrix
from pathlib import Path
base=Path(__file__).resolve().parents[2]
os.chdir(base)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='CYCLES'
sc.cycles.samples=16
sc.cycles.use_denoising=True
sc.render.resolution_x=1440
sc.render.resolution_y=960
sc.render.resolution_percentage=100
sc.render.fps=60
sc.frame_start=1
sc.frame_end=210
sc.world=bpy.data.worlds.new('Warm white studio')
sc.world.use_nodes=True
sc.world.node_tree.nodes['Background'].inputs[0].default_value=(.84,.89,1,1)
sc.world.node_tree.nodes['Background'].inputs[1].default_value=.58
sc.view_settings.look='AgX - Medium High Contrast'
def select(o):
 bpy.ops.object.select_all(action='DESELECT')
 o.select_set(True)
 bpy.context.view_layer.objects.active=o
def rigid(o,passive=False):
 select(o)
 bpy.ops.rigidbody.object_add()
 r=o.rigid_body
 r.type='PASSIVE' if passive else 'ACTIVE'
 r.collision_shape='BOX' if passive else 'CONVEX_HULL'
 r.mesh_source='BASE'
 r.friction=.84
 r.restitution=.17
 r.use_margin=True
 r.collision_margin=.00035
 r.linear_damping=.35
 r.angular_damping=.56
 return r
white=bpy.data.materials.new('Matte porcelain')
white.diffuse_color=(.93,.92,.9,1)
def slab(name,size,loc):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc)
 o=bpy.context.object;o.name=name;o.dimensions=size
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 o.data.materials.append(white)
 bevel=o.modifiers.new('Rounded edge','BEVEL');bevel.width=.008;bevel.segments=6
 return o
rigid(slab('White table',(.87,.68,.035),(0,0,-.0175)),True)
slab('Backdrop',(4,.04,3),(0,.44,.85))
slab('White floor',(4,4,.05),(0,0,-.45))
def aim(o,pos):
 o.rotation_euler=(Vector(pos)-o.location).to_track_quat('-Z','Y').to_euler()
for name,loc,power,size,tint in [('Key • silk',(-.27,-.24,.4),4.6,.32,(1,.91,.81)),('Fill • window',(.31,-.14,.25),2.3,.32,(.84,.9,1)),('Rim • softbox',(.1,.23,.31),5,.22,(1,.96,.93))]:
 bpy.ops.object.light_add(type='AREA',location=loc)
 o=bpy.context.object;o.name=name;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.data.color=tint;aim(o,(0,0,.04))
bpy.ops.object.camera_add(location=(.038,-.425,.176))
cam=bpy.context.object;sc.camera=cam;cam.data.lens=61;cam.data.clip_start=.005;aim(cam,(0,0,.045))
items=[]
for i,(model,name,tint) in enumerate([('food_apple_01','Apple',(.56,.016,.035,1)),('yellow_onion','Onion',(.87,.47,.185,1))]):
 bpy.ops.import_scene.gltf(filepath=str(base/'sources'/(model+'_1k.gltf')))
 o=bpy.context.object;o.name=name
 select(o)
 bpy.ops.object.origin_set(type='ORIGIN_GEOMETRY',center='BOUNDS')
 offset=o.location.copy()
 items.append((o,offset))
 original=o.data.materials[0]
 original.use_fake_user=True
 original.name=name+' • original'
 pigment=rebuild(o,i)
 export(o,pigment,base/'sources'/('wool'+str(i)+'.bin'),i)
 r=rigid(o);r.mass=.084 if i==0 else .052
 for frame,z in [(1,o.dimensions.z*.5+.0005),(12,o.dimensions.z*.5+.0005),(48,.134+i*.026),(55,.134+i*.026)]:
  o.location=(-.047 if i==0 else .057,0,z)
  o.rotation_euler=(0,0,0) if frame<20 else (.12,.18 if i==0 else -.22,.04)
  for k in ['location','rotation_euler']:o.keyframe_insert(data_path=k,frame=frame)
 r.kinematic=True;r.keyframe_insert(data_path='kinematic',frame=55)
 r.kinematic=False;r.keyframe_insert(data_path='kinematic',frame=56)
world=sc.rigidbody_world
world.substeps_per_frame=12;world.solver_iterations=30
cache=world.point_cache;cache.frame_start=1;cache.frame_end=sc.frame_end
sc.frame_set(1)
with bpy.context.temp_override(point_cache=cache):bpy.ops.ptcache.bake(bake=True)
frames=[]
for frame in range(1,sc.frame_end+1):
 sc.frame_set(frame)
 frames.append([list(sum((list(row) for row in o.matrix_world@Matrix.Translation(-offset)),[])) for o,offset in items])
print('Baked:',cache.is_baked,'end:',[o.location[:] for o,_ in items],flush=True)
Path('motion.json').write_text(json.dumps(frames))
for f,l in [(1,61),(12,61),(48,36),(75,36),(143,57)]:
 cam.data.lens=l;cam.data.keyframe_insert(data_path='lens',frame=f)
sc.frame_set(1)
for space in bpy.context.screen.areas:
 if space.type=='VIEW_3D':
  space.spaces.active.region_3d.view_perspective='CAMERA'
  space.spaces.active.clip_start=.001
  space.spaces.active.shading.color_type='MATERIAL'
sc.render.filepath='//studio.png'
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(base/'Felt Studio.blend'))
bpy.ops.render.render(write_still=True)
