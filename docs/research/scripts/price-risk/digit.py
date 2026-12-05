import sys; sys.path.insert(0,"docs/research/methodology/analysis"); sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
import numpy as np, subprocess, sys
from PIL import Image
F="research-local/video/frames/price-risk/"
def digit(png,x0,x1,ytop,ybot,yr_at_x,px_per_yr,y1,y0,out):
    a=np.asarray(Image.open(F+png).convert('RGB')).astype(int)
    R,G,B=a[:,:,0],a[:,:,1],a[:,:,2]
    red=(R>170)&(G<125)&(B<135)&(R-G>80)
    rows=[]
    for x in range(x0,x1):
        ys=np.where(red[ytop:ybot,x])[0]
        if len(ys)==0 or len(ys)>0.8*(ybot-ytop): continue
        ys=ys+ytop
        t=yr_at_x[1]+(x-yr_at_x[0])/px_per_yr
        hi=(y0-ys.min())/(y0-y1); lo=(y0-ys.max())/(y0-y1)
        rows.append((t-0.5/px_per_yr,t+0.5/px_per_yr,lo,hi))
    with open(out,'w') as f:
        f.write('year_start,year_end,risk_lo,risk_hi\n')
        for r in rows: f.write('%.4f,%.4f,%.3f,%.3f\n'%r)
    return rows
if __name__=='__main__':
    r=digit('b24_45.png',1236,1850,440,840,(1306,2012.0),42.8,451,830,'btc_itc_risk_digitised.csv'); print('btc',len(r),r[0],r[-1])
    r=digit('s23_45.png',463,1775,380,950,(463,1930.0),13.956,391,945,'spx_itc_risk_digitised.csv'); print('spx',len(r),r[0],r[-1])
    import collections
    for nm in ['btc','spx']:
        rows=[l.strip().split(',') for l in open(nm+'_itc_risk_digitised.csv')][1:]
        by=collections.defaultdict(list)
        for a,b,lo,hi in rows: by[int(float(a)) if nm=='btc' else int(float(a))//5*5].append((float(lo),float(hi)))
        print(nm,' '.join('%d:%.2f-%.2f'%(k,min(x[0] for x in v),max(x[1] for x in v)) for k,v in sorted(by.items())))
