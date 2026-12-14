import sys, os
from PIL import Image, ImageDraw, ImageFont

kind, color, icons_dir, base = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4]
rgb = tuple(int(color[i:i+2], 16) for i in (0, 2, 4))

def make(size):
    S = 1024
    im = Image.open(base).convert("RGBA").resize((S, S), Image.LANCZOS)
    d = ImageDraw.Draw(im)
    inset = int(S * 0.035)
    d.rounded_rectangle([inset, inset, S - inset, S - inset], radius=int(S * 0.18),
                        outline=rgb + (255,), width=int(S * 0.028))
    cx, cy, r = int(S * 0.705), int(S * 0.705), int(S * 0.165)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=rgb + (255,),
              outline=(255, 255, 255, 255), width=int(S * 0.018))
    white = (255, 255, 255, 255)
    if kind == "affiliate":
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", int(r * 1.25))
        d.text((cx, cy - int(r * 0.06)), "A", font=font, fill=white, anchor="mm")
    elif kind == "yt":
        w, h = int(r * 0.95), int(r * 1.05)
        d.polygon([(cx - w // 2 + int(r*0.12), cy - h // 2),
                   (cx - w // 2 + int(r*0.12), cy + h // 2),
                   (cx + w // 2 + int(r*0.12), cy)], fill=white)
    elif kind == "microstock":
        bw, bh = int(r * 1.25), int(r * 0.92)
        d.rounded_rectangle([cx - bw // 2, cy - bh // 2 + int(r*0.08), cx + bw // 2, cy + bh // 2 + int(r*0.08)],
                            radius=int(r * 0.18), fill=white)
        d.rectangle([cx - int(r*0.28), cy - bh // 2 - int(r*0.16), cx + int(r*0.28), cy - bh // 2 + int(r*0.12)], fill=white)
        cr = int(r * 0.30)
        d.ellipse([cx - cr, cy + int(r*0.08) - cr, cx + cr, cy + int(r*0.08) + cr], fill=rgb + (255,))
    elif kind == "agent":
        R, r2 = int(r * 0.78), int(r * 0.24)
        pts = [(cx, cy - R), (cx + r2, cy - r2), (cx + R, cy), (cx + r2, cy + r2),
               (cx, cy + R), (cx - r2, cy + r2), (cx - R, cy), (cx - r2, cy - r2)]
        d.polygon(pts, fill=white)
    return im.resize((size, size), Image.LANCZOS)

sizes = {"mipmap-mdpi": 48, "mipmap-hdpi": 72, "mipmap-xhdpi": 96,
         "mipmap-xxhdpi": 144, "mipmap-xxxhdpi": 192}
for folder, size in sizes.items():
    out = os.path.join(icons_dir, folder)
    os.makedirs(out, exist_ok=True)
    img = make(size)
    for name in ("ic_launcher.png", "ic_launcher_foreground.png", "ic_launcher_round.png"):
        img.save(os.path.join(out, name))
make(512).save(os.path.join(os.path.dirname(os.path.abspath(__file__)), f"clone-icon-{kind}.png"))
print("icons done", kind)
