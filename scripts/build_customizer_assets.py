import os
import numpy as np
from PIL import Image, ImageFilter
from collections import deque

OUT_CUST = "/workspace/raffas/public/customizer"
OUT_DIAG = "/workspace/raffas/screens/mask-diag.png"

GARMENTS = {
    "bikini": "/cursor/stores/user/grok-bot/agents/5b3f5373-18b1-4ba2-93d2-ac5dc8a90d1e/assets/2133ca1b9a7d4021246f6ba36363a232cd764c95d795141b094430f369676457.jpg",
    "sunga": "/cursor/stores/user/grok-bot/agents/5b3f5373-18b1-4ba2-93d2-ac5dc8a90d1e/assets/d948636b46a876be23fc150b091f10330f5baae56494e61c3d6f08760aab931a.jpg",
    "shorts": "/cursor/stores/user/grok-bot/agents/5b3f5373-18b1-4ba2-93d2-ac5dc8a90d1e/assets/3e61cd165846cabe60f1d7eed676c783c13cf54d1306b6c093d26494c6745f27.jpg",
}

def flood_from_seeds(is_bg_cand, seeds):
    h, w = is_bg_cand.shape
    visited = np.zeros((h, w), dtype=bool)
    q = deque()
    for y, x in seeds:
        if 0 <= y < h and 0 <= x < w and is_bg_cand[y, x] and not visited[y, x]:
            visited[y, x] = True
            q.append((y, x))
    while q:
        y, x = q.popleft()
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx] and is_bg_cand[ny, nx]:
                visited[ny, nx] = True
                q.append((ny, nx))
    return visited

def keep_largest_components(fg_bool, k=1):
    h, w = fg_bool.shape
    visited = np.zeros((h, w), dtype=bool)
    comps = []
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
                comps.append(pts)
    comps.sort(key=len, reverse=True)
    out = np.zeros((h, w), dtype=bool)
    for pts in comps[:k]:
        ys, xs = zip(*pts)
        out[ys, xs] = True
    return out

def border_seeds(h, w):
    s = []
    for x in range(w):
        s.append((0, x)); s.append((h - 1, x))
    for y in range(h):
        s.append((y, 0)); s.append((y, w - 1))
    return s

def segment_garment(img_rgb, name):
    arr = np.asarray(img_rgb, dtype=np.float32)
    h, w, _ = arr.shape
    corners = np.concatenate([
        arr[:40, :40].reshape(-1, 3),
        arr[:40, -40:].reshape(-1, 3),
        arr[-40:, :40].reshape(-1, 3),
        arr[-40:, -40:].reshape(-1, 3),
    ], axis=0)
    bg_rgb = np.median(corners, axis=0)
    R, G, B = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
    warmth = R - B
    gray = 0.299 * R + 0.587 * G + 0.114 * B
    gx = np.abs(np.diff(gray, axis=1, prepend=gray[:, :1]))
    gy = np.abs(np.diff(gray, axis=0, prepend=gray[:1, :]))
    grad = gx + gy

    if name == "bikini":
        # Background warmth ~15, shaded binding has warmth ~10-12 or darker lum < 228
        is_bg_cand = ((warmth > 14.2) | ((warmth > 11.6) & (gray > 228.0))) & (grad < 16.0)
    elif name == "sunga":
        # Background warmth ~23 and bright (gray > 226); shaded inner leg/crotch has gray < 226 or warmth < 19.5
        is_bg_cand = ((warmth > 20.5) | ((warmth > 17.2) & (gray > 228.0))) & (grad < 15.0)
    else:
        is_bg_cand = (warmth > 13.8) & (grad < 18.0)

    seeds = border_seeds(h, w)
    if name == "bikini":
        seeds.extend([
            (int(h * 0.23), int(w * 0.50)),
            (int(h * 0.545), int(w * 0.125)),
            (int(h * 0.545), int(w * 0.875)),
            (int(h * 0.56), int(w * 0.115)),
            (int(h * 0.56), int(w * 0.885)),
        ])

    bg = flood_from_seeds(is_bg_cand, seeds)
    fg_bool = ~bg

    # Keep only the actual garment component(s) so zero background specks ever survive
    fg_bool = keep_largest_components(fg_bool, k=2 if name == "bikini" else 1)

    m = Image.fromarray((fg_bool * 255).astype(np.uint8))
    if name in ("sunga", "shorts"):
        m = m.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5))
    else:
        m = m.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3))
    fg = (np.asarray(m) > 127).astype(np.float32)

    if name == "shorts":
        yy, xx = np.mgrid[0:h, 0:w]
        in_cord_box = (xx > w * 0.40) & (xx < w * 0.60) & (yy > h * 0.24) & (yy < h * 0.41)
        is_cord = in_cord_box & (warmth > 10.5) & (B < 215)
        cord_img = Image.fromarray((is_cord * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))
        fg[np.asarray(cord_img) > 127] = 0.0

    # Smooth anti-aliased edge, tightened slightly so no warm halo bleeds in
    mask_pil = Image.fromarray((fg * 255).astype(np.uint8))
    mask_soft = np.asarray(mask_pil.filter(ImageFilter.GaussianBlur(0.8)), dtype=np.float32) / 255.0
    mask_clean = np.clip((mask_soft - 0.32) / 0.48, 0.0, 1.0)
    return mask_clean, bg_rgb

