import collections
OUT='docs/research/validation/final/'
def render(vid,title,total,noequiv,unchanged,unchanged_note,rows,gaps,regs,intro=''):
    n=len(rows)
    assert total==noequiv+unchanged+n,(vid,total,noequiv,unchanged,n)
    mb=sum(1 for r in rows if r[7]=='MATCH'); ma=sum(1 for r in rows if r[8]=='MATCH')
    cnt=collections.Counter(r[8] for r in rows)
    s=f'# {title}\n\n'
    s+=f'Counts: total {total}; NO-EQUIV {noequiv}; unchanged MATCH (not recomputed) {unchanged}; re-scored {n}. Among re-scored: MATCH before {mb}, after {ma}. Verdict after: '+', '.join(f'{k} {v}' for k,v in sorted(cnt.items(),key=lambda x:-x[1]))+'.\n\n'
    if unchanged_note: s+=unchanged_note+'\n\n'
    if intro: s+=intro+'\n\n'
    s+='| # | Metric | Asset | As-of | Ben | Burrito before | Burrito after | Verdict before | Verdict after | Family | Note |\n|---|---|---|---|---|---|---|---|---|---|---|\n'
    for r in rows: s+='| '+' | '.join(str(x) for x in r)+' |\n'
    s+='\n## Remaining gaps\n'+''.join(f'- {g}\n' for g in gaps)
    s+='\n## Regressions\n'+''.join(f'- {g}\n' for g in regs)
    open(OUT+vid+'.md','w').write(s)
    return f'{vid}: total {total}; NO-EQUIV {noequiv}; unchanged MATCH {unchanged}; re-scored {n}; MATCH before {mb} -> after {ma}; '+', '.join(f'{k} {v}' for k,v in sorted(cnt.items(),key=lambda x:-x[1]))

