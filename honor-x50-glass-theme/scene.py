"""Real glass wallpapers, path-traced in Blender Cycles.  python scene.py lock|home scale samples"""
import bpy,sys,math
from mathutils import Vector,Matrix
which,scale,samp=sys.argv[1],float(sys.argv[2]),int(sys.argv[3]); out=sys.argv[4]
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene; S.render.engine='CYCLES'
def lin(h,k=1):
    c=[int(h[i:i+2],16)/255 for i in(0,2,4)]
    return tuple(k*(x/12.92 if x<.04045 else ((x+.055)/1.055)**2.4) for x in c)+(1,)
def mat(n):
    m=bpy.data.materials.new(n);m.use_nodes=True;m.node_tree.nodes.clear();return m,m.node_tree
GL=[]
def glass(n,tint,dens,rough=0.0):
    m,t=mat(n);N=t.nodes;L=t.links;o=N.new('ShaderNodeOutputMaterial')
    g=N.new('ShaderNodeBsdfGlass');g.inputs['Roughness'].default_value=rough;GL.append(g);L.new(g.outputs[0],o.inputs['Surface'])
    v=N.new('ShaderNodeVolumeAbsorption');v.inputs['Color'].default_value=tint;v.inputs['Density'].default_value=dens
    L.new(v.outputs[0],o.inputs['Volume']);return m
def slab(n,w,h,r,th,bev):
    """rounded slab as bevelled filled curve"""
    c=bpy.data.curves.new(n,'CURVE');c.dimensions='2D';c.fill_mode='BOTH';c.extrude=th/2;c.bevel_depth=bev;c.bevel_resolution=10
    s=c.splines.new('POLY');pts=[]
    for cx,cy,a0 in((w/2-r,h/2-r,0),(-w/2+r,h/2-r,90),(-w/2+r,-h/2+r,180),(w/2-r,-h/2+r,270)):
        for i in range(49):
            a=math.radians(a0+90*i/48);pts.append((cx+r*math.cos(a),cy+r*math.sin(a),0,1))
    s.points.add(len(pts)-1)
    for p,q in zip(s.points,pts):p.co=q
    s.use_cyclic_u=True
    o=bpy.data.objects.new(n,c);S.collection.objects.link(o)
    bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.convert(target='MESH');o=bpy.context.object
    for p in o.data.polygons:p.use_smooth=len(p.vertices)<=4
    w=o.modifiers.new('w','WELD');w.merge_threshold=1e-4
    o.select_set(False);return o
def light(loc,to,sx,sy,col,k):
    l=bpy.data.lights.new('a','AREA');l.shape='RECTANGLE';l.size=sx;l.size_y=sy;l.energy=k;l.color=col[:3]
    o=bpy.data.objects.new('a',l);o.location=loc;o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler();S.collection.objects.link(o);return o
# backdrop: soft colour fields painted into a shader, refracted by the glass
def backdrop(base,blobs):
    bpy.ops.mesh.primitive_plane_add(size=1,location=(0,0,-3.2));p=bpy.context.object;p.scale=(16,24,1)
    m,t=mat('bg');N=t.nodes;L=t.links;o=N.new('ShaderNodeOutputMaterial');e=N.new('ShaderNodeEmission');g=N.new('ShaderNodeNewGeometry')
    cur=N.new('ShaderNodeRGB');cur.outputs[0].default_value=base;cur=cur.outputs[0]
    for x,y,r,col in blobs:
        d=N.new('ShaderNodeVectorMath');d.operation='DISTANCE';d.inputs[1].default_value=(x,y,-3.2);L.new(g.outputs['Position'],d.inputs[0])
        f=N.new('ShaderNodeMapRange');f.interpolation_type='SMOOTHERSTEP';f.inputs['From Min'].default_value=0;f.inputs['From Max'].default_value=r;f.inputs['To Min'].default_value=1;f.inputs['To Max'].default_value=0
        L.new(d.outputs['Value'],f.inputs[0])
        x=N.new('ShaderNodeMix');x.data_type='RGBA';L.new(f.outputs[0],x.inputs[0]);L.new(cur,x.inputs[6]);x.inputs[7].default_value=col;cur=x.outputs[2]
    L.new(cur,e.inputs[0]);L.new(e.outputs[0],o.inputs[0]);p.data.materials.append(m)
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.004,.007,.012,1)
cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);S.collection.objects.link(co);S.camera=co
cam.sensor_fit='VERTICAL';cam.angle=math.radians(26);co.location=(0,0,18)     # visible: ~3.8 x 8.3 at z=0
home=which=='home'
if home: backdrop(lin('050b14'),[(-2.6,-3.2,5.0,lin('0c5673')),(2.8,-4.4,4.4,lin('b84a2c')),(.4,-5.6,3.2,lin('e8a36a')),(2.4,.4,3.0,lin('0b2238'))])
else: backdrop(lin('0a1a2c'),[(-2.8,-.6,6.4,lin('1391b5')),(2.9,-3.4,5.0,lin('ff6536')),(.3,-5.0,4.2,lin('ffb566')),(3.0,.9,4.6,lin('e8926c'))])
N=9
piv=Vector((-.75,-5.75,0)) if not home else Vector((-.75,-6.35,0))
for i in range(N):
    t=i/(N-1);o=slab(f's{i}',2.25,6.4,1.1,.04,.115)
    tint=[a*(1-t)+b*t for a,b in zip(lin('8fe3ff'),lin('ffb48a'))]
    o.data.materials.append(glass(f'g{i}',tint,.35))
    ang=math.radians(30-78*t)
    o.matrix_world=Matrix.Translation(piv+Vector((0,0,-.9+1.9*t)))@Matrix.Rotation(ang,4,'Z')@Matrix.Rotation(math.radians(26),4,'Y')@Matrix.Translation((0,3.0,0))
k=.4 if home else 1
light((-9,3,2.5),(0,-1.5,0),1.5,9,(.85,.95,1),900*k);light((9,2,2.5),(0,-2,0),1.5,8,(1,.88,.76),700*k);light((0,9,3),(0,-1,0),8,1,(1,1,1),500*k)
S.render.resolution_x=1220;S.render.resolution_y=2652;S.render.resolution_percentage=int(scale*100)
c=S.cycles;c.samples=samp;c.use_adaptive_sampling=True;c.adaptive_threshold=.012;c.use_denoising=True;c.denoiser='OPENIMAGEDENOISE'
c.max_bounces=20;c.transmission_bounces=20;c.glossy_bounces=8;c.volume_bounces=0;c.sample_clamp_indirect=6;c.caustics_reflective=False
S.view_settings.view_transform='Standard'
S.render.image_settings.color_depth='16';S.render.filepath=out;
# true dispersion: one pass per channel, each with its own refractive index
import numpy as np,cv2
ch=[]
for i,ior in enumerate((1.425,1.45,1.48)):
    for g in GL:g.inputs['IOR'].default_value=ior
    S.render.filepath=f'{out}.{i}.png';bpy.ops.render.render(write_still=True)
    ch.append(cv2.imread(S.render.filepath,-1)[:,:,2-i])
cv2.imwrite(out,np.dstack(ch[::-1]))
