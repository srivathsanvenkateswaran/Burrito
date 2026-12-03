import sys; sys.path.insert(0,"docs/research/methodology/analysis"); sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
import numpy as np
b=np.array([list(map(float,l.split(','))) for l in open('gold_itc_risk_digitised.csv').read().split('\n')[1:] if l]); t=(b[:,0]+b[:,1])/2
def ext(lo,hi,kind):
    m=(t>lo)&(t<hi); i=np.argmax(b[m,3]) if kind=='max' else np.argmin(b[m,2]); return t[m][i]
X=[];Y=[]
for true,k,lo,hi in [(1982.47,'min',1981.8,1982.9),(1983.12,'max',1982.6,1983.6),(1985.15,'min',1984.6,1985.6),(1999.75,'max',1999.3,2000.2),(2008.82,'min',2008.4,2009.2),(2011.65,'max',2011.2,2012.0),(2013.49,'min',2013.1,2013.9),(2015.96,'min',2015.5,2016.3),(2020.6,'max',2020.2,2021.0),(2022.75,'min',2022.3,2023.2)]:
    g=ext(lo,hi,k); X.append(g);Y.append(true); print(true,k,round(g,3),round(true-g,3))
A=np.polyfit(X,Y,1); print('true = %.5f*t %+.3f'%tuple(A),np.round(np.polyval(A,X)-Y,2))
