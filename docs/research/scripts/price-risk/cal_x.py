import sys; sys.path.insert(0,"docs/research/methodology/analysis"); sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
import numpy as np
def load(nm): return np.array([list(map(float,l.split(','))) for l in open(nm+'_itc_risk_digitised.csv').read().split('\n')[1:] if l])
b=load('btc'); t=(b[:,0]+b[:,1])/2
def ext(lo,hi,kind):
    m=(t>lo)&(t<hi); i=np.argmax(b[m,3]) if kind=='max' else np.argmin(b[m,2]); return t[m][i]
ev=[(2011.44,'max',2011,2012),(2013.27,'max',2012.8,2013.6),(2013.92,'max',2013.6,2014.3),(2015.04,'min',2014.5,2015.5),(2017.96,'max',2017.5,2018.5),(2018.96,'min',2018.5,2019.3),(2019.49,'max',2019.2,2019.8),(2020.20,'min',2019.9,2020.5),(2021.28,'max',2020.9,2021.6),(2022.89,'min',2022.5,2023.2)]
X=[];Y=[]
for true,k,lo,hi in ev:
    g=ext(lo-0.3,hi+0.1,k); X.append(g); Y.append(true); print(true,k,'digit t',round(g,3),'diff',round(true-g,3))
A=np.polyfit(X,Y,1); print('fit true = %.5f*t + %.3f'%tuple(A), 'resid',np.round(np.polyval(A,X)-Y,3))
s=load('spx'); ts=(s[:,0]+s[:,1])/2
def exts(lo,hi,kind):
    m=(ts>lo)&(ts<hi); i=np.argmax(s[m,3]) if kind=='max' else np.argmin(s[m,2]); return ts[m][i]
for true,k,lo,hi in [(1932.42,'min',1931.5,1933.5),(1974.76,'min',1974,1975.5),(1987.65,'max',1986.5,1988),(1987.9,'min',1987.6,1988.5),(2002.77,'min',2002,2003.5),(2009.18,'min',2008.5,2009.8),(2020.23,'min',2019.8,2020.6),(2022.78,'min',2022.3,2023.1)]:
    g=exts(lo,hi,k); print('spx',true,k,round(g,3),round(true-g,3))
