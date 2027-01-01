import bpy, numpy as np

def norm(a):
 return a/np.maximum(1e-12,np.linalg.norm(a,axis=-1,keepdims=True))
def grow(obj,pigment,index,density):
 rng=np.random.default_rng(915+index)
 mesh=obj.data
 mesh.calc_loop_triangles()
 vertices=np.array([v.co[:] for v in mesh.vertices])
 normals=np.array([v.normal[:] for v in mesh.vertices])
 tris=np.array([f.vertices[:] for f in mesh.loop_triangles])
 loops=np.array([f.loops[:] for f in mesh.loop_triangles])
 areas=np.array([f.area for f in mesh.loop_triangles])

 count=int(np.clip(areas.sum()*7900000*density,8000,218000))
 steps=12
 # Optional per-face weights redistribute a fixed strand budget.
 weights_attr=mesh.attributes.get('wool_density')
 if weights_attr is not None:
  distribution=np.empty(len(mesh.polygons),dtype='f')
  weights_attr.data.foreach_get('value',distribution)
  areas*=distribution[[f.polygon_index for f in mesh.loop_triangles]]
 idx=rng.choice(len(areas),count,p=areas/areas.sum())
 u,v=rng.random((2,count))
 u=np.sqrt(u)
 weights=np.stack((1-u,u*(1-v),u*v),axis=1)[:,:,None]
 def interp(a):return (a*weights).sum(axis=1)
 p=interp(vertices[tris[idx]])
 n=norm(interp(normals[tris[idx]]))
 linear=interp(pigment[tris[idx]])
 def rnd():return rng.random((count,1))
 # Keep fruit pigment at the root and mix in occasional undyed wool.
 fleck=rnd()
 dye=linear*np.exp(rng.normal(.28,.31,(count,1)))+np.where(fleck<.05,.19,np.where(fleck<.24,.055,.012))*np.array([1,.78,.56])
 dye=np.clip(dye,0,1)
 a=norm(np.cross(n,rng.normal(size=n.shape)))
 b=np.cross(n,a)
 t=np.linspace(0,1,steps)[None,:]
 long=rnd()<.035
 compact=rnd()<.61
 length=(.003+.0036*rnd())*np.where(long,1.75,1)
 lift=np.where(compact,.00024+.00052*rnd(),.0009+.00135*rnd())*np.where(long,2.1,1)
 length*=obj.get('wool_scale',1.)
 lift*=obj.get('wool_scale',1.)
 angle=rnd()*6.283
 wave=angle+(3+7*rnd())*t
 phase=rnd()*6.283
 ax=length*(t+.107*(np.sin(wave)-np.sin(angle)))
 by=length*(.145*(np.cos(wave)-np.cos(angle))+.06*np.sin(18*t))
 up=lift*(np.sin(np.pi*t)*(.75+.29*np.cos(wave+phase))+t*(.78*long+.14))-.000045
 points=p[:,None,:]+ax[:,:,None]*a[:,None,:]+by[:,:,None]*b[:,None,:]+up[:,:,None]*n[:,None,:]
 radii=(.000029+.000016*rnd())*(1-.78*t**3)
 hair=bpy.data.hair_curves.new(obj.name+' • crimped wool')
 hair.add_curves([steps]*count)
 def put(attr,prop,data):attr.data.foreach_set(prop,np.ascontiguousarray(data,dtype='f').ravel())
 put(hair.attributes['position'],'vector',points)
 put(hair.attributes.new('radius','FLOAT','POINT'),'value',radii)
 put(hair.attributes.new('wool_color','FLOAT_COLOR','CURVE'),'color',np.column_stack((dye,np.ones(count))))
 strand=bpy.data.objects.new(hair.name,hair)
 bpy.context.collection.objects.link(strand);strand.parent=obj
 mat=bpy.data.materials.new(hair.name);mat.use_nodes=True
 bs=mat.node_tree.nodes.get('Principled BSDF')
 attr=mat.node_tree.nodes.new('ShaderNodeAttribute');attr.attribute_name='wool_color';attr.location=(-460,230)
 mat.node_tree.links.new(attr.outputs['Color'],bs.inputs['Base Color'])
 bs.inputs['Roughness'].default_value=.85;bs.inputs['Sheen Weight'].default_value=.19
 bs.inputs['Specular IOR Level'].default_value=.21
 hair.materials.append(mat)
 # Web: positions are signed micrometre-scale coordinates in glTF axes.
 take=min(count,105000)
 out=np.empty((take,steps*3+6),dtype='<i2')
 xyz=points[:take,:,[0,2,1]].copy();xyz[:,:,2]*=-1
 out[:,:-6]=np.round(xyz.reshape(take,-1)*500000)
 out[:,-6:-3]=np.round(n[:take,[0,2,1]]*np.array([32000,32000,-32000]))
 out[:,-3:]=np.round(dye[:take]*32000)
 return out

