"""Renders the lacquer card table the game is played on.

The table is a height profile swept around a rounded outline: a skirt, a turned
rim with gold inlay, an inner lip and the felt. Rays are traced against it from
a seated player's eye, then shaded as clear-coated lacquer, brass and cloth lit
by a paper lantern overhead.

    python tools/render-table.py            # every felt, wide and tall
    python tools/render-table.py --draft    # small previews in ./.local

Needs numpy and Pillow. Writes dist/art/table-<shape>-<felt>.webp.
"""

import os
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
FELTS = {
    "jade": (0.020, 0.088, 0.060),
    "midnight": (0.022, 0.050, 0.118),
    "plum": (0.088, 0.028, 0.080),
}
# Half sizes of the outline and its corner radius, then the camera: eye
# position, the point it looks at, focal length and the frame's shape.
SHAPES = {
    "wide": dict(
        half=(5.6, 3.05), radius=2.75, eye=(0, -11.2, 11.6), target=(0, -0.42, 0),
        focal=2.74, size=(2240, 1040),
    ),
    "tall": dict(
        half=(2.75, 3.95), radius=1.95, eye=(0, -8.2, 14.5), target=(0, -0.22, 0),
        focal=4.62, size=(1120, 1240),
    ),
}
RIM = 0.52
FLOOR = -0.62

LACQUER = np.array([0.085, 0.010, 0.008])
BRASS = np.array([0.95, 0.66, 0.30])
GOLD_LEAF = np.array([0.86, 0.60, 0.26])


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def outline(x, y, half, radius):
    """Signed distance to the table's edge, negative inside."""
    qx, qy = np.abs(x) - (half[0] - radius), np.abs(y) - (half[1] - radius)
    outside = np.hypot(np.maximum(qx, 0), np.maximum(qy, 0))
    return outside + np.minimum(np.maximum(qx, qy), 0) - radius


def around(x, y, half, radius):
    """Distance travelled along the edge, mirrored in each quarter."""
    cx, cy = half[0] - radius, half[1] - radius
    ax, ay = np.abs(x), np.abs(y)
    angle = np.arctan2(np.maximum(ay - cy, 0), np.maximum(ax - cx, 1e-6))
    corner = radius * (np.pi / 2 - angle)
    return np.where(ax < cx, ax, np.where(ay < cy, cx + radius * np.pi / 2 + cy - ay, cx + corner))


def height(d):
    """The profile: skirt, crowned rim, brass bead, lip, then felt."""
    depth = -d
    crown = 0.17 * np.sqrt(np.clip(1 - ((depth - RIM * 0.5) / (RIM * 0.62)) ** 2, 0, 1))
    top = 0.05 + crown
    bead = 0.035 * np.sqrt(np.clip(1 - ((depth - RIM - 0.035) / 0.035) ** 2, 0, 1))
    inside = np.where(depth < RIM, top, np.where(depth < RIM + 0.07, 0.03 + bead, 0.0))
    skirt = FLOOR + (0.09 - FLOOR) * smooth(0.07, 0.0, d)
    return np.where(d > 0, skirt, inside)


def value_noise(x, y, seed):
    xi, yi = np.floor(x).astype(np.int64), np.floor(y).astype(np.int64)
    fx, fy = x - xi, y - yi
    fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)

    def corner(i, j):
        n = (i * 374761393 + j * 668265263 + seed * 1442695041) & 0x7FFFFFFF
        n = ((n ^ (n >> 13)) * 1274126177) & 0x7FFFFFFF
        return ((n ^ (n >> 16)) & 0xFFFF) / 65535.0

    top = corner(xi, yi) * (1 - fx) + corner(xi + 1, yi) * fx
    bottom = corner(xi, yi + 1) * (1 - fx) + corner(xi + 1, yi + 1) * fx
    return top * (1 - fy) + bottom * fy


def room(rx, ry, rz):
    """What polished surfaces reflect: a lantern, a long window, a dark ceiling."""
    up = np.clip(rz, 0, 1)
    warm = np.array([1.0, 0.80, 0.55])
    cool = np.array([0.55, 0.68, 0.86])
    lantern = smooth(0.42, 0.13, np.hypot(rx * 0.55, ry - 0.30)) * (rz > 0) * 5.2
    window = smooth(0.10, 0.02, np.abs(ry - 0.80)) * smooth(0.9, 0.5, np.abs(rx)) * (rz > 0) * 1.5
    glow = 0.05 + 0.13 * up
    return lantern[..., None] * warm + window[..., None] * cool + glow[..., None] * np.array([1.0, 0.72, 0.55])


FRET = np.array([[int(c) for c in row] for row in (
    "1111111110",
    "1000000010",
    "1011111010",
    "1010001010",
    "1010101010",
    "1010111010",
    "1010000010",
    "1011111111",
)])


