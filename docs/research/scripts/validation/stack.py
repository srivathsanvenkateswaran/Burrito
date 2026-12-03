import sys,glob
from PIL import Image, ImageDraw
files=sys.argv[2:]; out=sys.argv[1]
ims=[Image.open(f) for f in files]
w=max(i.width for i in ims)+80; h=sum(i.height for i in ims)
c=Image.new('RGB',(w,h),'black'); d=ImageDraw.Draw(c); y=0
for f,i in zip(files,ims):
    c.paste(i,(80,y)); d.text((2,y+8),f.split('_')[-1].split('.')[0],fill='yellow'); y+=i.height
c.save(out)
