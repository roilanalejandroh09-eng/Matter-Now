from ursina import *
import random
import math
from ursina.shaders import lit_with_shadows_shader, unlit_shader

app = Ursina()

window.title = "Matter Now - Creature Preview"
window.color = color.rgb(8, 8, 12)
window.size = (960, 720)
window.exit_button.visible = True

AmbientLight(color=color.rgba(35, 35, 42, 255))

light = DirectionalLight()
light.rotation = (35, -35, 0)
light.color = color.rgba(90, 90, 100, 255)

monster = Entity(position=(0, 0, 3))

skin = color.rgb(5, 5, 7)
shirt = color.rgb(12, 12, 15)
pants = color.rgb(8, 8, 11)
hair = color.rgb(3, 3, 4)


def part(parent, position, scale, material, rotation=(0, 0, 0)):
    return Entity(
        parent=parent,
        model="sphere",
        position=position,
        scale=scale,
        rotation=rotation,
        color=material,
        shader=lit_with_shadows_shader,
    )


for x in [-0.13, 0.13]:
    part(monster, (x, 0.07, -0.04), (0.25, 0.12, 0.38), skin)

for x in [-0.13, 0.13]:
    part(monster, (x, 0.42, 0), (0.19, 0.48, 0.20), pants)
    part(monster, (x, 0.78, 0), (0.21, 0.38, 0.23), pants)

part(monster, (0, 0.96, 0), (0.48, 0.30, 0.30), pants)
part(monster, (0, 1.29, 0), (0.57, 0.48, 0.32), shirt)

for side in [-1, 1]:
    part(monster, (side * 0.32, 1.48, 0), (0.24, 0.23, 0.25), shirt)

for side in [-1, 1]:
    part(
        monster,
        (side * 0.43, 1.23, 0),
        (0.16, 0.40, 0.17),
        shirt,
        (0, 0, side * -8),
    )
    part(
        monster,
        (side * 0.48, 0.88, 0),
        (0.13, 0.38, 0.14),
        skin,
        (0, 0, side * -5),
    )
    part(monster, (side * 0.49, 0.64, -0.01), (0.12, 0.17, 0.10), skin)

    for index in range(4):
        part(
            monster,
            (side * (0.43 + index * 0.035), 0.49, -0.02),
            (0.035, 0.13, 0.035),
            skin,
        )

part(monster, (0, 1.62, 0), (0.15, 0.22, 0.15), skin)
part(monster, (0, 1.72, 0), (0.25, 0.29, 0.23), skin)
part(monster, (0, 1.91, 0.01), (0.27, 0.13, 0.25), hair)

for _ in range(12):
    x = random.uniform(-0.20, 0.20)
    z = random.uniform(-0.15, 0.15)
    part(
        monster,
        (x, 1.97 + random.uniform(-0.02, 0.04), z),
        (0.045, 0.09, 0.045),
        hair,
    )

for x in [-0.085, 0.085]:
    Entity(
        parent=monster,
        model="sphere",
        position=(x, 1.75, -0.218),
        scale=(0.045, 0.045, 0.025),
        color=color.white,
        shader=unlit_shader,
    )

ground = Entity(
    model="plane",
    scale=30,
    position=(0, -0.02, 0),
    color=color.rgb(20, 20, 23),
    collider="box",
)

wall = Entity(
    model="cube",
    position=(0, 2, 6),
    scale=(12, 4, 0.2),
    color=color.rgb(15, 15, 19),
)

for x in [-0.085, 0.085]:
    PointLight(
        parent=monster,
        position=(x, 1.75, -0.3),
        color=color.rgba(150, 150, 255, 255),
    )

camera.position = (0, 1.55, -6)
camera.look_at((0, 1, 3))

base_y = monster.y


def update():
    monster.y = base_y + math.sin(time.time() * 1.5) * 0.012
    monster.rotation_y = math.sin(time.time() * 0.5) * 3


app.run()
