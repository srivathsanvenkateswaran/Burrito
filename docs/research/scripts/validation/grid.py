import sys
from PIL import Image, ImageDraw
out=sys.argv[1]; cols=int(sys.argv[2]); scale=float(sys.argv[3]); files=sys.argv[4:]
ims=[Image.open(f) for f in files]; ims=[i.resize((int(i.width*scale),int(i.height*scale))) for i in ims]
w=max(i.width for i in ims); h=max(i.height for i in ims); rows=(len(ims)+cols-1)//cols
c=Image.new('RGB',(w*cols,h*rows),'black'); d=ImageDraw.Draw(c)
for k,(f,i) in enumerate(zip(files,ims)):
    x=(k%cols)*w; y=(k//cols)*h; c.paste(i,(x,y)); d.text((x+4,y+4),f.split('/')[-1],fill='yellow')
c.save(out)
