"""Models the things players send each other, then renders them to dist/art.

    python tools/render-props.py              every prop
    python tools/render-props.py egg tomato   only those
    python tools/render-props.py --draft      a quick look, rougher edges

Each prop is a solid described by distance functions, lit by one warm lamp and
a cool sky, and seen without perspective. Needs numpy and Pillow.
"""

import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image

ART = Path(__file__).resolve().parent.parent / "dist" / "art"
SIZE = 208
SCALE = 1 if "--draft" in sys.argv else 2
LAMP = np.array([-0.48, 0.66, 0.58]) / np.linalg.norm([-0.48, 0.66, 0.58])
WARM, SKY, FLOOR = np.array([1.0, 0.93, 0.80]), np.array([0.62, 0.74, 0.92]), np.array([0.34, 0.20, 0.13])


def colour(hexed):
    c = np.array([int(hexed[i : i + 2], 16) for i in (1, 3, 5)]) / 255
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# ---------- Shapes: distance from each point to a surface ----------


def at(p, x=0.0, y=0.0, z=0.0):
    """The points as seen from (x, y, z), which may differ for every point."""
    return p - np.stack(np.broadcast_arrays(x, y, z, p[:, 0])[:3], 1)


def turn(p, axis, degrees):
    a = np.radians(degrees)
    c, s = np.cos(a), np.sin(a)
    i, j = [(1, 2), (2, 0), (0, 1)]["xyz".index(axis)]
    q = p.copy()
    q[:, i], q[:, j] = c * p[:, i] + s * p[:, j], -s * p[:, i] + c * p[:, j]
    return q


def length(p):
    return np.sqrt((p * p).sum(1))


def ellipsoid(p, rx, ry, rz):
    r = np.array([rx, ry, rz])
    near = length(p / r)
    return near * (near - 1) / np.maximum(length(p / r**2), 1e-6)


