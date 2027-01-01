"""Felt produce from Mint and licensed scans. See savory-credits.md. Run with .venv/bin/python savory.py."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import subprocess,sys,tempfile,struct

base=Path(__file__).resolve().parents[2]
sources=base/'sources'
models={
 'red-radish':(0,0,0),
 'green-broccoli-head':(0,0,0),
 'purple-eggplant':(0,0,0),
 'fresh-orange-carrot':(0,0,0),
 'ripe-red-tomato':(0,0,0),
 'red-bell-pepper':(0,0,0),
 'white-garlic-bulb':(0,0,0),
 'corn-on-the-cob':(0,0,0),
}

def build(slug):
    import savory_detail
    if slug in savory_detail.profiles:return savory_detail.build(slug)
    src=sources/(slug+'.glb')
    if not src.exists():
        data=subprocess.check_output(['curl','-fsSL','--retry','2','https://mint.gg/free-3d-models/download/'+src.name])
        if struct.unpack('<4sII',data[:12])!=(b'glTF',2,len(data)):
            raise ValueError('Not a GLB model: '+slug)
        src.write_bytes(data)
    if '--download' in sys.argv:return
    with tempfile.TemporaryDirectory(dir=sources) as tmp:
        subprocess.run([sys.executable,str(Path(__file__).resolve().parent/'feltify.py'),str(src),'--density','.55','--orient',*map(str,models[slug]),'--output',tmp],check=True)
        (Path(tmp)/(slug+'.felt')).replace(sources/(slug+'.bin'))
        (Path(tmp)/(slug+'.blend')).replace(sources/(slug+'.blend'))

if __name__=='__main__':
    selected=[slug for slug in models if slug in sys.argv] or models
    with ThreadPoolExecutor(2) as pool:list(pool.map(build,selected))
