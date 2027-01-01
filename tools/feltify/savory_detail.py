"""Rebuild the detailed wool vegetables from decoded CC BY source meshes.
See savory-credits.md for attribution and license information.
"""
import subprocess,sys,tempfile
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor

base=Path(__file__).resolve().parents[2]
sources=base/'sources'
profiles={
 'green-broccoli-head':((0,0,0),(1.10,1.04,.97)),
 'purple-eggplant':((-90,0,0),(1,1,1)),
 'red-bell-pepper':((90,-79,0),(1,1,1)),
 'white-garlic-bulb':((0,0,0),(1.13,1.12,1.10)),
 'corn-on-the-cob':((0,0,0),(1.02,.92,.72))
}

def build(slug):
    angles,tint=profiles[slug]
    with tempfile.TemporaryDirectory(dir=sources) as tmp:
        subprocess.run([sys.executable,str(__file__),'--one',slug,str(tmp)],check=True)
        stem=slug+'-detail'
        (Path(tmp)/(stem+'.felt')).replace(sources/(slug+'.bin'))
        (Path(tmp)/(stem+'.blend')).replace(sources/(slug+'.blend'))

if __name__=='__main__' and '--one' in sys.argv:
    import felting,runpy,numpy as np
    slug,tmp=sys.argv[2:]
    angles,tint=profiles[slug]
    original=felting.rebuild
    def finish(o,seed,voxel):
        pigment=original(o,seed,voxel)
        if slug=="corn-on-the-cob":
            from corn import dress
            return dress(o,pigment)
        if slug=='purple-eggplant':
            # Dye the pale eggplant with violet wool. Preserve the green calyx.
            t=np.clip((pigment[:,2]-.075)*6.8,0,1)[:,None]
            pigment*=1-t+t*np.array([.20,.068,.38])
        if slug=='red-bell-pepper':
            x,y,z=np.array([v.co[:] for v in o.data.vertices]).T*1000
            r,g,b=pigment.T
            stem=np.clip((z-20)/6,0,1)*np.clip((g-r*.79+.005)*55,0,1)
            value=np.clip(.65+2*r+g,.68,1.45)[:,None]
            pigment=value*((1-stem[:,None])*[.58,.018,.015]+stem[:,None]*[.056,.23,.015])
        return pigment
    felting.rebuild=finish
    src=sources/(slug+'-detail.glb')
    sys.argv=['feltify.py',str(src),'--density','.85','--orient',*map(str,angles),'--wool-tint',*map(str,tint),'--scan','--voxel-mm','.61','--output',tmp]
    runpy.run_path(str(Path(__file__).resolve().parent/'feltify.py'),run_name='__main__')
elif __name__=='__main__':
    selected=[slug for slug in profiles if slug in sys.argv] or profiles
    with ThreadPoolExecutor(2) as pool:list(pool.map(build,selected))
