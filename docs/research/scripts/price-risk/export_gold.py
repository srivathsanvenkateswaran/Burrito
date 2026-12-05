import sys; sys.path.insert(0,"docs/research/methodology/analysis"); sys.path.append("~/Library/Python/3.9/lib/python/site-packages")
import gold_fit1 as gf
with open('gold_itc_risk_digitised.csv','w') as f:
    f.write('year_start,year_end,risk_lo,risk_hi\n')
    for t0,t1,lo,hi in gf.OBS: f.write('%.4f,%.4f,%.3f,%.3f\n'%(t0,t1,lo,hi))
print(len(gf.OBS))
