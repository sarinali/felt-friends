from pathlib import Path
import subprocess,sys,shutil
src=Path(__file__).resolve().parents[2]/'sources'
models={

 'berry3':((0,0,0),(1.15,1,1)),
 'pineapple1':((0,0,0),(1.55,1.18,.76)),
 'orange2':((-31,26,0),(1,.88,.84)),
 'grapes1':((-90,0,0),(.88,.57,1.2)),
 'coconut0':((0,0,100),(.84,.63,.49))
}
for name,(angles,tint) in models.items():
 if len(sys.argv)>1 and name not in sys.argv[1:]:continue
 stem=name+'-raw'
 subprocess.run([sys.executable,Path(__file__).resolve().parent/'feltify.py',src/'scans'/(stem+'.glb'),'--scan','--orient',*map(str,angles),'--wool-tint',*map(str,tint),'--voxel-mm','.62','--density','.92','--force','--output',src],check=True)
 for ext,dest in [('felt','bin'),('blend','blend')]:
  shutil.move(src/(stem+'.'+ext),src/(name+'.'+dest))