def capsule(p, a, b, ra, rb=None):
    a, b = np.array(a, float), np.array(b, float)
    along = np.clip(((p - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1)
    return length(p - a - along[:, None] * (b - a)) - (ra + ((rb if rb is not None else ra) - ra) * along)


def path(p, points, radii):
    d = capsule(p, points[0], points[1], radii[0], radii[1])
    for i in range(1, len(points) - 1):
        d = blend(d, capsule(p, points[i], points[i + 1], radii[i], radii[i + 1]), 0.05)
    return d


def box(p, x, y, z, r):
    q = np.abs(p) - np.array([x - r, y - r, z - r])
    return length(np.maximum(q, 0)) + np.minimum(q.max(1), 0) - r


def ring(p, radius, thick):
    """A torus lying flat around the upright axis."""
    return np.hypot(np.hypot(p[:, 0], p[:, 2]) - radius, p[:, 1]) - thick


def tub(p, low, high, half, r=0.02):
    """An upright solid whose radius runs from low to high."""
    radius = low + (high - low) * np.clip((p[:, 1] + half) / (2 * half), 0, 1)
    qx, qy = np.hypot(p[:, 0], p[:, 2]) - radius + r, np.abs(p[:, 1]) - half + r
    return np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r


def blend(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


def around(p):
    return np.arctan2(p[:, 2], p[:, 0])


def grain(p, scale, seed):
    """Smooth noise from a few crossing waves."""
    rng = np.random.default_rng(seed)
    total = np.zeros(len(p))
    for _ in range(9):
        direction = rng.normal(size=3)
        total += np.sin(p @ (direction / np.linalg.norm(direction)) * scale * rng.uniform(0.6, 1.7) + rng.uniform(0, 6.28))
    return total / 9


# ---------- Rendering ----------


class Part:
    """A shape and how it takes the light. paint(points) may vary its colour."""

    def __init__(self, shape, paint, gloss=0.4, tight=60, metal=0.0, glow=0.0, clear=0.0):
        self.shape, self.paint = shape, paint if callable(paint) else lambda p: np.tile(paint, (len(p), 1))
        self.gloss, self.tight, self.metal, self.glow, self.clear = gloss, tight, metal, glow, clear


def nearest(parts, p):
    return np.min([part.shape(p) for part in parts], axis=0)


def travel(parts, start, direction, limit, steps, care):
    along = np.zeros(len(start))
    live = np.arange(len(start))
    hit = np.zeros(len(start), bool)
    closest = np.full(len(start), 9.0)
    for _ in range(steps):
        d = nearest(parts, start[live] + direction * along[live, None])
        closest[live] = np.minimum(closest[live], d / np.maximum(along[live], 0.02) * 9)
        touching = d < 0.0016
        hit[live[touching]] = True
        along[live] += np.maximum(d, 0.0012) * care
        live = live[~touching & (along[live] < limit)]
        if not len(live):
            break
    return along, hit, closest


def surroundings(r):
    """What a polished surface reflects: a dim room and one soft window."""
    up = r[:, 1:2] * 0.5 + 0.5
    room = FLOOR * 0.5 * (1 - up) + SKY * 0.55 * up
    window = smooth(0.80, 0.93, r @ LAMP)[:, None]
    return room + WARM * window * 2.6


def shade(parts, p, eye):
    e = 0.002
    normal = np.stack([nearest(parts, p + e * a) - nearest(parts, p - e * a) for a in np.eye(3)], 1)
    normal /= np.maximum(np.linalg.norm(normal, axis=1, keepdims=True), 1e-9)
    owner = np.argmin([part.shape(p) for part in parts], axis=0)
    base, traits = np.zeros((len(p), 3)), np.zeros((len(p), 5))
    for i, part in enumerate(parts):
        mine = owner == i
        if mine.any():
            base[mine] = part.paint(p[mine])
            traits[mine] = part.gloss, part.tight, part.metal, part.glow, part.clear
    gloss, tight, metal, glow, clear = traits.T
    _, _, clearance = travel(parts, p + normal * 0.012, LAMP, 1.6, 40, 0.9)
    shadow = smooth(0, 1, np.clip(clearance, 0, 1))
    open_air = np.ones(len(p))
    for reach in (0.04, 0.1, 0.22):
        open_air -= np.clip(reach - nearest(parts, p + normal * reach), 0, 1) * 0.16 / reach * 1.1
    open_air = np.clip(open_air, 0.12, 1)
    facing = normal @ LAMP
    lit = np.clip(facing, 0, 1) * shadow
    soft = np.clip((facing + 0.55) / 1.55, 0, 1) * (1 - lit)
    up = (normal[:, 1] * 0.5 + 0.5)[:, None]
    ambient = (FLOOR * (1 - up) + SKY * up) * open_air[:, None]
    matte = base * (WARM * (lit * 2.35)[:, None] + ambient * 0.62 + (glow * soft)[:, None])
    toward = -eye
    halfway = (LAMP + toward) / np.linalg.norm(LAMP + toward)
    shine = np.clip(normal @ halfway, 0, 1) ** tight * gloss * (0.25 + 0.75 * shadow)
    slant = 1 - np.clip(normal @ toward, 0, 1)
    edge = slant**4
    bounce = eye - 2 * (normal @ eye)[:, None] * normal
    mirror = surroundings(bounce) * open_air[:, None]
    polished = base * mirror * 1.5 + base * 0.12
    picture = matte * (1 - metal)[:, None] + polished * metal[:, None]
    picture += mirror * (edge * gloss * 0.7)[:, None] + WARM * (shine * 1.7)[:, None]
    alpha = 1 - clear * (1 - np.clip(0.26 + slant**1.6 + shine * 1.6 + 0.3 * lit, 0, 1))
    return picture, alpha


def render(name, parts, pitch=0.0, span=1.08, care=0.8, light=0.62):
    n = SIZE * SCALE
    yy, xx = np.mgrid[0:n, 0:n]
    x, y = ((xx + 0.5) / n * 2 - 1) * span, (1 - (yy + 0.5) / n * 2) * span
    a = np.radians(pitch)
    eye = np.array([0, -np.sin(a), -np.cos(a)])
    raised = np.array([0, np.cos(a), -np.sin(a)])
    start = x.reshape(-1, 1) * np.array([1.0, 0, 0]) + y.reshape(-1, 1) * raised - eye * 2
    along, hit, _ = travel(parts, start, eye, 4.2, 150, care)
    picture, alpha = np.zeros((n * n, 3)), np.zeros(n * n)
    picture[hit], alpha[hit] = shade(parts, start[hit] + eye * along[hit, None], eye)
    save(name, picture.reshape(n, n, 3) * light, alpha.reshape(n, n))


def save(name, linear, alpha):
    c = np.maximum(linear, 0)
    c = np.clip(c * (2.51 * c + 0.03) / (c * (2.43 * c + 0.59) + 0.14), 0, 1)
    c = np.where(c < 0.0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - 0.055)
    # Colour is averaged by how solid each pixel is, so edges keep no dark rim.
    n = SIZE
    weight = alpha.reshape(n, SCALE, n, SCALE)
    cover = weight.mean((1, 3))
    mixed = (c.reshape(n, SCALE, n, SCALE, 3) * weight[..., None]).sum((1, 3))
    mixed /= np.maximum(weight.sum((1, 3)), 1e-6)[..., None]
    pixels = (np.clip(np.dstack([mixed, cover]), 0, 1) * 255 + 0.5).astype(np.uint8)
    target = ART / f"prop-{name}.webp"
    Image.fromarray(pixels).save(target, quality=88, method=6)
    print(target.name, f"{target.stat().st_size / 1024:.0f} KB", flush=True)


# ---------- Eggs ----------

SHELL, YOLK, WHITE = colour("#e9b98c"), colour("#f79a12"), colour("#f3efe2")


def egg_shape(p, grow=1.0):
    narrow = 1 - 0.17 * p[:, 1] / 0.86
    q = p / np.stack([0.67 * narrow, np.full(len(p), 0.88), 0.67 * narrow], 1) / grow
    return (length(q) - 1) * 0.6 * grow


def speckled(p):
    spots = smooth(0.42, 0.55, grain(p, 42, 5)) * 0.5 + smooth(0.25, 0.6, grain(p, 11, 6)) * 0.16
    return SHELL * (1 - spots[:, None]) + colour("#9a5b34") * spots[:, None]


def egg():
    render("egg", [Part(lambda p: egg_shape(turn(p, "z", -14)), speckled, 0.32, 26, glow=0.18)])


def puddle(p, lobes, depth, k=0.16):
    d = None
    for x, y, r in lobes:
        lobe = ellipsoid(at(p, x, y), r, r, depth * (0.6 + 0.6 * r))
        d = lobe if d is None else blend(d, lobe, k)
    return d


def shard(p, x, y, z, tip, spin, size, seed):
    """A curved piece of shell with a broken edge."""
    q = turn(turn(at(p, x, y, z), "z", spin), "x", tip) / size
    bowl = np.abs(length(q * np.array([1, 0.9, 1])) - 1) - 0.055
    jag = 0.09 * np.sin(around(turn(q, "x", 90)) * 7 + seed) + 0.05 * np.sin(around(turn(q, "x", 90)) * 13 + seed * 2)
    return np.maximum(bowl, q[:, 2] + 0.12 + jag) * size * 0.8


def egg_splat():
    lobes = [(0, 0.12, 0.52), (-0.42, 0.2, 0.33), (0.43, 0.27, 0.32), (0.2, 0.56, 0.27), (-0.25, 0.58, 0.24),
             (0.45, -0.18, 0.29), (-0.42, -0.2, 0.3), (0.02, -0.35, 0.3), (0.76, 0.02, 0.13), (-0.78, 0.0, 0.12),
             (0.62, 0.62, 0.1), (-0.62, 0.62, 0.09)]
    drips = [((-0.36, -0.2), (-0.38, -0.72), 0.1, 0.085), ((0.06, -0.3), (0.07, -0.93), 0.12, 0.1), ((0.44, -0.2), (0.45, -0.58), 0.1, 0.075)]

    def white(p):
        d = puddle(p, lobes, 0.2)
        flat = p * np.array([1, 1, 1.5])
        for (ax, ay), (bx, by), ra, rb in drips:
            d = blend(d, capsule(flat, (ax, ay, 0.02), (bx, by, 0.02), ra, rb) * 0.7, 0.12)
        return d

    render("egg-splat", [
        Part(white, WHITE, 0.75, 70, glow=0.34),
        Part(lambda p: ellipsoid(at(p, -0.02, 0.1, 0.2), 0.32, 0.31, 0.23), YOLK, 1.0, 90, glow=0.42),
        Part(lambda p: shard(p, 0.5, 0.42, 0.24, -58, -40, 0.32, 1), speckled, 0.25, 22, glow=0.15),
        Part(lambda p: shard(p, -0.5, 0.46, 0.2, -52, 48, 0.25, 4), speckled, 0.25, 22, glow=0.15),
        Part(lambda p: shard(p, 0.42, -0.3, 0.16, 50, 40, 0.19, 2), speckled, 0.25, 22, glow=0.15),
    ], care=0.7)


# ---------- Tomatoes ----------

RIPE, FLESH, STEM = colour("#d42a16"), colour("#e23a1c"), colour("#4f8a2b")


def tomato_shape(p):
    out = np.hypot(p[:, 0], p[:, 2])
    lobes = 1 + 0.045 * np.cos(around(p) * 5 + 0.6) * smooth(0.05, 0.6, out)
    dip = 0.2 * np.exp(-((out / 0.24) ** 2)) * (p[:, 1] > 0)
    return ellipsoid(at(p, 0, -dip) / lobes[:, None], 0.88, 0.74, 0.88) * 0.8


def crown(p):
    q = at(p, 0, 0.6, 0)
    out, a = np.hypot(q[:, 0], q[:, 2]), around(q)
    leaf = np.abs(np.mod(a / (2 * np.pi) * 6, 1) - 0.5) * 2
    width = 0.55 * smooth(0, 1, leaf) ** 1.6 + 0.07
    height = 0.05 + 0.1 * smooth(0.05, 0.45, out) - 0.42 * np.clip(out - 0.3, 0, 1) ** 1.4
    return np.maximum(np.abs(q[:, 1] - height) - 0.022, out - width) * 0.45


def tomato():
    render("tomato", [
        Part(tomato_shape, lambda p: RIPE + (colour("#ec6a22") - RIPE) * smooth(0.3, 0.72, p[:, 1])[:, None] * 0.45, 0.95, 80, glow=0.3),
        Part(crown, STEM, 0.25, 20, glow=0.3),
        Part(lambda p: path(p, [(0, 0.55, 0), (0.02, 0.75, 0.02), (0.12, 0.9, 0.04)], [0.06, 0.045, 0.055]), STEM, 0.2, 16, glow=0.2),
    ], pitch=32, care=0.65)


def tomato_splat():
    rng = np.random.default_rng(12)
    lobes = [(0, 0.05, 0.5)]
    for i in range(11):
        a, reach = i / 11 * 6.283 + rng.uniform(-0.2, 0.2), rng.uniform(0.4, 0.62)
        lobes.append((np.cos(a) * reach, np.sin(a) * reach + 0.08, rng.uniform(0.15, 0.27)))
    for i in range(9):
        a, reach = rng.uniform(0, 6.283), rng.uniform(0.8, 0.96)
        lobes.append((np.cos(a) * reach, np.sin(a) * reach, rng.uniform(0.045, 0.085)))
    seeds = [(rng.uniform(-0.4, 0.4), rng.uniform(-0.3, 0.45), rng.uniform(0, 180)) for _ in range(15)]

    def pulp(p):
        d = blend(puddle(p, lobes, 0.24, 0.1), capsule(p * np.array([1, 1, 1.6]), (-0.2, -0.3, 0), (-0.22, -0.88, 0), 0.1, 0.085) * 0.65, 0.1)
        return blend(d, capsule(p * np.array([1, 1, 1.6]), (0.25, -0.3, 0), (0.27, -0.7, 0), 0.09, 0.07) * 0.65, 0.1) + 0.02 * grain(p, 9, 3)

    def pips(p):
        return np.min([ellipsoid(turn(at(p, x, y, 0.2), "z", a), 0.062, 0.036, 0.09) for x, y, a in seeds], axis=0)

    render("tomato-splat", [
        Part(pulp, lambda p: FLESH * (0.75 + 0.45 * smooth(-0.5, 0.5, grain(p, 7, 9)))[:, None], 1.0, 70, glow=0.34),
        Part(pips, colour("#f3cf75"), 0.9, 60, glow=0.4),
        Part(lambda p: shard(p, 0.42, 0.4, 0.26, -60, -42, 0.3, 3), RIPE * 0.62, 0.9, 70, glow=0.1),
        Part(lambda p: shard(p, -0.5, -0.12, 0.24, 58, -62, 0.24, 5), RIPE * 0.62, 0.9, 70, glow=0.1),
    ], care=0.65)


# ---------- Flowers ----------

ROSE, BLUSH, LEAF = colour("#d21f3c"), colour("#f2788f"), colour("#3d7a3a")


def rose_petals(p):
    """0 deep between petals, 1 along each petal's lip, for a rose facing +z."""
    out, a = np.arctan2(np.hypot(p[:, 0], p[:, 1]), p[:, 2]), np.arctan2(p[:, 1], p[:, 0])
    s = out * 3.1 + a / (2 * np.pi)
    turnings = np.floor(s)
    s = s + 0.2 * np.abs(np.sin(a * 1.5 + turnings * 1.9)) - 0.1
    return np.mod(s, 1), out


def rose_shape(p, size):
    lip, out = rose_petals(p)
    lift = np.where(lip < 0.86, (lip / 0.86) ** 1.7, (1 - lip) / 0.14)
    cup = 0.1 * np.exp(-((out / 0.24) ** 2))
    return (length(p * np.array([1, 1, 1.12])) - size * (0.84 + 0.25 * lift - cup)) * 0.42


def rose_paint(p):
    lip, _ = rose_petals(p)
    edge = smooth(0.35, 0.92, lip)[:, None]
    return ROSE * 0.72 * (1 - edge) + (ROSE * 0.72 + BLUSH * 0.28) * edge


def leaf_shape(p, x, y, z, lean, out):
    q = turn(turn(at(p, x, y, z), "z", lean), "x", out)
    fold = np.abs(q[:, 0]) * 0.35
    q = np.stack([q[:, 0], q[:, 1], q[:, 2] - fold], 1)
    width = 0.15 * np.clip(1 - np.abs(q[:, 1] / 0.3) ** 1.6, 0.05, 1)
    return np.maximum(ellipsoid(q, 0.17, 0.31, 0.03), np.abs(q[:, 0]) - width) * 0.6


def flowers():
    blooms = [(0, 0.34, 0.42, 0.3, 8, 0), (-0.42, 0.3, 0.2, 0.27, 18, -34), (0.43, 0.28, 0.2, 0.27, 14, 34),
              (-0.2, 0.68, 0.12, 0.25, -26, -14), (0.24, 0.68, 0.12, 0.25, -26, 16), (-0.17, 0.03, 0.42, 0.23, 36, -14), (0.22, 0.02, 0.42, 0.23, 36, 16)]

    def seat(p, bloom):
        x, y, z, size, tip, side = bloom
        return turn(turn(at(p, x, y, z), "y", side), "x", tip)

    def roses(p):
        return np.min([rose_shape(seat(p, b), b[3]) for b in blooms], axis=0)

    def rose_colours(p):
        own = np.argmin([rose_shape(seat(p, b), b[3]) for b in blooms], axis=0)
        out = np.zeros((len(p), 3))
        for i, bloom in enumerate(blooms):
            mine = own == i
            out[mine] = rose_paint(seat(p[mine], bloom))
        return out

    leaves = [(-0.74, 0.42, 0.0, 62, 10), (0.75, 0.42, 0.0, -62, 10), (-0.5, 0.82, -0.05, 32, 0), (0.54, 0.82, -0.05, -32, 0), (0.02, 0.95, -0.1, 0, 0), (-0.62, 0.02, 0.1, 100, 10), (0.64, 0.02, 0.1, -100, 10)]

    def foliage(p):
        return np.min([leaf_shape(p, *leaf) for leaf in leaves], axis=0)

    def paper(p):
        q = at(p, 0, -0.42, 0.04)
        rise = np.clip((q[:, 1] + 0.55) / 1.1, 0, 1)
        pleat = 0.05 * rise * np.abs(np.sin(around(q) * 6))
        radius = 0.1 + 0.48 * rise**0.85 + pleat
        frill = 0.45 + 0.06 * np.sin(around(q) * 5 + 1)
        return np.maximum(np.abs(np.hypot(q[:, 0], q[:, 2]) - radius) - 0.018, np.abs(q[:, 1] + 0.05) - frill) * 0.5

    def ribbon(p):
        q = at(p, 0, -0.62, 0.04)
        band = tub(q, 0.235, 0.315, 0.055, 0.015)
        loops = np.min([np.abs(ellipsoid(turn(at(p, side * 0.19, -0.6, 0.36), "z", side * 14), 0.19, 0.095, 0.08)) - 0.02 for side in (-1, 1)], axis=0)
        knot = ellipsoid(at(p, 0, -0.61, 0.38), 0.075, 0.07, 0.06)
        tails = np.min([box(turn(at(p, side * 0.11, -0.8, 0.33), "z", side * 20), 0.05, 0.17, 0.014, 0.01) for side in (-1, 1)], axis=0)
        return np.min([band, loops, knot, tails], axis=0) * 0.8

    render("flowers", [
        Part(roses, rose_colours, 0.22, 16, glow=0.4),
        Part(foliage, LEAF, 0.35, 24, glow=0.25),
        Part(paper, colour("#f0dfc0"), 0.12, 10, glow=0.3),
        Part(ribbon, colour("#d9a441"), 0.8, 40, glow=0.25),
    ], pitch=8, span=1.2, care=0.75)


def petal():
    def blade(p):
        q = at(p, 0, 0, -0.35 * (p[:, 0] ** 2 + 0.7 * p[:, 1] ** 2) + 0.12)
        notch = 0.09 * np.exp(-((p[:, 0] / 0.16) ** 2)) * (p[:, 1] > 0)
        width = 0.68 * np.sqrt(np.clip(1 - ((p[:, 1] - 0.1) / 0.92) ** 2, 0.001, 1)) * smooth(-1.6, 0.1, p[:, 1])
        return np.max([np.abs(q[:, 2]) - 0.035, np.abs(p[:, 0]) - width, p[:, 1] - 0.88 + notch, -0.86 - p[:, 1]], axis=0) * 0.45

    render("petal", [Part(blade, lambda p: ROSE + (BLUSH - ROSE) * smooth(-0.6, 0.9, p[:, 1])[:, None] * 0.6, 0.3, 20, glow=0.5)], pitch=14)


# ---------- A golden thumbs up ----------

GOLD, CINNABAR = colour("#ffb638"), colour("#a51d17")


def thumb():
    tilt = lambda p: turn(at(p, 0.06, -0.06), "y", 16)

    def hand(p):
        q = tilt(p)
        palm = box(at(q, -0.02, -0.2, -0.02), 0.34, 0.42, 0.24, 0.17)
        d = blend(palm, path(q, [(-0.16, -0.05, 0.1), (-0.2, 0.32, 0.08), (-0.06, 0.62, 0.04), (0.0, 0.84, -0.02)], [0.2, 0.185, 0.155, 0.13]), 0.16)
        for i, y in enumerate((0.09, -0.13, -0.345, -0.54)):
            reach = (0.45, 0.48, 0.45, 0.38)[i]
            finger = path(q, [(reach - 0.06, y, -0.06), (reach, y, 0.17), (0.08, y - 0.01, 0.3)], [0.115, 0.12, 0.112])
            d = blend(d, finger, 0.028)
        return d * 0.9

    def sleeve(p):
        q = turn(at(tilt(p), -0.6, -0.26, -0.02), "z", 90)
        return tub(q, 0.36, 0.31, 0.2, 0.06)

    def trim(p):
        q = turn(at(tilt(p), -0.4, -0.26, -0.02), "z", 90)
        return ring(q * np.array([1, 1, 1]), 0.315, 0.05)

    render("thumb", [Part(hand, GOLD, 0.9, 50, metal=0.62, glow=0.35), Part(sleeve, CINNABAR, 0.5, 30, glow=0.2), Part(trim, GOLD, 0.9, 50, metal=0.8)], pitch=6)


# ---------- Tea ----------

CLAY, PORCELAIN, TEA = colour("#a6502c"), colour("#eceade"), colour("#b8620f")


def teapot():
    def body(p):
        d = ellipsoid(at(p, 0.06, -0.1), 0.6, 0.5, 0.6)
        d = blend(d, path(p, [(-0.42, -0.16, 0), (-0.72, 0.02, 0), (-0.95, 0.3, 0)], [0.17, 0.11, 0.075]), 0.1)
        d = np.maximum(d, -capsule(p, (-0.93, 0.27, 0), (-1.0, 0.42, 0), 0.045, 0.05))
        return np.maximum(d, -0.56 - p[:, 1])

    def handle(p):
        q = turn(at(p, 0.68, -0.05), "x", 90) * np.array([1, 1, 0.86])
        return ring(q, 0.27, 0.062) * 0.85

    def lid(p):
        dome = np.maximum(ellipsoid(at(p, 0.06, 0.3), 0.37, 0.17, 0.37), 0.31 - p[:, 1])
        return np.minimum(dome, ellipsoid(at(p, 0.06, 0.54), 0.1, 0.09, 0.1))

    def bands(p):
        q = at(p, 0.06, 0)
        return np.minimum(ring(at(q, 0, 0.31), 0.375, 0.026), ring(at(q, 0, -0.52), 0.33, 0.035))

    clay = lambda p: CLAY * (0.94 + 0.16 * grain(p, 60, 2))[:, None]
    render("teapot", [Part(body, clay, 0.5, 24, glow=0.22), Part(handle, clay, 0.5, 24, glow=0.2), Part(lid, clay, 0.5, 24, glow=0.2), Part(bands, GOLD, 0.9, 50, metal=0.75)], pitch=16)


def teacup():
    def bowl(p):
        out = np.hypot(p[:, 0], p[:, 2])
        rise = np.clip((p[:, 1] + 0.42) / 0.84, 0, 1)
        radius = 0.36 + 0.42 * rise**0.6
        wall = np.maximum(np.abs(out - radius) - 0.032, np.abs(p[:, 1]) - 0.42)
        base = np.maximum(out - 0.36, np.abs(p[:, 1] + 0.4) - 0.05)
        return np.min([wall, base, tub(at(p, 0, -0.48), 0.27, 0.29, 0.07)], axis=0) * 0.7

    def glaze(p):
        out, a = np.hypot(p[:, 0], p[:, 2]), around(p)
        wave = 0.05 * np.sin(a * 7)
        lines = np.maximum(1 - np.abs(p[:, 1] - 0.27) / 0.022, 1 - np.abs(p[:, 1] + 0.02 - wave) / 0.03).clip(0, 1)
        lines = np.maximum(lines, (1 - np.abs(p[:, 1] + 0.12 + wave) / 0.02).clip(0, 1)) * (out > 0.4)
        return PORCELAIN + (colour("#21508f") - PORCELAIN) * smooth(0.1, 0.6, lines)[:, None]

    render("teacup", [
        Part(bowl, glaze, 0.9, 70, glow=0.3),
        Part(lambda p: tub(at(p, 0, 0.2), 0.68, 0.7, 0.03), TEA, 1.0, 90, glow=0.35),
        Part(lambda p: ring(at(p, 0, 0.42), 0.78, 0.036), GOLD, 0.9, 50, metal=0.7),
    ], pitch=36)


# ---------- Water ----------

WATER, WOOD = colour("#7fd0f5"), colour("#b3743b")


def pail():
    def staves(p):
        a = around(p) / (2 * np.pi) * 14
        gap = 0.022 * smooth(0.42, 0.5, np.abs(np.mod(a, 1) - 0.5))
        out = np.hypot(p[:, 0], p[:, 2])
        rise = np.clip((p[:, 1] + 0.62) / 1.24, 0, 1)
        radius = 0.5 + 0.2 * rise - gap
        wall = np.maximum(np.abs(out - radius) - 0.045, np.abs(p[:, 1]) - 0.62)
        return np.minimum(wall, np.maximum(out - 0.5, np.abs(p[:, 1] + 0.56) - 0.05)) * 0.8

    def planks(p):
        board = np.floor(around(p) / (2 * np.pi) * 14)
        tone = 0.85 + 0.3 * np.mod(np.sin(board * 12.9) * 43.7, 1) + 0.12 * np.sin(p[:, 0] * 60 + p[:, 1] * 6 + 9 * grain(p, 5, 7))
        return WOOD * tone[:, None]

    def hoops(p):
        return np.minimum(tub(at(p, 0, 0.36), 0.697, 0.72, 0.05, 0.012), tub(at(p, 0, -0.34), 0.583, 0.606, 0.05, 0.012))

    def surface(p):
        swell = 0.035 * np.sin(p[:, 0] * 9 + 1) * np.cos(p[:, 2] * 8)
        return tub(at(p, 0, 0.48 + swell), 0.62, 0.64, 0.04) * 0.8

    # The hoops stand proud of the staves, so the staves are cut back under them.
    render("pail", [Part(staves, planks, 0.3, 18, glow=0.2), Part(hoops, GOLD, 0.9, 50, metal=0.75), Part(surface, WATER, 1.0, 80, glow=0.4)], pitch=30)


def splash():
    rng = np.random.default_rng(21)
    arms = []
    for i in range(17):
        a, reach = i / 17 * 6.283 + rng.uniform(-0.15, 0.15), rng.uniform(0.6, 0.9)
        arms.append((np.cos(a), np.sin(a), reach, rng.uniform(0.022, 0.045)))
    loose = [(np.cos(a) * r, np.sin(a) * r, s) for a, r, s in zip(rng.uniform(0, 6.28, 22), rng.uniform(0.7, 1.0, 22), rng.uniform(0.018, 0.05, 22))]

    def sheet(p):
        a = np.arctan2(p[:, 1], p[:, 0])
        out = np.hypot(p[:, 0], p[:, 1])
        rim = 0.5 + 0.05 * np.sin(a * 5 + 1) + 0.03 * np.sin(a * 11)
        cup = 0.32 * (out / 0.5) ** 2 + 0.03 * np.sin(a * 9 + out * 9)
        d = np.maximum(np.abs(p[:, 2] - cup) - 0.035, out - rim) * 0.5
        d = blend(d, np.hypot(out - rim, p[:, 2] - 0.32) * 0.6 - 0.045, 0.07)
        for x, y, reach, r in arms:
            d = blend(d, capsule(p, (x * 0.46, y * 0.46, 0.3), (x * reach, y * reach, 0.42), 0.055, r) * 0.8, 0.07)
            d = blend(d, length(at(p, x * reach, y * reach, 0.42)) - r * 1.7, 0.04)
        return np.minimum(d, np.min([length(at(p, x, y, 0.4)) - r for x, y, r in loose], axis=0))

    render("splash", [Part(sheet, WATER, 1.0, 40, glow=0.8, clear=0.8)], care=0.6, light=0.95)


def drop():
    def bead(p):
        t = np.clip((p[:, 1] + 0.86) / 1.8, 0, 1)
        return np.maximum(np.hypot(p[:, 0], p[:, 2]) - 1.24 * np.sqrt(t) * (1 - t) ** 1.25, np.abs(p[:, 1] - 0.04) - 0.9) * 0.4

    render("drop", [Part(bead, WATER, 1.0, 60, glow=0.6, clear=0.75)], light=0.95)


PROPS = {
    "egg": egg, "egg-splat": egg_splat, "tomato": tomato, "tomato-splat": tomato_splat,
    "flowers": flowers, "petal": petal, "thumb": thumb, "teapot": teapot, "teacup": teacup,
    "pail": pail, "splash": splash, "drop": drop,
}


def paint(name):
    PROPS[name]()


if __name__ == "__main__":
    with ProcessPoolExecutor(6) as pool:
        list(pool.map(paint, [a for a in sys.argv[1:] if a in PROPS] or PROPS))