def fretwork(along, depth):
    """The square spiral (huiwen) that runs around the rim, as gold inlay."""
    lo, hi = RIM * 0.36, RIM * 0.66
    v = (depth - lo) / (hi - lo)
    cell = (hi - lo) * FRET.shape[1] / FRET.shape[0]
    u = np.mod(along / cell, 1.0)
    row = np.clip((v * FRET.shape[0]).astype(int), 0, FRET.shape[0] - 1)
    col = np.clip((u * FRET.shape[1]).astype(int), 0, FRET.shape[1] - 1)
    return FRET[row, col] * (v > 0) * (v < 1)


def line(depth, at, width):
    return (np.abs(depth - at) < width).astype(float)


def shade(x, y, d, view, shape):
    """The colour of every point, once per felt; the rim is shared by all."""
    half, radius = shape["half"], shape["radius"]
    e = 1e-3
    dx = (outline(x + e, y, half, radius) - outline(x - e, y, half, radius)) / (2 * e)
    dy = (outline(x, y + e, half, radius) - outline(x, y - e, half, radius)) / (2 * e)
    slope = np.clip((height(d + e) - height(d - e)) / (2 * e), -6, 6)
    depth = -d
    along = around(x, y, half, radius)
    z = height(d)

    on_felt = depth > RIM + 0.07
    weave = np.sin(x * 150) * np.sin(y * 150)
    nap = value_noise(x * 46, y * 46, 1) - 0.5
    cloud = value_noise(x * 1.7, y * 1.7, 2) - 0.5
    nx = np.where(on_felt, 0.10 * nap, -slope * dx)
    ny = np.where(on_felt, 0.10 * (value_noise(x * 46, y * 46, 3) - 0.5), -slope * dy)
    nz = np.ones_like(nx)
    length = np.sqrt(nx * nx + ny * ny + 1)
    nx, ny, nz = nx / length, ny / length, nz / length

    # The lantern hangs a little behind the middle of the table.
    lx, ly, lz = 0.0 - x, 0.9 - y, 7.2 - z
    far = np.sqrt(lx * lx + ly * ly + lz * lz)
    lx, ly, lz = lx / far, ly / far, lz / far
    lit = np.clip(nx * lx + ny * ly + nz * lz, 0, 1) * (7.2 / far) ** 2.6
    pool = np.exp(-((x / (half[0] * 0.92)) ** 2 + ((y - 0.25) / (half[1] * 0.95)) ** 2) * 0.9)

    vx, vy, vz = view
    facing = np.clip(nx * vx + ny * vy + nz * vz, 0, 1)
    rx, ry, rz = 2 * facing * nx - vx, 2 * facing * ny - vy, 2 * facing * nz - vz
    seen = room(rx, ry, rz)
    fresnel = 0.045 + 0.955 * (1 - facing) ** 5

    # Cloth: matte, with a sheen at low angles and shade under the lip.
    under_lip = 1 - 0.62 * np.exp(-(depth - RIM - 0.07) / 0.16)
    texture = 1 + 0.10 * weave + 0.34 * nap + 0.10 * cloud
    dye = lit * (0.16 + 1.2 * pool) * texture * under_lip * 1.55 + 0.35 * (1 - facing) ** 3 * under_lip
    piping = line(depth, RIM + 0.34, 0.012) + line(depth, RIM + 0.40, 0.005)
    stitches = GOLD_LEAF[None] * (0.16 * piping * lit * (0.4 + pool) * (0.8 + nap))[..., None]

    # Lacquer: many clear coats over oxblood, with gold leaf laid beneath.
    inlay = np.clip(fretwork(along, depth) + line(depth, RIM * 0.25, 0.008) + line(depth, RIM * 0.79, 0.008), 0, 1)
    worn = 0.72 + 0.5 * (value_noise(x * 9, y * 9, 5) - 0.2)
    grain = 1 + 0.25 * (value_noise(x * 3, y * 3, 7) - 0.5)
    body = LACQUER[None] * ((0.2 + 1.1 * lit) * grain)[..., None]
    leaf = GOLD_LEAF[None] * ((0.06 + 0.34 * lit * (0.35 + 1.1 * pool)) * worn)[..., None] + seen * GOLD_LEAF * 0.16
    base = body * (1 - inlay[..., None]) + leaf * inlay[..., None]
    lacquer = base + seen * fresnel[..., None]

    brass = seen * BRASS * 0.8 + BRASS[None] * (0.05 + 0.2 * lit)[..., None]
    on_bead = (depth >= RIM) & ~on_felt
    skirt = d > 0
    fade = np.clip((z - FLOOR) / -FLOOR, 0, 1) ** 1.6
    wood = np.where(on_bead[..., None], brass, lacquer)
    wood = np.where(skirt[..., None], lacquer * (0.12 + 0.6 * fade)[..., None], wood)
    return np.stack(
        [np.where(on_felt[..., None], np.array(felt) * dye[..., None] + stitches, wood) for felt in FELTS.values()]
    )


