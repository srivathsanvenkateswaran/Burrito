import sys; sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
import numpy as np, json
F="research-local/video/frames/price-risk/g_787_chart.rgb"
a=np.fromfile(F,dtype=np.uint8).reshape(300,600,3).astype(int)
X0,Y0=1230,705
red=(a[:,:,0]>170)&(a[:,:,1]<120)&(a[:,:,2]<130)&(a[:,:,0]-a[:,:,1]>90)
# find axis: grid lines? print column counts
cols=red.sum(0)
xs=np.where(cols>0)[0]; print('red cols',xs.min(),xs.max())
# long vertical red line at right is the risk axis
print('cols with many red',[(x,int(cols[x])) for x in range(600) if cols[x]>150])
# y calibration: risk1 at y=722-705=17, risk0 at 991-705=286 (approx) -> refine using axis line extents
ax=[x for x in range(600) if cols[x]>150]
if ax:
    ys=np.where(red[:,ax[-1]])[0]; print('axis y range',ys.min(),ys.max())
out=[]
x1980=1253-X0; pxyr=11.67
for x in range(600):
    ys=np.where(red[:,x])[0]
    if len(ys)==0 or cols[x]>150: continue
    out.append((x,int(ys.min()),int(ys.max()),float(np.median(ys))))
json.dump(out,open('gold_digit_raw.json','w'))
print(len(out), out[:5], out[-5:])
