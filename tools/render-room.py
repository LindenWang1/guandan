"""Paints the teahouse around the table: the moon window you look at before a
game, the floor you look down on while you play, and the carved tokens that mark
the seats.

    python tools/render-room.py            # everything
    python tools/render-room.py tokens     # or: wall, floor, icons
    python tools/render-room.py --fine     # four samples a pixel, slower

Needs numpy and Pillow. Writes dist/art/room-*.webp dist/art/token-*.webp and
dist/art/icon-*.png.
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

# Samples per pixel each way.
SS = 2 if "--fine" in sys.argv else 1
ART = Path(__file__).resolve().parent.parent / "dist" / "art"


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def colour(hexed):
    """A stylesheet colour as linear light."""
    srgb = np.array([int(hexed[i : i + 2], 16) for i in (1, 3, 5)]) / 255
    linear = np.where(srgb < 0.04045, srgb / 12.92, ((srgb + 0.055) / 1.055) ** 2.4)
    return linear.astype(np.float32)


def over(base, top, alpha):
    return base + (np.asarray(top) - base) * np.asarray(alpha)[..., None]


def noise(shape, scale, seed, octaves=4):
    """Smooth cloudy noise from 0 to 1; scale is the size of its features."""
    rng = np.random.default_rng(seed)
    total, weight = np.zeros(shape, np.float32), 0
    for i in range(octaves):
        cell = max(2, scale / 2**i)
        small = rng.random((int(shape[0] / cell) + 3, int(shape[1] / cell) + 3))
        layer = Image.fromarray((small * 255).astype(np.uint8)).resize(shape[::-1], Image.BICUBIC)
        total += np.asarray(layer, np.float32) / 255 * 0.5**i
        weight += 0.5**i
    return total / weight


def soften(mask, radius):
    image = Image.fromarray((np.clip(mask, 0, 1) * 255).astype(np.uint8))
    return np.asarray(image.filter(ImageFilter.GaussianBlur(radius)), np.float32) / 255


def finish(linear, path, size, alpha=None, quality=82):
    """Film response, a little grain against banding, then a WebP."""
    c = np.maximum(linear, 0)
    c = np.clip(c * (2.51 * c + 0.03) / (c * (2.43 * c + 0.59) + 0.14), 0, 1)
    c = np.where(c < 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)
    grain = np.random.default_rng(1).normal(0, 0.008, c.shape[:2])[..., None]
    pixels = (np.clip(c + grain, 0, 1) * 255 + 0.5).astype(np.uint8)
    if alpha is not None:
        pixels = np.dstack([pixels, (np.clip(alpha, 0, 1) * 255 + 0.5).astype(np.uint8)])
    Image.fromarray(pixels).resize(size, Image.LANCZOS).save(path, quality=quality, method=6)
    print(path.name, f"{path.stat().st_size / 1024:.0f} KB")


# ---------- The wall and its moon window ----------

NIGHT_TOP, NIGHT_LOW = colour("#0a1726"), colour("#3f6672")
MOON = colour("#fff1cf")
INK = colour("#0a0d10")


def ridge(x, base, height, seed):
    """The skyline of one row of mountains."""
    rng = np.random.default_rng(seed)
    line = np.zeros_like(x)
    for i in range(1, 9):
        line += np.sin(x * i * 2.1 + rng.random() * 7) / i**1.15
    return base - height * (0.5 + 0.32 * line)


def view(x, y, shape):
    """What the window looks out on, in units of its radius."""
    sky = NIGHT_TOP + (NIGHT_LOW - NIGHT_TOP) * smooth(-1.0, 0.75, y)[..., None]
    mx, my = x, y + 0.30
    moon = np.hypot(mx, my)
    sky = sky + MOON * (0.12 * np.exp(-((moon / 0.60) ** 2)) + 0.03 * np.exp(-moon * 1.4))[..., None]
    seas = noise(shape, shape[0] / 9, 11)
    face = (0.92 - 0.34 * smooth(0.46, 0.68, seas)) * (0.86 + 0.14 * smooth(0.46, 0, moon))
    sky = over(sky, MOON * face[..., None] * 0.62, smooth(0.460, 0.452, moon))
    drift = noise(shape, shape[0] / 2.2, 5)
    for i, (base, height, shade) in enumerate([(0.50, 0.40, 0.62), (0.74, 0.34, 0.36), (1.00, 0.34, 0.14)]):
        top = ridge(x + i * 1.7, base, height, 20 + i)
        depth = np.clip((y - top) / 0.55, 0, 1)
        hill = (NIGHT_LOW * 0.55 + NIGHT_TOP * 0.4) * shade
        mist = NIGHT_LOW * (0.85 - 0.18 * i)
        body = hill + (mist - hill) * (depth**1.3 * (0.55 + 0.7 * drift))[..., None]
        sky = over(sky, body, smooth(top - 0.004, top + 0.004, y))
    return sky


def branch_layer(size, start, heading, length, width, seed):
    """A plum branch in flower, as wood and blossom masks."""
    rng = np.random.default_rng(seed)
    wood, petals, hearts = (Image.new("L", size, 0) for _ in range(3))
    pen, bloom, heart = map(ImageDraw.Draw, (wood, petals, hearts))

    def flower(px, py, r):
        turn = rng.random() * 7
        for k in range(5):
            a = turn + k * 2 * np.pi / 5
            fx, fy, pr = px + np.cos(a) * r * 0.62, py + np.sin(a) * r * 0.62, r * 0.56
            bloom.ellipse((fx - pr, fy - pr, fx + pr, fy + pr), fill=int(rng.integers(178, 255)))
        heart.ellipse((px - r * 0.24, py - r * 0.24, px + r * 0.24, py + r * 0.24), fill=255)

    def grow(px, py, a, reach, w, depth):
        aim = a
        for _ in range(int(reach / 9)):
            a += rng.normal(0, 0.13) + 0.05 * (aim - a)
            nx, ny = px + np.cos(a) * 9, py + np.sin(a) * 9
            pen.line((px, py, nx, ny), fill=255, width=max(2, int(w)))
            pen.ellipse((nx - w / 2, ny - w / 2, nx + w / 2, ny + w / 2), fill=255)
            px, py, w = nx, ny, max(1.6, w * 0.982)
            if depth and rng.random() < 0.085:
                grow(px, py, a + rng.choice([-1, 1]) * rng.uniform(0.5, 1.0), reach * rng.uniform(0.28, 0.5), w * 0.6, depth - 1)
            if w < width * 0.62 and rng.random() < 0.13:
                off = rng.normal(0, width * 0.5, 2)
                flower(px + off[0], py + off[1], rng.uniform(0.7, 1.15) * width * 0.72)

    grow(*start, heading, length, width, 3)
    return [np.asarray(m, np.float32) / 255 for m in (wood, petals, hearts)]


def lantern(scene, cx, cy, r, xx, yy):
    """A red paper lantern, lit from inside, and the warmth it throws."""
    x, y = (xx - cx) / r, (yy - cy) / (r * 0.86)
    d = np.hypot(x, y)
    warm = colour("#ff9a4d")
    scene = scene + warm * (0.17 * np.exp(-((d / 2.6) ** 2)) + 0.05 * np.exp(-d / 3.2))[..., None]
    cord = smooth(0.022, 0.012, np.abs(x)) * (y < -0.95)
    scene = over(scene, colour("#1d0a07"), cord)
    inside = smooth(1.0, 0.985, d)
    across = np.clip(x / np.sqrt(np.clip(1 - np.minimum(y, 0.999) ** 2, 1e-3, 1)), -1, 1)
    ribs = 0.80 + 0.20 * np.abs(np.sin(np.arcsin(across) * 9)) ** 0.5
    flame = np.exp(-((x / 0.62) ** 2 + ((y - 0.12) / 0.75) ** 2))
    paper = colour("#c22a18") * (0.30 + 0.9 * flame)[..., None] + colour("#ffb35c") * (1.05 * flame**2.2)[..., None]
    scene = over(scene, paper * ribs[..., None], inside)
    brass = colour("#c9954a")
    for at in (-0.96, 0.96):
        cap = smooth(0.42, 0.40, np.abs(x)) * smooth(0.10, 0.08, np.abs(y - at))
        scene = over(scene, brass * (0.25 + 0.55 * np.exp(-((x + 0.1) / 0.2) ** 2))[..., None], cap)
    strands = 0.6 + 0.4 * np.sin(x * 120)
    tassel = smooth(0.085, 0.07, np.abs(x) - 0.03 * (y - 1)) * (y > 1.05) * smooth(2.0, 1.9, y)
    return over(scene, colour("#8f1c12") * (0.35 + 0.5 * strands)[..., None], tassel)


def wall(name, size, centre, radius, lanterns):
    ss = SS
    w, h = size[0] * ss, size[1] * ss
    cx, cy, r = centre[0] * ss, centre[1] * ss, radius * ss
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    x, y = (xx - cx) / r, (yy - cy) / r
    d = np.hypot(x, y)

    plaster = noise((h, w), 420, 3) * 0.7 + noise((h, w), 26, 4, 3) * 0.3
    glow = np.exp(-(((d - 1) / 0.85) ** 2))
    scene = colour("#4a2a20") * (0.12 + 0.30 * plaster + 0.34 * glow * plaster)[..., None]
    scene = scene * (smooth(1.35, 0.15, np.abs(yy / h - 0.38)) * smooth(0.86, 0.2, np.abs(xx / w - 0.5)) * 0.9 + 0.1)[..., None]

    outside = view(x, y, (h, w))
    wood, petals, hearts = branch_layer((w, h), (cx - r * 1.03, cy + r * 0.12), -0.42, r * 1.05, r * 0.040, 8)
    more = branch_layer((w, h), (cx + r * 1.0, cy - r * 0.42), 2.72, r * 0.75, r * 0.026, 17)
    wood, petals, hearts = (np.maximum(a, b) for a, b in zip((wood, petals, hearts), more))
    wood = soften(wood, 0.7)
    lit = np.clip(wood - np.roll(soften(wood, 3 * ss), (3 * ss, 0), (0, 1)), 0, 1)
    outside = over(outside, INK, wood)
    outside = outside + colour("#9fb9b6") * (0.30 * lit)[..., None]
    outside = over(outside, colour("#f3c9bd") * (0.25 + 0.75 * petals**1.5)[..., None], smooth(0.2, 0.7, petals))
    outside = over(outside, colour("#b8342a"), hearts)
    # The thickness of the wall shades the view from the upper left.
    recess = smooth(1.0, 0.90, np.hypot(x - 0.022, y - 0.035))
    outside = outside * (0.10 + 0.90 * recess)[..., None]
    scene = over(scene, outside, smooth(1.0, 0.996, d))

    # A turned lacquer frame with brass on both edges.
    band = (d - 1.0) / 0.085
    crown = np.sqrt(np.clip(1 - (2 * band - 1) ** 2, 0, 1))
    tilt = (2 * band - 1)
    toward = tilt * (x / np.maximum(d, 1e-3) * -0.35 + y / np.maximum(d, 1e-3) * -0.9)
    lacquer = colour("#7c1a14") * (0.16 + 0.5 * crown)[..., None] + colour("#ffd9a8") * (0.75 * smooth(0.55, 0.9, toward))[..., None]
    scene = over(scene, lacquer, smooth(-0.02, 0.02, band) * smooth(1.02, 0.98, band))
    sheen = 0.35 + 0.65 * np.clip(-y / np.maximum(d, 1e-3), 0, 1) ** 2
    for at in (0.0, 1.0):
        scene = over(scene, colour("#e0aa5a") * sheen[..., None], smooth(0.075, 0.045, np.abs(band - at)))
    for lx, ly, lr in lanterns:
        scene = lantern(scene, lx * ss, ly * ss, lr * ss, xx, yy)
    # Darkness gathers where the wall meets the floor.
    scene = scene * (smooth(1.0, 0.62, yy / h) * 0.94 + 0.06)[..., None]
    finish(scene, ART / f"room-wall-{name}.webp", size)


# ---------- The floor ----------


def lattice(u, v):
    """Light through a window of squares within squares; 1 where it shines."""
    a, b = np.mod(u, 1), np.mod(v, 1)
    edge = np.minimum(np.minimum(a, 1 - a), np.minimum(b, 1 - b))
    inner = np.maximum(np.abs(a - 0.5), np.abs(b - 0.5))
    bars = smooth(0.035, 0.065, edge)
    ring = smooth(0.018, 0.045, np.abs(inner - 0.25))
    spokes = np.minimum(np.abs(a - 0.5), np.abs(b - 0.5))
    ties = np.where(inner > 0.25, smooth(0.018, 0.045, spokes), 1)
    return bars * ring * ties


def floor():
    size, ss = (2000, 1250), SS
    w, h = size[0] * ss, size[1] * ss
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    # The same seated eye the table was rendered from.
    eye, focal = np.array([0, -11.2, 11.6]), 2.74
    forward = np.array([0, -0.42, 0]) - eye
    forward /= np.linalg.norm(forward)
    up = np.cross([1, 0, 0], forward)
    u, v = xx / w * 2 - 1, (0.5 - yy / h) * 2 * h / w
    ray = u[..., None] * np.array([1, 0, 0]) + v[..., None] * up + focal * forward
    t = (-2.4 - eye[2]) / ray[..., 2]
    gx, gy = ray[..., 0] * t, eye[1] + ray[..., 1] * t

    board = 1.05
    lane = np.floor(gx / board)
    shift = np.mod(lane * 0.618, 1) * 6
    plank = np.floor((gy + shift) / 6)
    pick = np.mod(np.sin(lane * 12.9898 + plank * 78.233) * 43758.5453, 1)
    seam = np.minimum(np.abs(np.mod(gx / board, 1) - 0.5) * -2 + 1, 1)
    joint = np.abs(np.mod((gy + shift) / 6, 1) - 0.5) * -2 + 1
    gap = smooth(0.0, 0.035, seam) * smooth(0.0, 0.007, joint)
    warp = noise((h, w), 700, 31)
    figure = 0.5 + 0.5 * np.sin((gx * 34 + pick * 40 + warp * 26 + np.sin(gy * 0.8 + pick * 9) * 1.6))
    pores = noise((h, w), 60, 32, 3)
    wood = colour("#5a3424") * (0.40 + 0.42 * pick + 0.20 * figure + 0.16 * pores)[..., None] * gap[..., None]

    lamp = np.exp(-((gx / 9.5) ** 2 + ((gy - 0.5) / 7.0) ** 2))
    scene = wood * (0.05 + 0.34 * lamp)[..., None] * np.array([1.0, 0.82, 0.62])
    # Moonlight falls through the window from the upper left.
    turn = np.radians(24)
    lu = (gx * np.cos(turn) + gy * np.sin(turn) + 0.28 * gy) / 2.3
    lv = (-gx * np.sin(turn) + gy * np.cos(turn)) / 2.9
    pane = lattice(lu, lv)
    far = np.hypot((gx + 5.5) / 10.5, (gy - 2.5) / 9.5)
    beam = soften(pane, 5 * ss) * smooth(1.0, 0.45, far)
    gloss = 0.02 + 0.06 * pores
    scene = scene + (wood * 0.62 + gloss[..., None] * gap[..., None]) * beam[..., None] * colour("#8fc3ec") * 1.5
    edge = smooth(1.25, 0.35, np.hypot((xx / w - 0.5) * 1.5, (yy / h - 0.5) * 1.3))
    finish(scene * (0.25 + 0.75 * edge)[..., None], ART / "room-floor.webp", size)


# ---------- The tokens ----------

TOKEN, FINE = 240, 4


def relief(height, base, gloss, scatter=0.0, deep=None, leaf=None):
    """Lights a carved disc: height and alpha are pixels of the same square."""
    n = height.shape[0]
    gy, gx = np.gradient(height * n * 0.16)
    length = np.sqrt(gx**2 + gy**2 + 1)
    nx, ny, nz = -gx / length, -gy / length, 1 / length
    light = np.array([-0.42, -0.66, 0.62])
    lit = np.clip(nx * light[0] + ny * light[1] + nz * light[2], 0, 1)
    halfway = light + np.array([0, 0, 1])
    halfway /= np.linalg.norm(halfway)
    shine = np.clip(nx * halfway[0] + ny * halfway[1] + nz * halfway[2], 0, 1)
    pits = np.clip(soften(height, n / 60) - height, 0, 1) * 3.2
    body = np.asarray(base) * ((0.16 + 1.05 * lit) * (1 - np.clip(pits, 0, 0.75)))[..., None]
    if deep is not None:
        body = body + np.asarray(deep) * (scatter * (1 - lit) * (1 - pits.clip(0, 1)))[..., None]
    tint = np.array([1, 1, 1]) if leaf is None else np.asarray(leaf)
    return body + tint * (gloss * shine**42 + gloss * 0.22 * shine**7)[..., None]


def disc():
    n = TOKEN * FINE
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float32)
    x, y = (xx + 0.5) / n * 2 - 1, (yy + 0.5) / n * 2 - 1
    return n, x, y, np.hypot(x, y)


def bevel(d, at, width):
    return smooth(at, at - width, d)


def save_token(name, picture, d, hole=None, light=0.5):
    alpha = smooth(0.985, 0.972, d)
    if hole is not None:
        alpha = alpha * hole
    finish(picture * light, ART / f"token-{name}.webp", (TOKEN, TOKEN), alpha, quality=86)


def jade_token():
    """A bi disc: rows of raised grain around an open centre."""
    n, x, y, d = disc()
    grain = np.zeros_like(d)
    for ring, count in ((0.40, 13), (0.535, 18), (0.67, 23), (0.80, 27)):
        a = np.arctan2(y, x) * count / (2 * np.pi) + ring * 9
        off = (np.mod(a, 1) - 0.5) * 2 * np.pi * ring / count
        dot = np.hypot(off, d - ring) / 0.052
        grain = np.maximum(grain, np.sqrt(np.clip(1 - dot**2, 0, 1)))
    rims = np.maximum(bevel(np.abs(d - 0.92), 0.05, 0.03), bevel(np.abs(d - 0.275), 0.05, 0.03))
    height = 0.10 * bevel(d, 0.985, 0.05) + 0.055 * grain + 0.05 * rims
    veins = noise((n, n), n / 3, 41)
    stone = colour("#3f9470") + (colour("#a9d3b2") - colour("#3f9470")) * smooth(0.42, 0.95, veins)[..., None]
    picture = relief(soften(height / 0.25, FINE) * 0.25, stone, 0.65, 0.35, colour("#7fd0a4"))
    save_token("jade", picture, d, smooth(0.215, 0.228, d))


def river_token():
    """Blue and white porcelain painted with waves."""
    n, x, y, d = disc()
    step, tall = 0.36, 0.17
    waves = np.zeros_like(d)
    for row in range(-7, 8):
        cy = row * tall
        off = (row % 2) * step / 2
        cx = np.round((x - off) / step) * step + off
        r = np.hypot(x - cx, y - cy) / (step * 0.56)
        inside = (r < 1) & (y < cy + 0.02)
        lines = np.maximum.reduce([smooth(0.10, 0.05, np.abs(r - at)) for at in (0.93, 0.66, 0.40)])
        dot = smooth(0.2, 0.12, r)
        waves = np.where(inside, np.maximum(lines, dot), waves)
    face = bevel(d, 0.76, 0.01)
    border = smooth(0.012, 0.006, np.abs(d - 0.79)) + smooth(0.02, 0.012, np.abs(d - 0.935))
    a = np.arctan2(y, x) * 24 / (2 * np.pi)
    petals = smooth(0.055, 0.035, np.hypot((np.mod(a, 1) - 0.5) * 0.24, d - 0.862) * 0.8)
    ink = np.clip(waves * face + border + petals, 0, 1)
    pooled = 0.62 + 0.5 * noise((n, n), n / 14, 43)
    height = 0.12 * bevel(d, 0.985, 0.09) - 0.05 * bevel(d, 0.80, 0.10)
    glaze = over(np.broadcast_to(colour("#eef0ea"), (n, n, 3)), colour("#0b2f7d"), np.clip(1.15 * ink * pooled, 0, 1))
    save_token("river", relief(height, glaze * 0.86, 0.9), d, light=0.85)


def lotus_token():
    """Carved cinnabar lacquer: a lotus over a diaper ground."""
    n, x, y, d = disc()
    height = 0.10 * bevel(d, 0.985, 0.05)
    diaper = np.maximum(np.abs(np.sin((x + y) * 26)), np.abs(np.sin((x - y) * 26))) ** 8
    height = height + 0.016 * diaper * bevel(d, 0.82, 0.02) + 0.05 * bevel(np.abs(d - 0.90), 0.055, 0.03)

    def ring(count, reach, wide, turn, level):
        nonlocal height
        for k in range(count):
            a = turn + k * 2 * np.pi / count
            along, across = x * np.sin(a) - y * np.cos(a), x * np.cos(a) + y * np.sin(a)
            t = np.clip(along / reach, 0, 1)
            half = wide * np.sin(np.pi * t**0.75) ** 0.8 * (1 - 0.25 * t)
            inside = np.clip(1 - np.abs(across) / np.maximum(half, 1e-4), 0, 1) * (along > 0) * (along < reach)
            crease = 1 - 0.22 * smooth(0.018, 0.0, np.abs(across))
            petal = level + 0.055 * smooth(0, 0.45, inside) * crease + 0.03 * t
            height = np.where(inside > 0, petal, height)

    ring(8, 0.78, 0.245, np.pi / 8, 0.115)
    ring(8, 0.58, 0.20, 0, 0.145)
    ring(6, 0.38, 0.15, np.pi / 6, 0.175)
    height = np.where(d < 0.155, 0.225 + 0.02 * smooth(0.155, 0.12, d), height)
    for k in range(7):
        a, r = k * 2 * np.pi / 6, 0.0 if k == 6 else 0.088
        seed = np.hypot(x - r * np.cos(a), y - r * np.sin(a))
        height = height - 0.02 * smooth(0.026, 0.012, seed)
    picture = relief(soften(height / 0.3, FINE * 1.2) * 0.3, colour("#c43a26"), 0.55, 0.16, colour("#ff6a3c"))
    save_token("lotus", picture, d)


def coin_token():
    """Yours: a bronze cash coin with the game's name cast on it."""
    n, x, y, d = disc()
    square = np.maximum(np.abs(x), np.abs(y))
    letters = Image.new("L", (n, n), 0)
    pen = ImageDraw.Draw(letters)
    font = ImageFont.truetype("C:/Windows/Fonts/simkai.ttf", int(n * 0.27))
    for text, at in (("掼", (0.5, 0.195)), ("蛋", (0.5, 0.805))):
        pen.text((at[0] * n, at[1] * n), text, 255, font, anchor="mm", stroke_width=FINE)
    for side in (-1, 1):
        arc = np.hypot(x - side * 0.60, (y) * 0.62) / 0.15
        pen_mask = smooth(0.30, 0.16, np.abs(arc - 0.8))
        letters = Image.fromarray(np.maximum(np.asarray(letters), (pen_mask * 255).astype(np.uint8)))
    raised = soften(np.asarray(letters, np.float32) / 255, FINE * 0.8)
    rims = np.maximum(bevel(np.abs(d - 0.92), 0.06, 0.03), bevel(np.abs(square - 0.265), 0.045, 0.025))
    pitting = noise((n, n), n / 40, 47, 3)
    height = 0.10 * bevel(d, 0.985, 0.05) + 0.055 * np.maximum(raised, rims) + 0.012 * pitting
    age = smooth(0.42, 0.7, noise((n, n), n / 5, 48)) * (1 - np.maximum(raised, rims))
    metal = over(np.broadcast_to(colour("#c9913f"), (n, n, 3)), colour("#4d6b52"), age * 0.55)
    picture = relief(soften(height / 0.25, FINE * 0.7) * 0.25, metal * 0.85, 0.95, leaf=colour("#ffdf9e"))
    save_token("coin", picture, d, smooth(0.212, 0.226, square))


