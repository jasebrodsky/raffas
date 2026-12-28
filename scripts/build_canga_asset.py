import os
import numpy as np
from PIL import Image, ImageFilter
from collections import deque

OUT_CUST = "/workspace/raffas/public/customizer"
OUT_DIAG = "/workspace/raffas/screens/canga-mask-diag.png"
SRC = "/cursor/stores/user/grok-bot/agents/5b3f5373-18b1-4ba2-93d2-ac5dc8a90d1e/assets/98f96fede6c3614b6f7ef8e683f077ff302fa723076fcbf228146aa5d7f942dc.jpg"

def flood_from_border(is_bg_cand):
    h, w = is_bg_cand.shape
    visited = np.zeros((h, w), dtype=bool)
    q = deque()
    for x in range(w):
        if is_bg_cand[0, x]: visited[0, x] = True; q.append((0, x))
        if is_bg_cand[h - 1, x]: visited[h - 1, x] = True; q.append((h - 1, x))
    for y in range(h):
        if is_bg_cand[y, 0] and not visited[y, 0]: visited[y, 0] = True; q.append((y, 0))
        if is_bg_cand[y, w - 1] and not visited[y, w - 1]: visited[y, w - 1] = True; q.append((y, w - 1))
    while q:
        y, x = q.popleft()
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx] and is_bg_cand[ny, nx]:
                visited[ny, nx] = True
                q.append((ny, nx))
    return visited

def keep_largest(fg_bool):
    h, w = fg_bool.shape
    visited = np.zeros((h, w), dtype=bool)
    best = []
    for y in range(h):
        for x in range(w):
            if fg_bool[y, x] and not visited[y, x]:
                pts = []
                q = deque([(y, x)])
                visited[y, x] = True
                while q:
                    cy, cx = q.popleft()
                    pts.append((cy, cx))
                    for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                        ny, nx = cy + dy, cx + dx
                        if 0 <= ny < h and 0 <= nx < w and fg_bool[ny, nx] and not visited[ny, nx]:
                            visited[ny, nx] = True
                            q.append((ny, nx))
                if len(pts) > len(best):
                    best = pts
    out = np.zeros((h, w), dtype=bool)
    if best:
        ys, xs = zip(*best)
        out[ys, xs] = True
    return out

img = Image.open(SRC).convert("RGB").resize((900, 1200), Image.Resampling.LANCZOS)
arr = np.asarray(img, dtype=np.float32)
corners = np.concatenate([
    arr[:40, :40].reshape(-1, 3),
    arr[:40, -40:].reshape(-1, 3),
    arr[-40:, :40].reshape(-1, 3),
    arr[-40:, -40:].reshape(-1, 3),
], axis=0)
bg_rgb = np.median(corners, axis=0)
bg_warmth = bg_rgb[0] - bg_rgb[2]
print(f"[canga] bg_rgb={bg_rgb.round(1)}, bg_warmth={bg_warmth:.1f}")

R, G, B = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
warmth = R - B
gray = 0.299 * R + 0.587 * G + 0.114 * B
gx = np.abs(np.diff(gray, axis=1, prepend=gray[:, :1]))
gy = np.abs(np.diff(gray, axis=0, prepend=gray[:1, :]))
grad = gx + gy

# Warm cream background & contact shadow vs neutral white woven cotton canga
w_high = max(12.0, bg_warmth * 0.80)
w_low = max(10.0, bg_warmth * 0.65)
is_bg_cand = ((warmth > w_high) | ((warmth > w_low) & (gray > 228.0))) & (grad < 16.0)
bg = flood_from_border(is_bg_cand)
fg_bool = keep_largest(~bg)

m = Image.fromarray((fg_bool * 255).astype(np.uint8))
m = m.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3))
fg = (np.asarray(m) > 127).astype(np.float32)

mask_soft = np.asarray(Image.fromarray((fg * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8)), dtype=np.float32) / 255.0
mask = np.clip((mask_soft - 0.30) / 0.50, 0.0, 1.0)

target_bg = np.array([244.0, 239.0, 230.0], dtype=np.float32)
shift = target_bg - bg_rgb
base_arr = np.clip(arr + shift[None, None, :] * (1.0 - mask[:, :, None]) * 0.85, 0, 255).astype(np.uint8)
Image.fromarray(base_arr).save(os.path.join(OUT_CUST, "canga-base.webp"), "WEBP", quality=92)

mask_u8 = np.clip(mask * 255.0, 0, 255).astype(np.uint8)
mask_rgba = np.zeros((1200, 900, 4), dtype=np.uint8)
mask_rgba[:, :, :3] = 255
mask_rgba[:, :, 3] = mask_u8
Image.fromarray(mask_rgba, "RGBA").save(os.path.join(OUT_CUST, "canga-mask.png"), "PNG", optimize=True)

lum = gray
fg_pixels = lum[mask > 0.8]
p95 = float(np.percentile(fg_pixels, 95))
p10 = float(np.percentile(fg_pixels, 10))
print(f"[canga] cov={mask.mean()*100:.1f}% lum p10={p10:.1f} p95={p95:.1f}")

shade = np.clip(lum / max(p95, 220.0), 0.35, 1.0)
shade = np.clip(1.0 - (1.0 - shade) * 1.25, 0.32, 1.0)
shade_u8 = (shade * 255.0).astype(np.uint8)
Image.fromarray(np.stack([shade_u8, shade_u8, shade_u8, mask_u8], axis=2), "RGBA").save(os.path.join(OUT_CUST, "canga-shade.png"), "PNG", optimize=True)

p75 = float(np.percentile(fg_pixels, 75))
spec = np.clip((lum - p75) / max(p95 - p75, 10.0), 0.0, 1.0) ** 1.4
spec_u8 = np.clip(spec * mask * 68.0, 0, 255).astype(np.uint8)
Image.fromarray(np.stack([spec_u8, spec_u8, spec_u8, mask_u8], axis=2), "RGBA").save(os.path.join(OUT_CUST, "canga-spec.png"), "PNG", optimize=True)

med_lum = float(np.median(fg_pixels))
lum_filled = lum * mask + med_lum * (1.0 - mask)
lum_smooth = np.asarray(Image.fromarray(lum_filled.astype(np.uint8)).filter(ImageFilter.GaussianBlur(7)), dtype=np.float32)
disp = 128.0 + (lum_smooth - med_lum) * 2.2 * mask
disp_u8 = np.clip(disp, 16, 240).astype(np.uint8)
Image.fromarray(np.stack([disp_u8, disp_u8, disp_u8], axis=2), "RGB").save(os.path.join(OUT_CUST, "canga-disp.png"), "PNG", optimize=True)

teal = np.array([36.0, 122.0, 143.0], dtype=np.float32)
recolored = teal[None, None, :] * shade[:, :, None] + spec[:, :, None] * 35.0
diag = base_arr.astype(np.float32) * (1.0 - mask[:, :, None]) + recolored * mask[:, :, None]
Image.fromarray(np.clip(diag, 0, 255).astype(np.uint8)).resize((450, 600), Image.Resampling.LANCZOS).save(OUT_DIAG, "PNG")
