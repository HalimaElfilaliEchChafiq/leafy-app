"""Render the LEAFY bottle family with Blender Cycles.

Usage:
    blender --background --python scripts/render_products.py -- \
        --labels renders/labels --out renders/products \
        [--only argan.classic-30,...] [--size 2048] [--samples 96] [--cpu]

Every picture uses the same lights, camera and scale, so the catalogue looks
like one photo session. Lengths are in centimetres.
"""

import argparse
import json
import math
import sys
import time
from pathlib import Path

import bpy
from mathutils import Vector

SEGMENTS = 160
LABEL_ARC = math.radians(212)
GLASS_WALL = 0.13
LABEL_GAP = 0.012

# radius, height of the straight body, shoulder height, neck radius, neck height
BODIES = {
    "classic-30": (1.62, 4.9, 0.95, 0.78, 0.8),
    "pipette-30": (1.62, 4.9, 0.95, 0.78, 0.8),
    "classic-50": (1.92, 5.7, 1.1, 0.86, 0.85),
    "dropper-10": (1.16, 3.35, 0.65, 0.62, 0.6),
    "jar-30": (2.45, 2.35, 0.28, 2.1, 0.45),
}
# bottom and top of the label on the body
LABELS = {
    "classic-30": (0.55, 4.5),
    "pipette-30": (0.55, 4.5),
    "classic-50": (0.6, 5.42),
    "dropper-10": (0.4, 3.15),
    "jar-30": (0.32, 2.16),
}
CAMERA_DISTANCE = 46.0
# height the camera looks at, and height of the picture; small formats are framed closer
FRAMES = {
    "classic-30": (3.95, 10.4),
    "pipette-30": (4.6, 11.3),
    "classic-50": (4.5, 11.6),
    "dropper-10": (2.8, 8.2),
    "jar-30": (1.75, 7.8),
}


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--labels", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--only", default="")
    parser.add_argument("--size", type=int, default=2048)
    parser.add_argument("--samples", type=int, default=96)
    parser.add_argument("--cpu", action="store_true")
    parser.add_argument("--save", type=Path, help="also save the scene of the last picture")
    return parser.parse_args(sys.argv[sys.argv.index("--") + 1 :])


