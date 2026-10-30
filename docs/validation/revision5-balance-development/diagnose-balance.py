import pathlib,json,gzip,collections,statistics,math
here=pathlib.Path(__file__).resolve().parent
base=here.parent/'revision5-evidence/frozen-evaluation'
rows=[json.loads(l) for l in gzip.open(base/'records.jsonl.gz','rt')]
summary=[]
for file in sorted(base.glob('course-*.json')):
 c=json.load(open(file));w,h=c['width'],c['height'];start=tuple(c['start']);goal=c['target'];dirs=[(1,0),(1,1),(0,1),(-1,1),(-1,0),(-1,-1),(0,-1),(1,-1)]
 blocked=lambda x,y: not(0<=x<=w and 0<=y<=h) or any(rx<=x<=rx+rw and ry<=y<=ry+rh for rx,ry,rw,rh in c['walls'])
 queue=collections.deque([start]);parent={start:None};end=None
 while queue:
  p=queue.popleft()
  if (p[0]-goal[0])**2+(p[1]-goal[1])**2<=c['target_radius']**2:end=p;break
  for dx,dy in dirs:
   q=(p[0]+dx,p[1]+dy)
   if q not in parent and not blocked(*q):parent[q]=p;queue.append(q)
 path=[]
 while end is not None:path.append(end);end=parent[end]
 path.reverse();hunger=c['hunger']['initial'];peak=hunger;eaten=set();rune_cells=0
 for x,y in path[1:]:
  rune=any(rx<=x<=rx+rw and ry<=y<=ry+rh for rx,ry,rw,rh in c['runes']);rune_cells+=rune
  hunger+=.5+.1+c['hunger']['rune_cost']*rune;peak=max(peak,hunger)
  for i,f in enumerate(c['food']):
   if i not in eaten and (x-f['position'][0])**2+(y-f['position'][1])**2<=f['radius']**2:eaten.add(i);hunger=max(0,hunger-c['hunger']['food_relief'])
 matches=[r for r in rows if r['family']==c['family'] and r['map_seed']==c['seed']];scores=[r['result']['median_arrivals'] for r in matches]
 grouped={field:{str(level):round(statistics.median(r['result']['median_arrivals'] for r in matches if r['recipe'][field]==level),2) for level in (1,2,3)} for i,field in enumerate(('mutation','selection','echo','pace'))}
 summary.append({'id':c['id'],'room_route':c['qualification']['room_route'],'edges':c['qualification']['room_edges'],'shortest_unit_steps':len(path)-1,'slow_horizon_slack':192-(len(path)-1),'foods':len(c['food']),'runes':len(c['runes']),'shortest_route_rune_cells':rune_cells,'shortest_route_food_pickups':len(eaten),'slow_echo1_shortest_witness_peak_hunger':round(peak,3),'slow_echo1_shortest_witness_feasible':len(path)-1<=192 and peak<=180,'median_score':statistics.median(scores),'at_least75':sum(n>=75 for n in scores),'total':len(scores),'marginal_medians':grouped})
out={'scope':'Read-only mechanical diagnosis of failed frozen evaluation; now development evidence, not new holdout. Witness path is diagnostic only and never supplied to controllers.','source_fingerprint':'452fda2c3e99738a66879dc24abd6593e45ca2b39329aedae0a58bbc22f9d027','maps':summary}
p=here/'diagnosis.json';p.write_text(json.dumps(out,indent=2)+'\n');print(json.dumps(out,indent=2))