def build_garment_assets(name, src_path):
    img = Image.open(src_path).convert("RGB").resize((900, 1200), Image.Resampling.LANCZOS)
    mask, bg_rgb = segment_garment(img, name)
    arr = np.asarray(img, dtype=np.float32)

    target_bg = np.array([244.0, 239.0, 230.0], dtype=np.float32)
    shift = target_bg - bg_rgb
    base_arr = np.clip(arr + shift[None, None, :] * (1.0 - mask[:, :, None]) * 0.85, 0, 255).astype(np.uint8)
    Image.fromarray(base_arr).save(os.path.join(OUT_CUST, f"{name}-base.webp"), "WEBP", quality=92)

    mask_u8 = np.clip(mask * 255.0, 0, 255).astype(np.uint8)
    mask_rgba = np.zeros((1200, 900, 4), dtype=np.uint8)
    mask_rgba[:, :, :3] = 255
    mask_rgba[:, :, 3] = mask_u8
    Image.fromarray(mask_rgba, "RGBA").save(os.path.join(OUT_CUST, f"{name}-mask.png"), "PNG", optimize=True)

    lum = 0.299 * arr[:, :, 0] + 0.587 * arr[:, :, 1] + 0.114 * arr[:, :, 2]
    fg_pixels = lum[mask > 0.8]
    p95 = float(np.percentile(fg_pixels, 95))
    p10 = float(np.percentile(fg_pixels, 10))
    print(f"[{name}] bg={bg_rgb.round(1)} cov={mask.mean()*100:.1f}% lum p10={p10:.1f} p95={p95:.1f}")

    shade = np.clip(lum / max(p95, 220.0), 0.35, 1.0)
    shade = np.clip(1.0 - (1.0 - shade) * 1.25, 0.32, 1.0)
    shade_u8 = (shade * 255.0).astype(np.uint8)
    shade_rgba = np.stack([shade_u8, shade_u8, shade_u8, mask_u8], axis=2)
    Image.fromarray(shade_rgba, "RGBA").save(os.path.join(OUT_CUST, f"{name}-shade.png"), "PNG", optimize=True)

    p75 = float(np.percentile(fg_pixels, 75))
    spec = np.clip((lum - p75) / max(p95 - p75, 10.0), 0.0, 1.0) ** 1.4
    spec_u8 = np.clip(spec * mask * 72.0, 0, 255).astype(np.uint8)
    spec_rgba = np.stack([spec_u8, spec_u8, spec_u8, mask_u8], axis=2)
    Image.fromarray(spec_rgba, "RGBA").save(os.path.join(OUT_CUST, f"{name}-spec.png"), "PNG", optimize=True)

    med_lum = float(np.median(fg_pixels))
    lum_filled = lum * mask + med_lum * (1.0 - mask)
    lum_smooth = np.asarray(Image.fromarray(lum_filled.astype(np.uint8)).filter(ImageFilter.GaussianBlur(7)), dtype=np.float32)
    disp = 128.0 + (lum_smooth - med_lum) * 2.2 * mask
    disp_u8 = np.clip(disp, 16, 240).astype(np.uint8)
    Image.fromarray(np.stack([disp_u8, disp_u8, disp_u8], axis=2), "RGB").save(os.path.join(OUT_CUST, f"{name}-disp.png"), "PNG", optimize=True)

    teal = np.array([36.0, 122.0, 143.0], dtype=np.float32)
    recolored = teal[None, None, :] * shade[:, :, None] + spec[:, :, None] * 35.0
    diag = base_arr.astype(np.float32) * (1.0 - mask[:, :, None]) + recolored * mask[:, :, None]
    return Image.fromarray(np.clip(diag, 0, 255).astype(np.uint8))

diags = [build_garment_assets(n, p) for n, p in GARMENTS.items()]
comp = Image.new("RGB", (900 * 3, 1200))
for i, d in enumerate(diags):
    comp.paste(d, (i * 900, 0))
comp.resize((1350, 600), Image.Resampling.LANCZOS).save(OUT_DIAG, "PNG")