def moon_token():
    """Night-blue lapis: a silver crescent over a bank of cloud."""
    n, x, y, d = disc()
    crescent = smooth(0.46, 0.44, np.hypot(x + 0.02, y + 0.16)) * smooth(0.375, 0.395, np.hypot(x - 0.17, y + 0.25))
    cloud = np.zeros_like(d)
    for cx, cy, r in ((-0.44, 0.50, 0.19), (-0.17, 0.41, 0.24), (0.15, 0.47, 0.21), (0.43, 0.53, 0.16)):
        curl = np.hypot(x - cx, y - cy) / r
        lines = np.maximum(smooth(0.16, 0.08, np.abs(curl - 0.88)), smooth(0.14, 0.07, np.abs(curl - 0.48)))
        cloud = np.where(curl < 1, lines, cloud)
    stars = np.zeros_like(d)
    for sx, sy, r in ((0.30, -0.30, 0.055), (0.54, -0.04, 0.04), (-0.60, -0.08, 0.045), (0.12, -0.62, 0.035)):
        stars = np.maximum(stars, smooth(r, r * 0.6, np.hypot(x - sx, y - sy)))
    silver = np.maximum.reduce([crescent, cloud * bevel(d, 0.84, 0.02), stars, bevel(np.abs(d - 0.92), 0.045, 0.02)])
    flecks = smooth(0.70, 0.80, noise((n, n), n / 46, 51, 2)) * (1 - silver)
    stone = colour("#1c3f86") * (0.6 + 0.8 * noise((n, n), n / 4, 52))[..., None]
    stone = over(over(stone, colour("#c9a24e"), flecks * 0.6), colour("#d9dde0"), silver)
    height = 0.10 * bevel(d, 0.985, 0.05) + 0.05 * silver
    save_token("moon", relief(soften(height / 0.25, FINE) * 0.25, stone, 0.7), d)


