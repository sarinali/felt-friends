"""Food Avocado 01 by Oliver Harries, CC0, https://polyhaven.com/a/food_avocado_01.
Run with .venv/bin/python avocado_scan.py. Existing embedded source works offline.
"""
import base64, hashlib, json, subprocess, sys
from pathlib import Path

root = Path(__file__).resolve().parents[2]
out = root/'sources'
src = out/'avocado-scan.gltf'

def fetch(url):
    return subprocess.check_output(['curl', '-fsSL', '--retry','2', '-A','FeltStudio/1.0 (local conversion)',url])

def checked(file):
    data = fetch(file['url'])
    if hashlib.md5(data).hexdigest() != file['md5']:
        raise ValueError('File checksum mismatch')
    return data

def download():
    manifest = json.loads(fetch('https://api.polyhaven.com/files/food_avocado_01'))['gltf']['1k']['gltf']
    model = json.loads(checked(manifest))
    for field, mime in [('buffers','application/octet-stream'),('images','image/jpeg')]:
        for entry in model[field]:
            payload = checked(manifest['include'][entry['uri']])
            entry['uri'] = 'data:'+mime+';base64,'+base64.b64encode(payload).decode()
    src.write_text(json.dumps(model))

if not src.exists():
    download()

import bpy, bmesh, numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
import runpy, felting
original=felting.rebuild

def half(o, seed, voxel):
    pigment=original(o,seed,voxel)
    g=o.data
    tree=BVHTree.FromPolygons([v.co.copy() for v in g.vertices],[t.vertices[:] for t in g.polygons])
    skin=np.array([pigment[list(t.vertices)].mean(0) for t in g.polygons])*[4.3,11.5,2.7]
    # Keep the rear half of the scan. Fill the section and unite a slightly elongated pit.
    bm=bmesh.new()
    bm.from_mesh(g)
    bmesh.ops.bisect_plane(bm,geom=list(bm.verts)+list(bm.edges)+list(bm.faces),
            plane_co=(0,0,0),plane_no=(0,1,0),clear_inner=True,dist=.000001)
    bmesh.ops.holes_fill(bm,edges=[e for e in bm.edges if e.is_boundary])
    bmesh.ops.create_uvsphere(bm,u_segments=54,v_segments=32,radius=.014,
            matrix=Matrix.Translation((0,.001,-.016)) @ Matrix.Diagonal(Vector((1,.98,1.1,1))))
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(g);bm.free()
    g.remesh_voxel_size=.00084
    bpy.ops.object.voxel_remesh()
    smooth=o.modifiers.new('Soften cut edge','SMOOTH');smooth.factor=.58;smooth.iterations=5
    bpy.ops.object.modifier_apply(modifier=smooth.name)
    g=o.data
    rgb=[]
    for v in g.vertices:
        x,y,z=v.co
        _,_,j,d=tree.find_nearest(v.co)
        # Color the cut by distance from the actual skin. The flesh lightens toward the core.
        t=np.clip((d-.001)/.015,0,1)**.62
        flesh=(1-t)*np.array([.10,.34,.03])+t*np.array([.92,.91,.31])
        rind=np.clip((d-.00072)/.00065,0,1)
        c=skin[j]*(1-rind)+rind*flesh
        r=np.hypot(x,(z+.016)/1.1)
        if y<-.0003 and r<.0146:
            grain=np.sin(2900*x+580*z+np.sin(500*z))
            c=np.array([.32,.085,.028])*(.76+.38*(-y/.013)+.065*grain)
        elif y<.0009 and r<.0155:
            c*=.51
        rgb.append(c)
        v.co.y-=.009
    rgb=np.clip(rgb,0,1)
    attr=g.color_attributes.get('Pigment')
    if attr is None:attr=g.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
    attr.data.foreach_set('color',np.column_stack([rgb,np.ones(len(rgb))]).astype('f').ravel())
    g.update()
    return rgb

felting.rebuild=half
sys.argv=['feltify.py',str(src),'--density','.65','--force','--output',str(out)]
runpy.run_path(str(Path(__file__).resolve().parent/'feltify.py'),run_name='__main__')
(out/'avocado-scan.felt').replace(out/'avocado-scan.bin')
