"""Straighten a photo of a page shot with the four corner cards (assets/capture-cards.pdf).

python flatten_page.py photo.jpg [more ...] --out DIR [--size 200x280] [--px 2000] [--even-light]
The page size in mm is measured from the cards unless --size is given. Only geometry changes, plus
overall light with --even-light: text is never redrawn.
"""
import argparse, os, sys
import cv2, numpy as np
M, INX, GAP = 40.0, 10.0, 6.0     # marker side, its distance from the page's side edge, from the top/bottom edge (mm)
NAMES = ["top-left", "top-right", "bottom-right", "bottom-left"]

def model(W, H):
    q = np.array([[0, 0], [M, 0], [M, M], [0, M]], float)
    return np.concatenate([q + o for o in ([INX, -GAP - M], [W - INX - M, -GAP - M], [W - INX - M, H + GAP], [INX, H + GAP])])

def fit(img_pts, W, H):
    """Homography mm->photo and its error in mm (measured on the page, so camera distance does not matter)."""
    mm = model(W, H); h, _ = cv2.findHomography(mm, img_pts, 0)
    if h is None: return None, 1e9
    back = cv2.perspectiveTransform(img_pts[None], np.linalg.inv(h))[0]
    return h, float(np.sqrt(((back - mm) ** 2).sum(1).mean()))

def measure(img_pts):
    best, step = (200.0, 280.0), 32.0
    err = fit(img_pts, *best)[1]
    while step > .05:
        moved = False
        for dw, dh in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, -1), (1, -1), (-1, 1)):
            c = (best[0] + dw * step, best[1] + dh * step)
            if min(c) < 90: continue
            e = fit(img_pts, *c)[1]
            if e < err: best, err, moved = c, e, True
        if not moved: step /= 2
    return best

def main():
    a = argparse.ArgumentParser(); a.add_argument("photos", nargs="+"); a.add_argument("--out", default="."); a.add_argument("--size")
    a.add_argument("--px", type=int, default=2000); a.add_argument("--even-light", action="store_true"); a = a.parse_args()
    os.makedirs(a.out, exist_ok=True); bad = 0
    p = cv2.aruco.DetectorParameters(); p.cornerRefinementMethod = cv2.aruco.CORNER_REFINE_SUBPIX
    det = cv2.aruco.ArucoDetector(cv2.aruco.getPredefinedDictionary(cv2.aruco.DICT_4X4_50), p)
    for f in a.photos:
        im = cv2.imread(f)
        if im is None: print(f"{f}: cannot be read"); bad = 1; continue
        c, ids, _ = det.detectMarkers(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY))
        found = {int(i): q[0] for i, q in zip(ids.ravel(), c)} if ids is not None else {}
        miss = [NAMES[i] for i in range(4) if i not in found]
        if miss: print(f"{f}: card not visible: {', '.join(miss)}"); bad = 1; continue
        pts = np.concatenate([found[i] for i in range(4)]).astype(float)
        W, H = map(float, a.size.split("x")) if a.size else measure(pts)
        h, err = fit(pts, W, H); k = a.px / W; size = (a.px, round(H * k))
        out = cv2.warpPerspective(im, h @ np.diag([1 / k, 1 / k, 1.0]), size, flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP)
        if a.even_light:                 # divide by the slow change in paper brightness
            g = cv2.cvtColor(out, cv2.COLOR_BGR2GRAY); s = cv2.resize(g, None, fx=.1, fy=.1, interpolation=cv2.INTER_AREA)
            s = cv2.GaussianBlur(cv2.morphologyEx(s, cv2.MORPH_CLOSE, np.ones((15, 15), np.uint8)), (0, 0), 20)
            bg = cv2.resize(s, size).astype(np.float32); out = np.clip(out * (np.percentile(bg, 90) / np.maximum(bg, 40))[..., None], 0, 255).astype(np.uint8)
        side = cv2.contourArea(cv2.perspectiveTransform(np.array([[[0, 0], [W, 0], [W, H], [0, H]]], float), h).astype(np.float32)) ** .5
        dpi = side / (W * H) ** .5 * 25.4; o = os.path.join(a.out, os.path.splitext(os.path.basename(f))[0] + "-page.png"); cv2.imwrite(o, out)
        sharp = cv2.Laplacian(cv2.cvtColor(out, cv2.COLOR_BGR2GRAY), cv2.CV_64F).var()
        note = [n for t, n in ((err > 1.5, "cards or page not flat, or cards misplaced"), (dpi < 180, "too far or photo compressed"), (sharp < 40, "may be blurred")) if t]
        print(f"{o}: page {W:.1f}x{H:.1f} mm, error {err:.2f} mm, {dpi:.0f} dpi, sharpness {sharp:.0f}" + (" | CHECK: " + "; ".join(note) if note else " | OK"))
    return bad
if __name__ == "__main__": sys.exit(main())