def plum_token():
    """Carved amethyst: one plum blossom, its petals round and close."""
    n, x, y, d = disc()
    height = 0.10 * bevel(d, 0.985, 0.05) + 0.05 * bevel(np.abs(d - 0.91), 0.05, 0.03)
    bloom = np.zeros_like(d)
    for k in range(5):
        a = -np.pi / 2 + k * 2 * np.pi / 5
        r = np.hypot(x - 0.40 * np.cos(a), y - 0.40 * np.sin(a)) / 0.315
        petal = 0.05 + 0.075 * np.sqrt(np.clip(1 - r**2, 0, 1)) - 0.03 * smooth(0.7, 0.0, r)
        bloom = np.where(r < 1, np.maximum(bloom, petal), bloom)
    a = np.arctan2(y, x) * 15 / (2 * np.pi)
    stamen = smooth(0.012, 0.005, np.abs(np.mod(a, 1) - 0.5) * d * 0.42) * (d > 0.10) * (d < 0.30)
    beads = smooth(0.032, 0.018, np.hypot((np.mod(a, 1) - 0.5) * 0.126, d - 0.30))
    heart = np.maximum.reduce([stamen, beads, smooth(0.105, 0.085, d)])
    height = height + bloom + 0.035 * heart
    veins = noise((n, n), n / 3, 53)
    stone = colour("#7d4a86") + (colour("#c79ac0") - colour("#7d4a86")) * smooth(0.40, 0.9, veins)[..., None]
    stone = over(over(stone, colour("#eccbd8"), 0.75 * (bloom > 0)), colour("#d8a13f"), heart)
    save_token("plum", relief(soften(height / 0.3, FINE) * 0.3, stone, 0.6, 0.22, colour("#d58fb8")), d)


