"""Draws assets/images/scenes/mars.png, the Mars map on the Maps tab.

Mars is built from its real landmarks (lat/lon), so landers and rovers placed with
project() in src/lib/maps.ts sit in the right spot. The bright and dark regions,
Valles Marineris and the small polar caps are worked out on a lat/lon grid,
turned into low-poly shapes and drawn flat, in the same style as the Earth and
Moon maps, with crater rings, volcanoes, a faint grid and a light rim.

Run: python3 scripts/make-mars-map.py   (needs numpy, opencv-python, pillow)
"""
import math

import cv2
import numpy as np
from PIL import Image

W, H = 1050, 720          # 3 x the 350 x 240 map units
CX, CY, RX, RY = 525, 360, 495, 330
TW, TH = 1440, 720        # equirectangular texture, 4 px per degree
rng = np.random.default_rng(7)

lon = np.linspace(-180, 180, TW, endpoint=False) + 180 / TW
lat = np.linspace(90, -90, TH, endpoint=False) - 90 / TH
LON, LAT = np.meshgrid(lon, lat)
COS = np.cos(np.radians(LAT))


def dist(lat0, lon0):
    """Great-circle distance in degrees from a point."""
    a, b = np.radians(LAT), np.radians(lat0)
    d = np.radians(LON - lon0)
    c = np.sin(a) * math.sin(b) + np.cos(a) * math.cos(b) * np.cos(d)
    return np.degrees(np.arccos(np.clip(c, -1, 1)))


def blob(lat0, lon0, slat, slon, amp=1.0):
    dlon = (LON - lon0 + 180) % 360 - 180
    return amp * np.exp(-(((LAT - lat0) / slat) ** 2 + (dlon * math.cos(math.radians(lat0)) / slon) ** 2) / 2)


