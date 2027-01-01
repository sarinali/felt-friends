import bpy, os,math
from mathutils import Vector
from pathlib import Path
root=Path(__file__).resolve().parents[2]
bpy.ops.wm.open_mainfile(filepath=str(root/'Softbox.blend'))
s=bpy.context.scene;s.frame_set(1);cam=s.camera
def aim(o,p):
 o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
for o in s.objects:
 if o.type=='LIGHT':o.hide_render=True;o.hide_viewport=True
s.world.node_tree.nodes['Background'].inputs[1].default_value=.085
def velvet(name,color):
 mat=bpy.data.materials.new(name);mat.use_nodes=True
 b=mat.node_tree.nodes.get('Principled BSDF')
 b.inputs['Base Color'].default_value=(*color,1)
 b.inputs['Roughness'].default_value=.81
 b.inputs['Specular IOR Level'].default_value=.13
 n=mat.node_tree.nodes.new('ShaderNodeTexNoise');n.location=(-530,20);n.inputs['Scale'].default_value=470
 bump=mat.node_tree.nodes.new('ShaderNodeBump');bump.location=(-260,0);bump.inputs['Strength'].default_value=.26;bump.inputs['Distance'].default_value=.00065
 mat.node_tree.links.new(n.outputs['Fac'],bump.inputs['Height']);mat.node_tree.links.new(bump.outputs[0],b.inputs['Normal'])
 return mat
s.objects['White table'].data.materials[0]=velvet('Slate linen',(.042,.051,.053))
s.objects['Backdrop'].data.materials[0]=velvet('Pine velvet',(.012,.029,.027))
def area(name,p,watts,size,c,target=(0,0,.04)):
 bpy.ops.object.light_add(type='AREA',location=p)
 o=bpy.context.object;o.name=name;o.data.energy=watts;o.data.size=size;o.data.color=c;o.data.shape='DISK';aim(o,target)
area('Window',(-.27,-.19,.235),3.7,.185,(1,.84,.68))
area('Cool bounce',(.16,-.22,.14),.42,.29,(.65,.78,1))
area('Amber rim',(.15,.205,.16),4.4,.095,(1,.62,.31))
area('Backdrop wash',(-.25,.16,.2),1.85,.22,(.51,.86,1),(-.12,.41,.08))
# Small defocused practical lights beyond the tabletop.
m=bpy.data.materials.new('Tungsten');m.use_nodes=True
b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Emission Color'].default_value=(1,.47,.14,1);b.inputs['Emission Strength'].default_value=2.6
for x,z,r in [(-.25,.087,.005),(-.21,.09,.002),(-.18,.065,.003),(.124,.083,.003),(.165,.096,.006),(.19,.061,.002),(.216,.093,.004),(.085,.047,.002)]:
 bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=8,radius=r,location=(x,.37,z))
 o=bpy.context.object;o.name='Practical';o.data.materials.append(m);o.visible_shadow=False
cam.location=(.018,-.42,.122);aim(cam,(0,0,.045))
cam.data.dof.use_dof=True;cam.data.dof.focus_distance=.399;cam.data.dof.aperture_fstop=7.1;cam.data.dof.aperture_blades=9
s.render.resolution_x=1920;s.render.resolution_y=1280
s.cycles.samples=32;s.cycles.use_denoising=True
s.render.filepath='//studio.png'
s.view_settings.look='AgX - Medium High Contrast'
bpy.ops.wm.save_as_mainfile(filepath=str(root/'Felt Studio.blend'))
bpy.ops.render.render(write_still=True)
cam.data.animation_data_clear();cam.data.lens=86
cam.location=(.023,-.207,.112);aim(cam,(-.033,-.026,.058))
cam.data.dof.focus_distance=.184;cam.data.dof.aperture_fstop=9
s.render.resolution_x=1550;s.render.resolution_y=1050
s.render.filepath='//wool-detail.png'
bpy.ops.render.render(write_still=True)