def bamboo_token():
    """Old bone, with green bamboo cut into it like a mahjong tile."""
    n, x, y, d = disc()
    stalks, leaves = np.zeros_like(d), np.zeros_like(d)
    for at, lean, wide, low, high in ((-0.26, 0.05, 0.085, -0.70, 0.70), (0.04, -0.04, 0.10, -0.80, 0.80), (0.33, 0.06, 0.07, -0.60, 0.66)):
        across = np.abs(x - at - lean * y)
        joint = np.mod(y + at, 0.36) / 0.36
        swell = wide * (1 + 0.16 * smooth(0.10, 0.0, np.minimum(joint, 1 - joint)))
        node = smooth(0.025, 0.045, np.minimum(joint, 1 - joint))
        stalks = np.maximum(stalks, smooth(swell, swell - 0.02, across) * node * (y > low) * (y < high))
    for lx, ly, turn, reach in ((0.20, -0.40, 0.5, 0.40), (0.20, -0.40, 1.15, 0.32), (-0.34, -0.10, 2.5, 0.36), (-0.34, -0.10, 1.85, 0.30), (0.42, 0.18, 0.75, 0.32)):
        along = (x - lx) * np.cos(turn) + (y - ly) * np.sin(turn)
        across = -(x - lx) * np.sin(turn) + (y - ly) * np.cos(turn)
        t = np.clip(along / reach, 0, 1)
        half = 0.062 * np.sin(np.pi * t**0.7)
        leaves = np.maximum(leaves, smooth(0.0, 0.014, half - np.abs(across)) * (along > 0) * (along < reach))
    face = bevel(d, 0.80, 0.02)
    cut = np.maximum(stalks, leaves) * face
    border = smooth(0.022, 0.012, np.abs(d - 0.86))
    grain = 0.5 + 0.5 * np.sin((x + 0.25 * noise((n, n), n / 3, 54)) * 70)
    bone = colour("#e6d3a8") * (0.86 + 0.10 * grain + 0.10 * noise((n, n), n / 6, 55))[..., None]
    green = over(np.broadcast_to(colour("#1f6b3f"), (n, n, 3)), colour("#3f9150"), leaves)
    paint = over(over(bone, green, cut), colour("#9c2b20"), border)
    height = 0.11 * bevel(d, 0.985, 0.09) - 0.035 * np.maximum(cut, border)
    save_token("bamboo", relief(soften(height / 0.25 + 0.2, FINE) * 0.25, paint, 0.55), d, light=0.7)


