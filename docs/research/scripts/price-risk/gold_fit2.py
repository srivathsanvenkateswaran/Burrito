import sys; sys.path.insert(0,"docs/research/methodology/analysis"); sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
import numpy as np, json
from gold_data import *; from h_ma import sma
import gold_fit1 as gf
D,C=gold_patched(); yr=yearfrac(D); gf.yr=yr
L=np.log(C)
def rollext(y,W):
    n=len(y); mn=np.empty(n); mx=np.empty(n)
    from collections import deque
    dq1=deque(); dq2=deque()
    for i in range(n):
        while dq1 and y[dq1[-1]]>=y[i]: dq1.pop()
        dq1.append(i)
        while dq2 and y[dq2[-1]]<=y[i]: dq2.pop()
        dq2.append(i)
        if W: 
            while dq1[0]<=i-W: dq1.popleft()
            while dq2[0]<=i-W: dq2.popleft()
        mn[i]=y[dq1[0]]; mx[i]=y[dq2[0]]
    return mn,mx
def stoch(y,W):
    mn,mx=rollext(y,W)
    with np.errstate(all='ignore'): return (y-mn)/(mx-mn)
res=[]
for startname,s in [('1980',D.index('1980-01-01') if '1980-01-01' in D else next(i for i,d in enumerate(D) if d>='1980-01-01')),('1968',0)]:
    Ls=L[s:]; Cs=C[s:]
    for n in [20,50,100,150,200,250,350,500,750,1000]:
        y=Ls-np.log(sma(Cs,n))
        for W in [250,500,750,1000,1250,1500,2000,2500,3750,5000,0]:
            r=np.full(len(C),np.nan); r[s:]=stoch(y,W)
            res.append((gf.score(r),'stochMA',startname,n,W))
    for W in [250,500,750,1000,1250,1500,2000,2500]:
        r=np.full(len(C),np.nan); r[s:]=stoch(Ls,W); res.append((gf.score(r),'stochP',startname,0,W))
res.sort()
for x in res[:25]: print(x)