def noise(scale, octaves=5, seed=0):
    """Smooth value noise that wraps around in longitude."""
    r = np.random.default_rng(seed)
    out = np.zeros((TH, TW), np.float32)
    amp, total = 1.0, 0.0
    for o in range(octaves):
        n = int(scale * 2 ** o)
        g = r.random((max(2, n // 2), n)).astype(np.float32)
        g = np.concatenate([g, g[:, :1]], 1)
        up = cv2.resize(g, (TW + TW // n, TH), interpolation=cv2.INTER_CUBIC)[:, :TW]
        out += amp * up
        total += amp
        amp *= 0.5
    out = out / total
    return (out - out.mean()) / out.std()  # about -2..2


POLE = np.clip(COS * 2.2, 0, 1)  # fades fine noise out near the poles, where it would streak

# ---------------------------------------------------------------- height
h = np.zeros((TH, TW), np.float32)
# Southern highlands vs northern lowlands; the boundary wanders with longitude.
edge = 18 + 16 * np.cos(np.radians(LON - 20)) + 6 * np.sin(np.radians(2 * LON))
h += 0.9 / (1 + np.exp((LAT - edge) / 5))
# Tharsis rise and volcanoes
h += blob(-2, -110, 24, 30, 1.0)
for la, lo, s, a in [(18.65, -133.8, 3.2, 2.2), (11.8, -104.5, 1.8, 1.2), (1.5, -113.0, 1.8, 1.1),
                     (-8.3, -120.5, 2.0, 1.2), (40.5, -109.6, 6.0, 0.5), (25.0, 147.0, 2.4, 0.8)]:
    d = dist(la, lo)
    h += a * np.exp(-(d / s) ** 2)
    h -= a * 0.18 * np.exp(-(d / (s * 0.22)) ** 2)  # summit caldera
# Olympus Mons is ringed by a cliff
d = dist(18.65, -133.8)
h += 0.25 * np.clip((5.2 - d) / 0.6, 0, 1)
# Impact basins: Hellas, Argyre, Isidis, Utopia
for la, lo, r, depth in [(-42.4, 70.5, 19, 1.5), (-49.7, -43.0, 13, 0.9), (12.9, 87.0, 9, 0.6), (46.7, 117.5, 28, 0.25)]:
    d = dist(la, lo)
    h -= depth * 0.7 * np.clip(1 - (d / r) ** 2, 0, 1) ** 1.2
    h += depth * 0.10 * np.exp(-((d - r) / (r * 0.25)) ** 2) * (1 + 0.3 * noise(30, 3, 11))  # worn rim
# Valles Marineris: a 4,000 km canyon east of Tharsis, from Noctis Labyrinthus to the chaos near Chryse
vm = [(-7, -102), (-7.5, -93), (-8.5, -85), (-10, -76), (-11, -70), (-13, -63), (-13, -56), (-11.5, -50), (-9, -44), (-6, -38)]
widths = [1.6, 1.4, 1.5, 2.6, 2.8, 1.9, 1.6, 1.8, 2.2, 2.0]
canyon = np.zeros_like(h)
for (la0, lo0), (la1, lo1), w0, w1 in zip(vm[:-1], vm[1:], widths[:-1], widths[1:]):
    for t in np.linspace(0, 1, 14):
        la, lo, w = la0 + (la1 - la0) * t, lo0 + (lo1 - lo0) * t, w0 + (w1 - w0) * t
        canyon = np.maximum(canyon, np.exp(-(dist(la, lo) / w) ** 2))
canyon = np.clip(canyon * (1 + 0.25 * noise(60, 3, 9)), 0, 1)
h -= 0.7 * canyon
# Craters: many in the old south, few in the north
craters = [(-5.4, 137.8, 1.3), (-14.0, 55.6, 4.5), (-2.7, 16.7, 3.6), (23.4, 32.1, 3.3), (50.8, 29.3, 2.0),
           (-32, -160, 2.5), (-50, 170, 3.2), (-23, -112, 2.4), (-60, -110, 2.6)]
for _ in range(420):
    la = math.degrees(math.asin(rng.uniform(-0.98, 0.9)))
    lo = rng.uniform(-180, 180)
    south = 1 / (1 + math.exp((la - 15) / 8))
    if rng.random() > 0.15 + 0.85 * south:
        continue
    near_basin = any(math.hypot((lo - blo) * math.cos(math.radians(la)), la - bla) < br
                     for bla, blo, br in [(-42.4, 70.5, 21), (-49.7, -43.0, 15), (12.9, 87.0, 10)])
    if not near_basin:
        craters.append((la, lo, float(rng.pareto(2.2) * 0.45 + 0.35)))
for la, lo, r in craters:
    d = dist(la, lo)
    bowl = np.clip(1 - (d / r) ** 2, 0, 1)
    h -= 0.22 * min(1.0, r / 2) * bowl
    h += 0.10 * min(1.0, r / 2) * np.exp(-((d - r) / (r * 0.18)) ** 2)
h += 0.025 * POLE * noise(24, 5, 1) * (0.4 + 0.6 * np.clip(1 - LAT / 40, 0, 1))

# ---------------------------------------------------------------- colour (albedo)
# The classic dark markings: a broad, ragged belt across the southern
# mid-latitudes (fading over Tharsis), Syrtis Major reaching north, and
# Acidalia and Utopia in the north. Fractal noise gives them ragged edges.
wob = noise(10, 6, 2)
belt = np.clip(1 - ((LAT + 18) / 16) ** 2, 0, 1)
fade = 0.25 + 0.75 * np.clip(np.cos(np.radians(LON - 60)) * 0.9 + 0.35, 0, 1)
dark = belt * fade
dark = np.maximum(dark, blob(-36, -150, 6, 16, 0.75))          # Sirenum
dark = np.maximum(dark, blob(12, 68, 10, 4, 1.0))              # Syrtis Major
dark = np.maximum(dark, blob(0, 72, 7, 9, 0.9))
dark = np.maximum(dark, blob(-5, -2, 4, 7, 0.9))               # Meridiani
dark = np.maximum(dark, blob(48, -28, 8, 16, 0.85))            # Acidalia
dark = np.maximum(dark, blob(47, 118, 9, 18, 0.55))            # Utopia
dark = np.maximum(dark, blob(-64, 30, 4, 60, 0.55))            # Mare Australe
dark *= 1 - 0.95 * np.clip(1 - (dist(-42.4, 70.5) / 17) ** 2, 0, 1)  # Hellas is bright
dark *= 1 - 0.9 * np.clip(1 - (dist(-49.7, -43) / 11) ** 2, 0, 1)    # so is Argyre
dark = np.clip((dark + 0.22 * POLE * wob - 0.4) * 3.0, 0, 1)
bright = np.zeros_like(h)
for la, lo, slat, slon, a in [(5, -125, 22, 35, 0.8), (22, 10, 14, 24, 0.7), (22, 150, 12, 20, 0.6),
                              (-42.4, 70.5, 11, 13, 0.8), (-49.7, -43, 7, 9, 0.6)]:
    bright = np.maximum(bright, blob(la, lo, slat, slon, a))
bright = np.clip(bright + 0.12 * noise(14, 5, 6), 0, 1)

# ---------------------------------------------------------------- flat, low-poly drawing
# Same look as the Earth and Moon maps: flat colour areas with angular edges,
# crater rings, a faint grid, darker edges and a light rim.
from PIL import ImageDraw

SS = 3
BASE = (180, 102, 62)
LIGHT = (196, 122, 82)
DARK = (120, 64, 42)
CANYON = (92, 46, 30)
ICE = (238, 234, 228)
RING = (222, 160, 120)


def project(lo, la):
    f = math.sqrt(max(0.0, 1 - (la / 90) ** 2))
    return ((CX + lo / 180 * RX * f) * SS, (CY - la / 90 * RY) * SS)


def polygons(mask, eps_deg, min_area_deg=2.0):
    """Outlines of a texture-space mask as low-poly lat/lon polygons."""
    m = (mask > 0.5).astype(np.uint8)
    contours, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    px_per_deg = TW / 360
    out = []
    for c in contours:
        if cv2.contourArea(c) < min_area_deg * px_per_deg ** 2:
            continue
        c = cv2.approxPolyDP(c, eps_deg * px_per_deg, True)
        pts = [((x + 0.5) / px_per_deg - 180, 90 - (y + 0.5) / px_per_deg) for x, y in c[:, 0, :]]
        if len(pts) >= 3:
            out.append(pts)
    return out


def fill(draw, polys, colour, densify=True):
    for poly in polys:
        pts = []
        for (lo0, la0), (lo1, la1) in zip(poly, poly[1:] + poly[:1]):
            steps = max(1, int(max(abs(lo1 - lo0), abs(la1 - la0)) / 4)) if densify else 1
            for k in range(steps):
                t = k / steps
                pts.append(project(lo0 + (lo1 - lo0) * t, la0 + (la1 - la0) * t))
        draw.polygon(pts, fill=colour)


img = Image.new('RGBA', (W * SS, H * SS), (0, 0, 0, 0))
d = ImageDraw.Draw(img)
d.ellipse([(CX - RX) * SS, (CY - RY) * SS, (CX + RX) * SS, (CY + RY) * SS], fill=BASE + (255,))

# Lighter patches scattered over the plains, like the Moon's highlands
light = np.clip((0.35 * bright + 0.42 * POLE * noise(16, 3, 12) - 0.42) * 5, 0, 1) * (1 - np.clip(dark * 3, 0, 1))
fill(d, polygons(light, 1.2, 1.5), LIGHT + (255,))
# Hellas and Argyre: bright basin floors
for lo, la, rr in [(70.5, -42.4, 15.0), (-43.0, -49.7, 10.0)]:
    fill(d, [[(lo + rr / math.cos(math.radians(la)) * math.cos(a), la + rr * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 11)[:-1]]], LIGHT + (255,))
fill(d, polygons(dark, 1.4, 2), DARK + (255,))
fill(d, polygons(canyon > 0.45, 0.5, 0.5), CANYON + (255,))
# Small permanent polar caps; the south one sits off the pole
L = np.radians(LON)
cap_n = np.clip((LAT - 84.0 - 0.9 * np.sin(3 * L) - 0.5 * np.sin(7 * L + 1)) / 0.6, 0, 1)
dsp = dist(-87, -45)
ang = np.arctan2(np.cos(np.radians(LAT)) * np.sin(np.radians(LON + 45)), np.sin(np.radians(LAT + 87)))
cap_s = np.clip((3.0 - dsp + 0.5 * np.sin(4 * ang) + 0.3 * np.sin(9 * ang + 1)) / 0.5, 0, 1)
cap = np.maximum(cap_n, cap_s)
fill(d, polygons(cap, 0.8, 1), ICE + (255,))

# Volcanoes: Olympus Mons and the Tharsis and Elysium volcanoes as rings with a caldera
for lo, la, r, dot in [(-133.8, 18.65, 5.2, 1.0), (-104.5, 11.8, 2.0, 0.5), (-113.0, 1.5, 2.0, 0.5),
                       (-120.5, -8.3, 2.2, 0.55), (147.0, 25.0, 2.0, 0.5)]:
    x, y = project(lo, la)
    f = math.sqrt(1 - (la / 90) ** 2)
    rx = r / math.cos(math.radians(la)) * RX / 180 * f * SS
    ry = r * RY / 90 * SS
    d.ellipse([x - rx, y - ry, x + rx, y + ry], fill=LIGHT + (255,), outline=RING + (255,), width=int(1.6 * SS))
    d.ellipse([x - rx * dot / r * 1.2, y - ry * dot / r * 1.2, x + rx * dot / r * 1.2, y + ry * dot / r * 1.2], fill=DARK + (255,))

# Crater rings, mostly in the southern highlands, on their own layer
ring_layer = Image.new('RGBA', img.size, (0, 0, 0, 0))
d = ImageDraw.Draw(ring_layer)
rings = [(87.0, 12.9, 8.0)] + [(lo, la, r) for la, lo, r in craters]
for lo, la, r in rings:
    if abs(la) > 76 or r < 0.55 or abs(lo) > 165:
        continue
    x, y = project(lo, la)
    f = math.sqrt(1 - (la / 90) ** 2)
    rx = r / math.cos(math.radians(la)) * RX / 180 * f * SS
    ry = r * RY / 90 * SS
    if x - rx < 0 or x + rx > W * SS:
        continue
    width = int((2.2 if r > 8 else 1.5) * SS)
    d.ellipse([x - rx, y - ry, x + rx, y + ry], outline=RING + (170,), width=width)
img.alpha_composite(ring_layer)

img = img.resize((W, H), Image.LANCZOS)
arr = np.asarray(img).astype(np.float32)

yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
X, Y = xx + 0.5, yy + 0.5
la = (CY - Y) / RY * 90
f = np.sqrt(np.clip(1 - (la / 90) ** 2, 1e-6, 1))
lo = (X - CX) / (RX * f) * 180
r = np.sqrt(((X - CX) / RX) ** 2 + ((Y - CY) / RY) ** 2)

# Faint grid every 30 degrees
grid = np.zeros(la.shape, np.float32)
for g in range(-60, 61, 30):
    grid = np.maximum(grid, np.clip(1 - np.abs(la - g) * RY / 90, 0, 1))
for g in range(-150, 151, 30):
    grid = np.maximum(grid, np.clip(1 - np.abs(lo - g) * RX * f / 180, 0, 1))
rgb = arr[..., :3]
rgb += (np.array([236, 190, 156], np.float32) - rgb) * (grid * 0.14)[..., None]
# Darker towards the edge, like the Moon
rgb *= (1 - 0.34 * np.clip(r, 0, 1) ** 3.2)[..., None]
# Light rim
rim = np.clip(1 - np.abs(r - 0.997) * RY / 1.6, 0, 1)
rgb += (np.array([226, 172, 138], np.float32) - rgb) * (rim * 0.9)[..., None]
arr[..., :3] = rgb
Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), 'RGBA').save('assets/images/scenes/mars.png')
print('wrote assets/images/scenes/mars.png')