def koi_token():
    """Black lacquer with a pair of gold and vermilion carp circling."""
    n, x, y, d = disc()
    fish, scales, red = (np.zeros_like(d) for _ in range(3))
    for turn in (0.0, np.pi):
        a = np.mod(np.arctan2(y, x) + turn + 0.35, 2 * np.pi)
        t = a / 2.35
        off = d - 0.50 - 0.035 * np.sin(a * 2.6)
        body = 0.175 * np.sin(np.pi * np.clip(t, 0, 0.86) ** 0.72) ** 0.75
        tail = 0.20 * smooth(0.80, 1.06, t) * (1 - 0.55 * smooth(0.09, 0.0, np.abs(off)) * smooth(0.92, 1.1, t))
        half = np.where(t < 0.82, body, np.maximum(body * (t < 0.9), 0.035 + tail)) * (t < 1.1)
        shape = smooth(0.0, 0.018, half - np.abs(off))
        fins = smooth(0.0, 0.015, 0.075 - np.abs(np.abs(off) - 0.19) - 0.5 * np.abs(t - 0.36)) * (t < 0.6)
        fish = np.maximum.reduce([fish, shape, fins])
        u, v = a * 9, off * 17
        row = np.mod(np.hypot(np.mod(u + 0.5 * np.mod(np.floor(v), 2), 1) - 0.1, np.mod(v, 1) - 0.5), 1)
        scales = np.maximum(scales, shape * smooth(0.10, 0.04, np.abs(row - 0.55)) * (t > 0.24) * (t < 0.8))
        patch = smooth(0.50, 0.56, noise((n, n), n / 6, 57 + int(turn)))
        red = np.maximum(red, shape * patch)
        eye = smooth(0.026, 0.016, np.hypot((t - 0.12) * 1.1, np.abs(off) - 0.055))
        fish = fish * (1 - eye)
    rim = bevel(np.abs(d - 0.92), 0.045, 0.02)
    ripples = smooth(0.10, 0.03, np.abs(np.mod(d * 11, 1) - 0.5)) * bevel(d, 0.84, 0.02) * (1 - fish)
    gold = np.maximum(fish, rim)
    lacquer = np.broadcast_to(colour("#15100f"), (n, n, 3))
    paint = over(over(over(lacquer, colour("#5a4a34"), ripples * 0.5), colour("#dca545"), gold), colour("#cf3d22"), red * 0.9)
    height = 0.10 * bevel(d, 0.985, 0.05) + 0.05 * gold - 0.018 * scales
    save_token("koi", relief(soften(height / 0.25, FINE * 0.8) * 0.25, paint, 0.85, leaf=colour("#ffe3b0")), d, light=0.62)


