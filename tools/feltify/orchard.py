"""Build whole fruit with the stem above the face."""
from pathlib import Path
import subprocess,sys,shutil
base=Path(__file__).resolve().parents[2]
models={'ripe-mango':(0,0,-65),'navel-orange':(0,0,0),'red-strawberry':(0,0,0),'whole-avocado':(0,0,0),'ripe-peach':(0,0,22),'purple-grape-bunch':(-90,0,0),'ripe-pineapple':(0,0,0),'brown-coconut':(-55,0,0)}
for name,angles in models.items():
 if len(sys.argv)>1 and name not in sys.argv[1:]:continue
 src=base/'sources'
 tint={'whole-avocado':['--wool-tint','4.2','6','1.3'],'purple-grape-bunch':['--wool-tint','.78','.39','.93']}.get(name,[])
 subprocess.run([sys.executable,Path(__file__).resolve().parent/'feltify.py',src/(name+'.glb'),'--orient',*map(str,angles),'--density','.64',*tint,'--force','--output',src],check=True)
 shutil.move(src/(name+'.felt'),src/(name+'.bin'))
