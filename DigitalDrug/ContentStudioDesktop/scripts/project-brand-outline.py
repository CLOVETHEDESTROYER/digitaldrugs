import bpy,numpy as np
from pathlib import Path
bpy.context.scene.frame_set(1)
triangles=[]
for o in bpy.context.scene.objects:
 if o.type!='MESH' or o.hide_render:continue
 mesh=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
 mesh.transform(o.matrix_world);mesh.calc_loop_triangles()
 vertices=np.array([v.co[:]for v in mesh.vertices],dtype=np.float32)
 indices=np.array([t.vertices[:]for t in mesh.loop_triangles],dtype=np.int32)
 xy=vertices[indices,:2]
 area=(xy[:,1,0]-xy[:,0,0])*(xy[:,2,1]-xy[:,0,1])-(xy[:,1,1]-xy[:,0,1])*(xy[:,2,0]-xy[:,0,0])
 triangles.append(xy[area>1e-8])
np.savez_compressed(Path.cwd()/'DigitalDrug/ContentStudioDesktop/output/brand-projection.npz',triangles=np.concatenate(triangles))
print('Projected triangles:',sum(len(t)for t in triangles))