def icons():
    """The app's icon: your coin on cinnabar, with room for a round crop."""
    size = 512
    yy, xx = np.mgrid[0:size, 0:size] / size - 0.5
    pool = np.exp(-((xx**2 + (yy + 0.12) ** 2) / 0.16))
    ground = colour("#7c1a14") * (0.35 + 0.95 * pool)[..., None]
    pixels = np.where(ground < 0.0031308, ground * 12.92, 1.055 * np.maximum(ground, 1e-9) ** (1 / 2.4) - 0.055)
    icon = Image.fromarray((np.clip(pixels, 0, 1) * 255).astype(np.uint8))
    coin = Image.open(ART / "token-coin.webp").resize((340, 340), Image.LANCZOS)
    shadow = Image.new("L", (size, size), 0)
    shadow.paste(coin.getchannel("A").point(lambda a: a * 0.6), (86, 98))
    icon.paste((20, 4, 3), (0, 0), shadow.filter(ImageFilter.GaussianBlur(14)))
    icon.paste(coin, (86, 86), coin)
    for side in (192, 512):
        icon.resize((side, side), Image.LANCZOS).quantize(128).save(ART / f"icon-{side}.png", optimize=True)


PAINT = {
    "wall": lambda: (
        wall("wide", (2000, 1250), (1000, 500), 440, [(300, 330, 92), (1700, 330, 92), (78, 560, 58), (1922, 560, 58)]),
        wall("tall", (900, 1500), (450, 520), 350, [(118, 150, 64), (782, 150, 64)]),
    ),
    "floor": floor,
    "tokens": lambda: (
        jade_token(), river_token(), lotus_token(), coin_token(),
        moon_token(), plum_token(), bamboo_token(), koi_token(),
    ),
    "icons": icons,
}
for part in [a for a in sys.argv[1:] if a in PAINT] or PAINT:
    PAINT[part]()
