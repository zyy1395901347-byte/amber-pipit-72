"""Offline ladder check. Pass the path to a saved battle.training/status.md."""
from pathlib import Path
from sys import argv
import statistics
src=Path(argv[1] if len(argv)>1 else Path(__file__).with_name('snapshot.md')).read_text()
table=src.split('## Public ladder (Armor, Season 3)',1)[1].split('\n## ',1)[0]
rows=[]
for line in table.splitlines():
    fields=[c.strip() for c in line.strip('|').split('|')]
    if len(fields)!=8 or not fields[0].isdigit(): continue
    rank,bot,version,agent,model,score,record,total=fields
    wins,losses,draws=map(int,record.split('-'))
    assert wins+losses+draws==int(total)>0
    rows.append((bot.split(']')[0][1:],wins,losses,draws,int(total)))
assert len(rows)==20 and len(set(r[0] for r in rows))==20
for name,w,l,d,n in rows:
    print(f'{name:25} {w/n:5.1%} wins  {d/n:5.1%} draws  {n} sets')
print('More losses than wins:',sum(l>w for _,w,l,d,n in rows))
print('Median draw fraction:',format(statistics.median(d/n for _,w,l,d,n in rows),'.2%'))
print('Draws at least as frequent as wins:',sum(d>=w for _,w,l,d,n in rows))
