"""Bake the supplied FBX into the canvas renderer's pose format.

Run with Blender in background mode. Place the original FBX next to this script
as source.fbx. The loader uses local JavaScript so the preview also works on file URLs.
"""

import base64
import json
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix, Quaternion, Vector


root = Path(__file__).resolve().parent
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete()
bpy.ops.import_scene.fbx(filepath=str(root / "source.fbx"))
rig = next(obj for obj in bpy.context.scene.objects if obj.type == "ARMATURE")
skin = next(obj for obj in bpy.context.scene.objects if obj.type == "MESH")
bones = rig.pose.bones
rig_world = rig.matrix_world
rig_inverse = rig_world.inverted()
def aim(name, direction):
    bone = bones[name]
    world = rig_world @ bone.matrix
    axis = (world.to_3x3() @ Vector((0, 1, 0))).normalized()
    swing = axis.rotation_difference(Vector(direction).normalized()).to_matrix().to_4x4()
    target = swing @ world
    target.translation = world.translation
    bone.matrix = rig_inverse @ target
    bpy.context.view_layer.update()


def turn(name, axis, angle):
    bone = bones[name]
    world = rig_world @ bone.matrix
    target = Quaternion(axis, angle).to_matrix().to_4x4() @ world
    target.translation = world.translation
    bone.matrix = rig_inverse @ target
    bpy.context.view_layer.update()


def pose(stage):
    for bone in bones:
        bone.matrix_basis = Matrix.Identity(4)
    bpy.context.view_layer.update()
    turn("spine.002", (0, 1, 0), -.11)
    turn("spine.003", (0, 0, 1), .09)
    turn("spine.006", (0, 0, 1), (.18, .50, .38)[stage])
    turn("spine.006", (1, 0, 0), (-.07, -.13, .03)[stage])
    aim("upper_arm.L", (1, -.22, (-.91, -.56, -.64)[stage]))
    aim("forearm.L", ((.20, .36, .51)[stage], -.28, .94))
    aim("hand.L", ((.41,.48,.56)[stage], -.28, .78))
    aim("upper_arm.R", (-.88, .15, -.70))
    aim("forearm.R", (-.71, -.13, -.66))
    aim("thigh.L", (.12, -.15, -1))
    aim("shin.L", (.025, .18, -1))
    aim("thigh.R", (-.16, .13, -1))
    aim("shin.R", (.02, -.10, -1))
    aim("foot.L", (.13, -.96, -.32))
    aim("foot.R", (-.14, -.95, -.27))


def convert(v):
    return (round(v.x*1750),round((v.z-3.8)*1750),round(-v.y*1750))


def pack(values, dtype):
    return base64.b64encode(np.asarray(values,dtype=dtype).tobytes()).decode("ascii")


def index_triangles(faces):
    return [value for face in faces for i in range(1,len(face)-1)
            for value in (face[0],face[i],face[i+1])]


body_indices = index_triangles([tuple(poly.vertices) for poly in skin.data.polygons])
mesh = {"index":pack(body_indices,"<u2"),"poses":[]}
touch = []
for stage in range(3):
    pose(stage)
    graph = bpy.context.evaluated_depsgraph_get()
    evaluated = skin.evaluated_get(graph)
    skinned = [evaluated.matrix_world @ v.co for v in evaluated.data.vertices]
    mesh["poses"].append(pack([convert(p) for p in skinned],"<i2"))
    touch.append([value/1000 for value in convert(rig_world @ bones["hand.L.013"].tail)])

(root / "wireframe-man.js").write_text(
    "// Wireframe Man by Doomcubus (CC BY 4.0). Posed for Hyperhuman.\n"
    "const wireframeMan = "+json.dumps({"mesh":mesh,"touch":touch},separators=(",",":"))+";\n",
    encoding="utf-8",
)
