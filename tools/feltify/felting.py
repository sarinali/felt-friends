"""Convert a static mesh to a rounded wool form. Coordinates are metres."""
import bpy,numpy as np
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree
from mathutils.interpolate import poly_3d_calc
from wool import grow

def colors_for(mat):
 if not mat:return (.48,.32,.17),None
 bs=next((n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None) if mat.use_nodes else None
 if not bs:return tuple(mat.diffuse_color[:3]),None
 socket=bs.inputs['Base Color']
 node=socket.links[0].from_node if socket.links else None
 if not node or node.type!='TEX_IMAGE' or not node.image or not node.image.size[0]:
  return tuple(socket.default_value[:3]),None
 img=node.image
 w,h=img.size
 buf=np.empty(w*h*img.channels,dtype='f');img.pixels.foreach_get(buf)
 pix=buf.reshape(h,w,-1)[:,:,:3]
 if img.colorspace_settings.name=='sRGB':pix=np.power(np.maximum(pix,0),2.2)
 return None,pix

def rebuild(o,seed=1,voxel=.0011):
 bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
 src=o.data;src.calc_loop_triangles()
 vertices=[v.co.copy() for v in src.vertices]
 faces=[list(t.vertices) for t in src.loop_triangles]
 if not faces:raise ValueError('No mesh faces found')
 tree=BVHTree.FromPolygons(vertices,faces,all_triangles=True)
 uv=src.uv_layers.active
 vertex_dye=src.color_attributes.get('Color') if o.get('wool_scale') else None
 mats=[colors_for(m) for m in src.materials] or [colors_for(None)]
 # Rebuild at the scale of compressed wool. Transfer pigment only.
 if o.get('wrap_leaves'):
  # Trace the outer leaves from a sphere. Keep the original UV mesh for dye.
  import bmesh
  shell=bmesh.new()
  bmesh.ops.create_icosphere(shell,subdivisions=7,radius=1)
  for vertex in shell.verts:
   direction=vertex.co.normalized()
   hit,_,_,_=tree.ray_cast(.12*direction,-direction,.115)
   vertex.co=hit if hit is not None else .029*direction
  bmesh.ops.smooth_vert(shell,verts=list(shell.verts),factor=.65,use_axis_x=True,use_axis_y=True,use_axis_z=True)
  o.data=bpy.data.meshes.new('Leaf envelope')
  shell.to_mesh(o.data)
  shell.free()
 else:
  o.data=src.copy()
 o.data.remesh_voxel_size=voxel
 bpy.ops.object.voxel_remesh()
 if not o.data.polygons:raise ValueError('Voxel remesh needs a solid mesh. Try a smaller voxel size.')
 smooth=o.modifiers.new('Needle rounding','SMOOTH');smooth.factor=.64;smooth.iterations=4 if o.get('wool_scale') else 9
 bpy.ops.object.modifier_apply(modifier=smooth.name)
 g=o.data
 ns=[v.normal.copy() for v in g.vertices]
 pigments=[]
 for v,n in zip(g.vertices,ns):
  p=v.co.copy()
  hit,_,j,_=tree.find_nearest(p)
  t=src.loop_triangles[j]
  base,tex=mats[min(t.material_index,len(mats)-1)]
  if vertex_dye and vertex_dye.domain=='CORNER':
   weights=poly_3d_calc([vertices[k] for k in faces[j]],hit)
   base=np.dot(weights,[vertex_dye.data[k].color[:3] for k in t.loops])
  elif tex is not None and uv:
   weights=poly_3d_calc([vertices[k] for k in faces[j]],hit)
   x,y=sum((uv.data[k].uv*w for k,w in zip(t.loops,weights)),Vector((0,0)))
   base=tex[int((y%1)*tex.shape[0]),int((x%1)*tex.shape[1])]
  pigments.append(base if base is not None else (.54,.34,.24))
  # Gentle hand-shaped lumps, continuous across the old UV seams.
  q=p*117+Vector((seed*.3,0,0))
  v.co+=n*(.0011*noise.noise(q)+.00036*noise.noise(q*2.8)+.00014*noise.noise(q*6))
 g.update()
 c=np.asarray(pigments,dtype='f')
 edges=np.asarray([e.vertices[:] for e in g.edges])
 a,b=np.vstack([edges,edges[:,::-1]]).T
 degree=np.maximum(1,np.bincount(a,minlength=len(c)))[:,None]
 for _ in range(2 if o.get('wool_scale') else 6):
  neighbor=np.zeros_like(c);np.add.at(neighbor,a,c[b])
  c=.4*c+.6*neighbor/degree
 # Keep broad markings but eliminate photographic pores, dots and specular highlights.
 c=np.clip(1.18*c**.93+.004,0,1)
 g.materials.clear()
 mat=bpy.data.materials.new(o.name+' • carded wool');mat.use_nodes=True
 mat.diffuse_color=(*c.mean(axis=0),1)
 g.materials.append(mat)
 for f in g.polygons:f.use_smooth=True;f.material_index=0
 attr=g.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
 attr.data.foreach_set('color',np.column_stack([c,np.ones(len(c))]).astype('f').ravel())
 nodes=mat.node_tree.nodes;link=mat.node_tree.links.new
 bs=nodes.get('Principled BSDF')
 bs.inputs['Roughness'].default_value=.97;bs.inputs['Sheen Weight'].default_value=.22
 bs.inputs['Specular IOR Level'].default_value=.09
 dye=nodes.new('ShaderNodeVertexColor');dye.layer_name='Pigment';dye.location=(-420,220)
 link(dye.outputs[0],bs.inputs['Base Color']);link(dye.outputs[0],bs.inputs['Sheen Tint'])
 return c

def export(o,pigment,path,seed=1,density=1):
 g=o.data;g.calc_loop_triangles()
 pos=np.array([v.co[:] for v in g.vertices])[:,[0,2,1]]*[1,1,-1]
 faces=np.array([t.vertices[:] for t in g.loop_triangles],dtype='<u4')
 fibers=grow(o,pigment,seed,density)
 with open(path,'wb') as f:
  np.array([0x544c4546,len(pos),len(faces),len(fibers)],dtype='<u4').tofile(f)
  pos.astype('<f4').tofile(f);pigment.astype('<f4').tofile(f);faces.tofile(f);fibers.tofile(f)