def srgb(hex_colour: str) -> tuple[float, float, float, float]:
    """Convert #rrggbb to the linear colour that Blender expects."""
    channels = [int(hex_colour[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    linear = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in channels]
    return (*linear, 1.0)


def material(name: str, **inputs: object) -> bpy.types.Material:
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    shader = mat.node_tree.nodes["Principled BSDF"]
    for key, value in inputs.items():
        shader.inputs[key.replace("_", " ")].default_value = value
    return mat


def add_object(name: str, mesh: bpy.types.Mesh, mat: bpy.types.Material) -> bpy.types.Object:
    obj = bpy.data.objects.new(name, mesh)
    mesh.materials.append(mat)
    mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
    bpy.context.collection.objects.link(obj)
    return obj


def lathe(name: str, profile: list[tuple[float, float]], mat: bpy.types.Material) -> bpy.types.Object:
    """Turn a closed or open (radius, height) profile around the vertical axis."""
    verts, faces = [], []
    for radius, height in profile:
        for s in range(SEGMENTS):
            angle = 2 * math.pi * s / SEGMENTS
            verts.append((radius * math.cos(angle), radius * math.sin(angle), height))
    for ring in range(len(profile) - 1):
        for s in range(SEGMENTS):
            a, b = ring * SEGMENTS + s, ring * SEGMENTS + (s + 1) % SEGMENTS
            faces.append((a, b, b + SEGMENTS, a + SEGMENTS))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.validate()
    return add_object(name, mesh, mat)


def rounded(points: list[tuple[float, float]], radius: float, steps: int = 6) -> list[tuple[float, float]]:
    """Round the inner corners of a profile."""
    result = [points[0]]
    for before, corner, after in zip(points, points[1:], points[2:]):
        c = Vector(corner)
        to_before, to_after = Vector(before) - c, Vector(after) - c
        reach = min(radius, to_before.length / 2, to_after.length / 2)
        start, end = c + to_before.normalized() * reach, c + to_after.normalized() * reach
        for i in range(steps + 1):
            t = i / steps
            point = start * (1 - t) ** 2 + c * 2 * t * (1 - t) + end * t**2
            result.append((max(point.x, 0.0), point.y))
    result.append(points[-1])
    return result


def outline(fmt: str) -> tuple[list[tuple[float, float]], float]:
    radius, body, shoulder, neck, neck_height = BODIES[fmt]
    top = body + shoulder + neck_height
    points = [(0.0, 0.0), (radius, 0.0), (radius, body), (neck, body + shoulder), (neck, top)]
    return rounded(points, 0.55 if fmt != "jar-30" else 0.3, 10), top


def build_body(fmt: str, tint: str, glass: bpy.types.Material) -> float:
    outer, top = outline(fmt)
    inner = [(max(r - GLASS_WALL, 0.0), h + GLASS_WALL * (1 if h < 1 else -0.25)) for r, h in outer]
    lathe("Glass", outer + [(outer[-1][0] - GLASS_WALL, top)] + inner[::-1], glass)

    radius, body, shoulder, *_ = BODIES[fmt]
    opaque = fmt == "jar-30"
    oil = material("Oil", Base_Color=srgb(tint), Roughness=0.35 if opaque else 0.02, IOR=1.47)
    oil.node_tree.nodes["Principled BSDF"].inputs["Transmission Weight"].default_value = 0.0 if opaque else 1.0
    level = body + shoulder * 0.25
    # A hair inside the glass, to avoid two surfaces at the same place.
    wall = radius - GLASS_WALL - 0.015
    lathe("Liquid", rounded([(0, 0.16), (wall, 0.16), (wall, level), (0, level)], 0.35), oil)
    return top


def build_label(job: dict, image_path: Path) -> None:
    fmt = job["format"]
    arc = math.radians(job["arc"]) if "arc" in job else LABEL_ARC
    radius = BODIES[fmt][0] + LABEL_GAP
    bottom, top = job.get("span", LABELS[fmt])
    columns = 96
    verts, faces, coords = [], [], []
    for i in range(columns + 1):
        # The camera looks along +Y, so the front of the bottle faces -Y.
        angle = -math.pi / 2 - arc / 2 + arc * i / columns
        x, y = radius * math.cos(angle), radius * math.sin(angle)
        verts += [(x, y, bottom), (x, y, top)]
        coords += [(i / columns, 0.0), (i / columns, 1.0)]
    for i in range(columns):
        a = i * 2
        faces.append((a, a + 2, a + 3, a + 1))
    mesh = bpy.data.meshes.new("Label")
    mesh.from_pydata(verts, [], faces)
    layer = mesh.uv_layers.new()
    for loop in mesh.loops:
        layer.data[loop.index].uv = coords[loop.vertex_index]
    paper = material("Paper", Roughness=0.72, Specular_IOR_Level=0.22)
    nodes, links = paper.node_tree.nodes, paper.node_tree.links
    texture = nodes.new("ShaderNodeTexImage")
    texture.image = bpy.data.images.load(str(image_path.resolve()))
    links.new(texture.outputs["Color"], nodes["Principled BSDF"].inputs["Base Color"])
    add_object("Label", mesh, paper)


def build_cap(fmt: str, top: float, gold: bpy.types.Material) -> None:
    radius, body, shoulder, neck, neck_height = BODIES[fmt]
    if fmt == "jar-30":
        base = body + shoulder * 0.55
        profile = [(0, base + 1.15), (radius + 0.04, base + 1.15), (radius + 0.04, base), (neck, base)]
        lathe("Lid", rounded(profile, 0.12), gold)
        return
    base = body + shoulder + 0.12
    cap = neck + 0.2
    if fmt == "pipette-30":
        collar = base + 1.05
        lathe("Collar", rounded([(0, collar), (cap, collar), (cap, base), (neck, base)], 0.08), gold)
        rubber = material("Rubber", Base_Color=srgb("#0b1514"), Roughness=0.42)
        neck_profile = rounded([(0.52, collar - 0.05), (0.52, collar + 0.35), (0.44, collar + 0.6), (0.44, collar + 1.5)], 0.2, 8)
        dome = [(0.44 * math.cos(a), collar + 1.5 + 0.5 * math.sin(a)) for a in (math.pi / 2 * i / 16 for i in range(1, 17))]
        lathe("Bulb", neck_profile + dome, rubber)
        tube = material("Tube", Base_Color=(1, 1, 1, 1), Roughness=0.02, IOR=1.45)
        tube.node_tree.nodes["Principled BSDF"].inputs["Transmission Weight"].default_value = 1.0
        lathe("Tube", [(0.17, 0.9), (0.27, 1.3), (0.27, base), (0.2, base), (0.2, 1.3), (0.11, 0.9), (0.17, 0.9)], tube)
        return
    height = {"classic-30": 1.45, "classic-50": 1.6, "dropper-10": 1.2}[fmt]
    lathe("Cap", rounded([(0, base + height), (cap, base + height), (cap, base), (neck, base)], 0.1), gold)
    # A fine groove separates the cap from its tamper ring.
    lathe("Ring", [(cap + 0.012, base + 0.24), (cap + 0.012, base + 0.27)], material("Groove", Base_Color=srgb("#5b430c"), Roughness=0.6))


def softbox(name: str, location: tuple, size: tuple, power: float, colour: str = "#ffffff") -> None:
    data = bpy.data.lights.new(name, "AREA")
    data.shape, data.size, data.size_y = "RECTANGLE", size[0], size[1]
    data.energy, data.color = power, srgb(colour)[:3]
    light = bpy.data.objects.new(name, data)
    light.location = location
    light.rotation_euler = (Vector((0, 0, 3.4)) - Vector(location)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(light)


def build_studio(fmt: str) -> None:
    scene = bpy.context.scene
    world = bpy.data.worlds.new("Studio")
    scene.world = world
    world.use_nodes = True
    background = world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = srgb("#f4efe4")
    background.inputs["Strength"].default_value = 0.55

    softbox("Key", (-13, -10, 11), (7, 14), 2300, "#fff4e2")
    softbox("Fill", (14, -9, 7), (4, 13), 900)
    softbox("Rim", (7, 13, 12), (9, 7), 1700, "#fff1d6")
    softbox("Back", (-8, 13, 5), (6, 11), 900)

    bpy.ops.mesh.primitive_plane_add(size=90)
    bpy.context.object.is_shadow_catcher = True

    target_height, view_height = FRAMES[fmt]
    data = bpy.data.cameras.new("Camera")
    data.type = "PERSP"
    data.sensor_fit = "VERTICAL"
    data.angle = 2 * math.atan(view_height / 2 / CAMERA_DISTANCE)
    camera = bpy.data.objects.new("Camera", data)
    camera.location = (0, -CAMERA_DISTANCE, target_height + 4.6)
    camera.rotation_euler = (Vector((0, 0, target_height)) - camera.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(camera)
    scene.camera = camera


def configure(args: argparse.Namespace) -> str:
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.render.resolution_x = scene.render.resolution_y = args.size
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    cycles = scene.cycles
    cycles.film_transparent_glass = True
    cycles.samples = args.samples
    cycles.use_denoising = True
    cycles.seed = 7
    cycles.max_bounces = 16
    cycles.transmission_bounces = 14
    cycles.device = "CPU"
    if args.cpu:
        return "CPU"
    preferences = bpy.context.preferences.addons["cycles"].preferences
    preferences.compute_device_type = "OPTIX"
    preferences.get_devices()
    for device in preferences.devices:
        device.use = device.type == "OPTIX"
    cycles.device = "GPU"
    cycles.denoiser = "OPTIX"
    return "OPTIX"


def clear_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)


def main() -> None:
    args = parse_args()
    jobs = json.loads((args.labels / "jobs.json").read_text(encoding="utf-8"))
    wanted = {name for name in args.only.split(",") if name}
    if wanted:
        jobs = [job for job in jobs if f"{job['id']}.{job['format']}" in wanted]
    args.out.mkdir(parents=True, exist_ok=True)
    for job in jobs:
        target = args.out / f"{job['id']}.{job['format']}.png"
        if target.exists() and not wanted:
            continue
        started = time.perf_counter()
        clear_scene()
        device = configure(args)
        build_studio(job["format"])
        amber = "#7a3a08" if job["format"] != "jar-30" else "#8f4a10"
        glass = material("Glass", Base_Color=srgb(job.get("glass", amber)), Roughness=0.03, IOR=1.5)
        glass.node_tree.nodes["Principled BSDF"].inputs["Transmission Weight"].default_value = 1.0
        gold = material("Gold", Base_Color=srgb("#d9b24a"), Metallic=1.0, Roughness=0.24)
        top = build_body(job["format"], job["tint"], glass)
        build_label(job, args.labels / job["label"])
        build_cap(job["format"], top, gold)
        bpy.context.scene.render.filepath = str(target.resolve())
        bpy.ops.render.render(write_still=True)
        print(f"RENDERED {target.name} {device} {time.perf_counter() - started:.1f}s", flush=True)
    if args.save:
        bpy.ops.wm.save_as_mainfile(filepath=str(args.save.resolve()))


main()
