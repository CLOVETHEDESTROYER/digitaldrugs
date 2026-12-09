import bpy,json,hashlib
from pathlib import Path
root=Path(__file__).resolve().parents[1]
profile_path=root/'resources/Brand/profile.json'
profile=json.loads(profile_path.read_text())
source=root.parents[1]/'zenwave-signal-ritual/blender/zenwave-logo-hero-flow.blend'
bpy.ops.wm.read_factory_settings(use_empty=True)
curve=bpy.data.curves.new('ZenWave smooth front outline','CURVE')
curve.dimensions='2D';curve.fill_mode='BOTH';curve.resolution_u=12
curve.extrude=.8;curve.bevel_depth=.006;curve.bevel_resolution=3;curve.use_fill_caps=True
for loop in profile['loops']:
 spline=curve.splines.new('POLY');spline.points.add(len(loop['points'])-1)
 for point,xy in zip(spline.points,loop['points']):point.co=(xy[0],xy[1],0,1)
 spline.use_cyclic_u=True
obj=bpy.data.objects.new('ZenWave clean dimensional solid',curve);bpy.context.collection.objects.link(obj)
bpy.context.view_layer.objects.active=obj;obj.select_set(True)
bpy.ops.object.convert(target='MESH')
obj=bpy.context.object;obj.data.validate(clean_customdata=True);obj.data.update()
for polygon in obj.data.polygons:polygon.use_smooth=True
material=bpy.data.materials.new('ZenWave neon base');material.diffuse_color=(.08,.8,1,1);obj.data.materials.append(material)
bpy.ops.export_scene.gltf(filepath=str(root/'resources/Brand/zenwave-signal.glb'),export_format='GLB',use_selection=True,export_animations=False,export_yup=False,export_materials='EXPORT')
info={'source':'zenwave-signal-ritual/blender/zenwave-logo-hero-flow.blend','sourceSha256':hashlib.sha256(source.read_bytes()).hexdigest(),'websiteMark':'zenwave-signal-ritual/dist/assets/zenwave-blender-logo.png','meshCount':1,'vertices':len(obj.data.vertices),'profileLoops':len(profile['loops']),'depth':1.612,'rimRadius':.006,'note':'Clean planar outline projected from original website mesh, smoothed and extruded to constant depth with rounded rims. Flat parallel front/rear caps and straight sidewalls replace remeshed surface noise.'}
(root/'resources/Brand/provenance.json').write_text(json.dumps(info,indent=2))
bpy.ops.wm.save_as_mainfile(filepath=str(root/'output/zenwave-signal-clean.blend'))
print('BRAND_EXPORT='+json.dumps(info))
