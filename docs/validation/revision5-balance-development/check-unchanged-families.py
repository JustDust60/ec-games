#!/usr/bin/env python3
"""Literal public-HTTP crosschecks after a branch-only generator change."""
import argparse
import gzip
import hashlib
import json
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'revision5-evidence'))
from owned_server import OwnedServer

PHYSICAL = ('width','height','start','target','target_radius','walls','runes','food','hunger','target_arrivals')


def digest(value):
    return hashlib.sha256(json.dumps(value,sort_keys=True,separators=(',',':')).encode()).hexdigest()


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    for name in ('binary','app-root','plan','output'):
        parser.add_argument('--'+name,required=True,type=Path)
    args=parser.parse_args()
    plan=json.loads(args.plan.read_text())
    assert plan['phase']=='development' and len(plan['cases'])==6
    args.output.mkdir(exist_ok=False,parents=True)
    manifest={'phase':'development','plan':plan,'plan_sha256':hashlib.sha256(args.plan.read_bytes()).hexdigest(),'client_sha256':hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),'binary_sha256':hashlib.sha256(args.binary.read_bytes()).hexdigest(),'complete':False,'outcomes_verified':False}
    assert manifest['binary_sha256']==plan['candidate']['binary_sha256']
    server=OwnedServer(args.binary,args.app_root,args.output/'server.log',request_timeout=30)
    rows=[]
    try:
        with server:
            for case in plan['cases']:
                request={'controller':'recurrent','generator':'balanced_castle','search':{'generations':128},'family':case['family'],'seed':case['seed'],'recipe':dict(zip(('mutation','selection','echo','pace'),case['recipe'])),'seeds':case['starts'],'replay':False}
                response=server.call(request);result=response['result']
                rows.append({'request':request,'response':response})
                counts=[r['arrivals']for r in result['repeats']]
                assert result['engine_fingerprint']==plan['candidate']['engine_fingerprint']
                assert counts==case['expected_repeats'] and sorted(counts)[1]==result['median_arrivals']
                assert digest({k:result['course'][k]for k in PHYSICAL})==case['expected_physical_digest']
                assert result['budgets']['generations']==128 and len(result['progress'])==384
        manifest['complete']=True
    finally:
        manifest['owned_server_stopped']=server.stopped
        manifest['completed_records']=len(rows)
        with gzip.open(args.output/'records.json.gz','wt')as stream:json.dump(rows,stream,separators=(',',':'))
        (args.output/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
    print(json.dumps({'records':len(rows),'literal_matches':manifest['complete'],'owned_server_stopped':manifest['owned_server_stopped']}))


if __name__=='__main__':
    main()
