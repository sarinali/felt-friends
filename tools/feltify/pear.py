"""Add a shaped wool leaf to the existing Mint pear without resizing the fruit."""
import bpy, bmesh
import numpy as np
from math import pi, sin, cos, exp
from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess, sys
from wool import grow
from harvest import options

root=Path(__file__).resolve().parents[2]
sources=root/'sources'
name='green-pear'

def leaf(pear):
    # Each ring follows a curled midrib. Its section wraps the upper surface
    # and underside into a single rounded edge with a shallow sawtooth.
    positions,colors,faces=[],[],[]
    length,around=120,76
    for i in range(length+1):
        t=i/length
        blade=max(0,(t-.094)/.906)
        width=.08+.61*(1-t)+7.5*sin(pi*blade)**.78*(1.18-.4*blade)
        twist=.67-.7*t+.18*sin(2*pi*t)
        for j in range(around):
            a=2*pi*j/around
            s=sin(a)
            edge=abs(s)
            offset=s*width*(1+.035*s+.025*sin(35*pi*t+s)*edge**5)
            rib=exp(-(offset/(.25+.46*(1-t)))**2)
            veins=0
            for k in range(5):
                start=.17+.133*k+(.028 if s<0 else 0)
                dst=t-start-edge*(.127-.016*k)-.021*edge**3
                veins=max(veins,exp(-(dst/.012)**2)*(1-edge**2))
            height=(.58+.33*rib+.18*veins)*cos(a)*min(1,.08+22*(1-t))
            height+=width*(.11*edge**2-.17*edge)+.13*edge*sin(17*t+s)
            x=29.6*t+.19*offset*t
            z=37.3+4.1*sin(t*pi)-6.8*t*t+offset*cos(twist)-height*sin(twist)
            front=1.1+3.8*sin(t*pi)+2.1*t+offset*sin(twist)+height*cos(twist)
            positions.append((x*.001,-front*.001,z*.001))
            color=np.array([.035,.225,.024])*(.89+.23*t+.13*s+.055*sin(t*24+s*4))
            color+=np.array([.44,.37,.058])*(.64*rib+.30*veins+.23*edge**7)
            colors.append(color)
            if i:
                p=i*around+j
                q=i*around+(j+1)%around
                faces.append((p-around,p,q,q-around))
    faces.extend([list(reversed(range(around))),list(range(length*around,(length+1)*around))])
    mesh=bpy.data.meshes.new('Pear leaf • midrib and veins')
    mesh.from_pydata(positions,[],faces)
    bm=bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:p.use_smooth=True
    mesh.materials.append(pear.data.materials[0])
    attr=mesh.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
    attr.data.foreach_set('color',np.column_stack([colors,np.ones(len(colors))]).astype('f').ravel())
    mesh.update()
    obj=bpy.data.objects.new('Pear leaf',mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.parent=pear
    obj['wool_scale']=.34
    fibers=grow(obj,np.asarray(colors),137,1.2)
    mesh.calc_loop_triangles()
    triangles=np.array([t.vertices[:] for t in mesh.loop_triangles])
    xyz=np.asarray(positions)[:,[0,2,1]]*[1,1,-1]
    return xyz,np.asarray(colors),triangles,fibers

def append_leaf(src,target,extra):
    xyz,dye,triangles,wool=extra
    with src.open('rb') as f:
        magic,n,t,k=map(int,np.fromfile(f,'<u4',4))
        points,colors=np.fromfile(f,'<f4',6*n).reshape(2,-1,3)
        indices=np.fromfile(f,'<u4',3*t).reshape(-1,3)
        fibers=np.fromfile(f,'<i2',42*k).reshape(-1,42)
    assert np.all(xyz.min(0)>points.min(0)) and np.all(xyz.max(0)<points.max(0))
    assert len(wool)+k<=110000
    with target.open('wb') as out:
        np.array([magic,n+len(xyz),t+len(triangles),k+len(wool)],dtype='<u4').tofile(out)
        np.vstack((points,xyz)).astype('<f4').tofile(out)
        np.vstack((colors,dye)).astype('<f4').tofile(out)
        np.vstack((indices,triangles+n)).astype('<u4').tofile(out)
        np.vstack((fibers,wool)).astype('<i2').tofile(out)

if __name__=='__main__':
    with TemporaryDirectory() as tmp:
        subprocess.run([sys.executable,str(Path(__file__).resolve().parent/'feltify.py'),str(sources/(name+'.glb')),
                        '--output',tmp,'--density','.55',*options[name]],check=True)
        bpy.ops.wm.open_mainfile(filepath=str(Path(tmp)/(name+'.blend')))
        append_leaf(Path(tmp)/(name+'.felt'),Path(tmp)/(name+'.bin'),leaf(bpy.data.objects[name]))
        bpy.context.preferences.filepaths.save_version=0
        bpy.ops.wm.save_as_mainfile(filepath=str(sources/(name+'.blend')))
        (Path(tmp)/(name+'.bin')).replace(sources/(name+'.bin'))
