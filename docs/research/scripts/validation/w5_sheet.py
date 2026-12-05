"""Contact sheets of keyframes with timestamps. python3 w5_sheet.py <framedir> [cols rows]"""
import sys, os
from PIL import Image, ImageDraw
d = sys.argv[1]; cols = int(sys.argv[2]) if len(sys.argv) > 2 else 4; rows = int(sys.argv[3]) if len(sys.argv) > 3 else 4
times = [l.split() for l in open(os.path.join(d, 'times.txt'))]
files = [(float(t), os.path.join(d, 'k_%04d.jpg' % (int(n) + 1))) for n, t in times]
files = [f for f in files if os.path.exists(f[1])]
# drop near-duplicate consecutive frames
out = []; prev = None
for t, f in files:
    im = Image.open(f).convert('L').resize((48, 27))
    px = list(im.getdata())
    if prev is not None and sum(abs(a - b) for a, b in zip(px, prev)) / len(px) < 4:
        continue
    out.append((t, f)); prev = px
w, h = Image.open(out[0][1]).size
per = cols * rows
for s in range(0, len(out), per):
    sheet = Image.new('RGB', (cols * w, rows * (h + 18)), 'white')
    dr = ImageDraw.Draw(sheet)
    for k, (t, f) in enumerate(out[s:s + per]):
        x, y = (k % cols) * w, (k // cols) * (h + 18)
        sheet.paste(Image.open(f), (x, y + 18))
        dr.text((x + 4, y + 2), '%d  %02d:%02d' % (int(t), int(t) // 60, int(t) % 60), fill='black')
    sheet.save(os.path.join(d, 'sheet_%02d.jpg' % (s // per)), quality=80)
print(len(files), 'frames ->', len(out), 'distinct;', (len(out) + per - 1) // per, 'sheets')
