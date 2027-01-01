"""Rebuild the berries, plum and durian from local meshes."""
import bpy, bmesh, numpy as np, sys
from pathlib import Path
from felting import rebuild,export
from mathutils import Matrix
root=Path('sources').resolve()
models={'darkberry':'ripe-blackberry','rasp':'red-raspberry','plum':'purple-plum','durian':'spiky-durian'}
for key in sys.argv[1:] or models:
 name=models[key]
 bpy.ops.wm.read_factory_settings(use_empty=True)
 bpy.context.preferences.filepaths.save_version=0
 bpy.ops.import_scene.gltf(filepath=str(root/(name+'.glb' if key=='durian' else 'scans/'+key+'-raw.glb')))
 scene=bpy.context.scene
 o=max((x for x in scene.objects if x.type=='MESH'),key=lambda x:len(x.data.vertices))
 m=o.data;m.transform(o.matrix_world);o.parent=None;o.matrix_world=Matrix.Identity(4)
 for x in list(scene.objects):
  if x!=o:bpy.data.objects.remove(x,do_unlink=True)
 if key=='plum':
  # Slice off the tilted wooden stand and close the underside.
  b=bmesh.new();b.from_mesh(m)
  bmesh.ops.remove_doubles(b,verts=list(b.verts),dist=.000002)
  z=max(v.co.z for v in b.verts)-.0475
  r=bmesh.ops.bisect_plane(b,geom=list(b.verts)+list(b.edges)+list(b.faces),plane_co=(0,0,z),plane_no=(0,0,1),clear_inner=True)
  bmesh.ops.holes_fill(b,edges=[e for e in b.edges if e.is_boundary])
  b.to_mesh(m);b.free()
 for mat in m.materials:
  ns=mat.node_tree.nodes;bs=next(n for n in ns if n.type=='BSDF_PRINCIPLED')
  im=next(n for n in ns if n.type=='TEX_IMAGE' and n.image.colorspace_settings.name=='sRGB')
  mat.node_tree.links.new(im.outputs[0],bs.inputs[0])
 p=np.array([v.co[:] for v in m.vertices]);p-=(p.min(0)+p.max(0))/2;p*=.096/np.ptp(p,axis=0).max()
 if key=="plum":
  p[:,2]*=1.18
  p[:,:2]*=1-.21*np.clip((-p[:,2:3]-24)/18,0,1)**2
 m.vertices.foreach_set('co',p.astype('f').ravel());m.update()
 o.name=name;o['wool_scale']=.54
 c=rebuild(o,915,.00064);m=o.data
 p=np.array([v.co[:] for v in m.vertices])*1000
 x,y,z=p.T
 print(key,p.min(0),p.max(0),np.median(c,axis=0),flush=True)
 if key=='plum':
  # Blend the cropped cap onto a rounded lower hemisphere.
  w=np.clip((-z-12)/28,0,1)
  w=w*w*(3-2*w)
  p*=1+w[:,None]*(1/np.maximum(.5,np.linalg.norm(p/[46,47,48],axis=1))[:,None]-1)
  c=c*[.65,.67,1.25]+np.array([.021,.008,.055])
 if key=='darkberry':
  c=np.minimum(c,.18)*[.66,.47,.96]+[.018,.005,.028]
 if key=='durian':
  # Stagger the rows of husk spikes. Leave the stem bare.
  theta=np.arctan2(y,x); row=(z+10)/6
  relief=np.zeros(len(p))
  for j in range(-6,7):
   count=max(7,round(22-.34*j*j))
   u=(theta*count/(2*np.pi)+j*.48+.5)%1-.5
   relief=np.maximum(relief,np.maximum(0,1-1.78*np.hypot(u,row-j)))
  relief*=np.clip((np.hypot(x,y)-8)/6,0,1)
  # Taper the husk spikes near the stitches, preserving the original curvature.
  distance=np.sqrt((x/12)**2+((z+12)/10)**2)
  fade=np.clip((distance-.68)/.97,0,1)
  relief*=np.where(y<0,.07+.93*fade*fade*(3-2*fade),1)
  axis=p.copy();axis[:,2]=(z+10)*.63
  p+=axis/np.maximum(1,np.linalg.norm(axis,axis=1))[:,None]*relief[:,None]*5
  c=c*[.62,1.05,.44]*(.63+relief[:,None]*1.3)
 if key in ('darkberry','rasp'):
  h={'darkberry':-6,'rasp':-3}[key]
  d=-np.percentile(y[(abs(x)<12)&(abs(z-h)<8)],5)
  print('depth',d,flush=True)
  w=np.clip(2-(x/15)**2-((z-h)/10)**2,0,1)*(y<-8)
  y+=w*w*(3-2*w)*(-d+(x*x+(z-h)**2)/(2*d)-y)
  if key=="darkberry":c+=w[:,None]*np.array([.075,.036,.10])
 m.vertices.foreach_set('co',(p*.001).astype('f').ravel());m.update()
 c=np.clip(c,0,1)
 m.color_attributes['Pigment'].data.foreach_set('color',np.column_stack([c,np.ones(len(c))]).astype('f').ravel())
 export(o,c,root/(name+'.bin'),915,.62)
 bpy.ops.wm.save_as_mainfile(filepath=str(root/(name+'.blend')))