def trace(shape, width, tall, samples):
    """One image per felt, all from the same rays."""
    eye, target = np.array(shape["eye"], float), np.array(shape["target"], float)
    forward = target - eye
    forward /= np.linalg.norm(forward)
    right = np.cross(forward, [0, 0, 1.0])
    right /= np.linalg.norm(right)
    up = np.cross(right, forward)
    offsets = (np.arange(samples) + 0.5) / samples

    def band(top):
        rows = np.arange(top, min(top + 24, tall))
        total = 0
        for ox in offsets:
            for oy in offsets:
                px, py = np.meshgrid(np.arange(width) + ox, rows + oy)
                u = px / width * 2 - 1
                v = (1 - py / tall * 2) * tall / width
                ray = u[..., None] * right + v[..., None] * up + shape["focal"] * forward
                ray /= np.linalg.norm(ray, axis=-1, keepdims=True)
                total = total + march(eye, ray, shape)
        return total / samples**2

    with ThreadPoolExecutor(max(1, (os.cpu_count() or 4) - 2)) as pool:
        return np.concatenate(list(pool.map(band, range(0, tall, 24))), axis=1)


def march(eye, ray, shape):
    """Steps each ray down through the slab of space the table fills."""
    ceiling, steps = 0.24, 22
    start = (ceiling - eye[2]) / ray[..., 2]
    end = (FLOOR - eye[2]) / ray[..., 2]
    t, hit = start.copy(), np.zeros(start.shape, bool)
    low, high = start.copy(), end.copy()
    for i in range(1, steps + 1):
        nxt = start + (end - start) * (i / steps)
        p = eye + ray * nxt[..., None]
        below = p[..., 2] <= height(outline(p[..., 0], p[..., 1], shape["half"], shape["radius"]))
        fresh = below & ~hit & (i < steps)
        high = np.where(fresh, nxt, high)
        hit |= fresh
        low = np.where(hit, low, nxt)
    for _ in range(9):
        t = (low + high) / 2
        p = eye + ray * t[..., None]
        below = p[..., 2] <= height(outline(p[..., 0], p[..., 1], shape["half"], shape["radius"]))
        high, low = np.where(below, t, high), np.where(below, low, t)
    p = eye + ray * np.where(hit, high, end)[..., None]
    x, y = p[..., 0], p[..., 1]
    d = outline(x, y, shape["half"], shape["radius"])
    colour = shade(x, y, d, (-ray[..., 0], -ray[..., 1], -ray[..., 2]), shape)
    colour = tone(colour)
    # Past the table only its shadow on the floor remains.
    shadow = 0.78 * np.exp(-np.maximum(outline(x, y + 0.2, shape["half"], shape["radius"]), 0) / 0.5)
    alpha = np.where(hit, 1.0, shadow)
    alphas = np.broadcast_to(alpha[..., None], (*colour.shape[:-1], 1))
    return np.concatenate([colour * hit[..., None], alphas], axis=-1)


def tone(c):
    """Filmic response, then sRGB."""
    c = np.maximum(c, 0) * 0.62
    c = np.clip(c * (2.51 * c + 0.03) / (c * (2.43 * c + 0.59) + 0.14), 0, 1)
    return np.where(c < 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)


def save(image, path):
    tall = image.shape[0]
    fade = smooth(1.0, 0.9, (np.arange(tall) + 0.5) / tall)[:, None, None]
    alpha = np.maximum(image[..., 3:], 1e-6)
    straight = np.concatenate([image[..., :3] / alpha, image[..., 3:] * fade], axis=-1)
    pixels = Image.fromarray((np.clip(straight, 0, 1) * 255 + 0.5).astype(np.uint8), "RGBA")
    path.parent.mkdir(parents=True, exist_ok=True)
    pixels.save(path, quality=80)
    print(path.relative_to(ROOT), f"{path.stat().st_size / 1024:.0f} KB")


def main():
    draft = "--draft" in sys.argv
    wanted = [a for a in sys.argv[1:] if a in SHAPES] or list(SHAPES)
    for name in wanted:
        shape = SHAPES[name]
        width, tall = (n // 3 if draft else n for n in shape["size"])
        images = trace(shape, width, tall, 2)
        for felt, image in zip(FELTS, images):
            folder = ROOT / ".local" if draft else ROOT / "dist" / "art"
            save(image, folder / f"table-{name}-{felt}.webp")


main()
