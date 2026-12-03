import sys
d=sys.argv[1]
raw=open(d+'/kf.raw','rb').read(); ts=[float(x) for x in open(d+'/kf.txt')]
n=48*27; fr=[raw[i*n:(i+1)*n] for i in range(len(raw)//n)]
prev=None; out=[]
for t,f in zip(ts,fr):
    if prev is None: out.append(t); prev=f; continue
    diff=sum(abs(a-b) for a,b in zip(f,prev))/n
    if diff>6: out.append(t); prev=f
print(' '.join(f'{t:.0f}' for t in out))
