"""Convert Mint GLBs for harvest.js and market.js. Run in the felt directory."""
from pathlib import Path
import subprocess, sys, tempfile

root = Path(__file__).resolve().parents[2]
sources = root / 'sources'
slugs = ('green-pear','purple-plum','purple-mangosteen','orange-persimmon','star-fruit',
         'red-cherry-pair','fuzzy-kiwi-fruit','ripe-blackberry','spiky-durian','red-raspberry',
         'large-orange-pumpkin','globe-artichoke','butternut-squash','white-turnip','passion-fruit')
options={
 'globe-artichoke':['--wool-tint','.77','1.57','.55','--voxel-mm','.72'],
 'butternut-squash':['--wool-tint','1','.78','.48'],
 'passion-fruit':['--orient','32','0','0','--wool-tint','1','.81','.84'],
 'green-pear': ['--wool-tint','0.88','1','0.72'],
 'purple-plum':['--orient','0','0','-90','--wool-tint','1.05','.73','1'],
 'purple-mangosteen':['--wool-tint','1.45','1.2','1.65'],
 'star-fruit':['--orient','-60','0','0'],
 'red-cherry-pair':['--voxel-mm','.76'],
 'spiky-durian':['--voxel-mm','.7','--wool-tint','.84','1.26','.74'],
 'ripe-blackberry':['--voxel-mm','.79','--wool-tint','.78','.76','.94'],
 'red-raspberry':['--voxel-mm','.76']
}

# Radius of curvature, front depth and face height in millimeters.
patches={'passion-fruit':(70,27,0),'globe-artichoke':(43,41,6),'ripe-blackberry': (31,30,-6),'spiky-durian': (26,25,-12),'red-raspberry': (32,32,-3)}

def smooth(n,folder):
    """Compress only the wool behind the moving features."""
    import numpy as np, bpy
    from felting import export
    bpy.ops.wm.open_mainfile(filepath=str(folder/(n+'.blend')))
    scene=bpy.context.scene
    for ob in list(scene.objects):
        if ob.type=='CURVES':bpy.data.objects.remove(ob,do_unlink=True)
    ob=next(ob for ob in scene.objects if ob.type=='MESH')
    m=ob.data
    if n=='white-turnip':
        # Leave a short root between the feet.
        for v in m.vertices:
            if v.co.z<-.021:
                v.co.z=-.021+(v.co.z+.021)*.24
    else:
        press_face(m,*patches[n])
    m.update()
    pigment=np.array([a.color[:3] for a in m.color_attributes['Pigment'].data])
    if n=='passion-fruit':
        # Blender's negative Y faces the camera. Fade the plum dye before the cut rim.
        back=np.clip((np.array([v.co.y for v in m.vertices])+.021)/.013,0,1)[:,None]
        pigment*=1-back*np.array([.63,.925,.55])
        m.color_attributes['Pigment'].data.foreach_set('color',
            np.column_stack((pigment,np.ones(len(pigment)))).astype('f').ravel())
    export(ob,pigment,folder/(n+'.felt'),915,.55)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(folder/(n+'.blend')))

def press_face(m,r,d,h):
    import numpy as np
    for v in m.vertices:
        x,y,z=v.co*1000
        if y>(0 if d==27 else -8):continue
        w=np.clip(2-(x/(19 if d==27 else 15.5))**2-((z-h)/12)**2,0,1)
        w=w*w*(3-2*w)
        v.co.y+=float(w*(-d+(x*x+(z-h)**2)/(2*r)-y)*.001)

def convert(n):
    with tempfile.TemporaryDirectory() as folder:
        cmd=[sys.executable,str(Path(__file__).resolve().parent/'feltify.py'),str(sources/(n+'.glb')),'--density','.55','--output',folder,*options.get(n,[])]
        subprocess.run(cmd,check=True)
        folder=Path(folder)
        if n in patches or n=="white-turnip":smooth(n,folder)
        (folder/(n+'.felt')).replace(sources/(n+'.bin'))
        (folder/(n+'.blend')).replace(sources/(n+'.blend'))

if __name__=='__main__':
    for n in sys.argv[1:] or slugs:
        convert(n)
