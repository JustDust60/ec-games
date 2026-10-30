#!/usr/bin/env python3
"""Compare optical evidence and the real hybrid on identical whole photographs.

The optical arm is an offline ablation of PUBLIC native crop/evidence exports.
It preserves the same global registration/QR gate and never becomes an HTTP
fallback. Independent labels come from the corpus, not the recognizer output.
"""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import tempfile

ROOT=Path(__file__).resolve().parents[1]


def sha(path):return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def optical(exported, policy):
    selected={}; unresolved=set(); uncertain_count=0
    for field in exported['fields']:
        marked=field['strong']>=policy['strong_area'] and field['broad_shape']
        uncertain=not marked and (field['strong']>policy['ambiguous_strong_area'] or
            field['weak']>policy['ambiguous_weak_area'] and field['broad_shape'])
        if uncertain:
            uncertain_count+=1;unresolved.add(field['coordinate'])
        if marked:selected.setdefault(field['field'],[]).append(field['value'])
    if (uncertain_count>=policy['global_uncertain_limit'] or
        uncertain_count>=policy['global_fraction_minimum_fields'] and uncertain_count>len(exported['fields'])*policy['global_uncertain_fraction']):
        return {'error':{'code':'photo_quality'}}
    result={'game':'life' if exported['template']=='DB2-L' else 'bats','life_mode':'finite',
        'cells':selected.get('cells',[]),'team':None,'mutation':None,'selection':None,'echo':None,'pace':None}
    choices=['team'] if result['game']=='life' else ['team','mutation','selection']
    if exported['template']=='DB2-E4':choices+=['echo','pace']
    for name in choices:
        values=selected.get(name,[])
        if len(values)==1 and name not in unresolved:result[name]=values[0]
        else:unresolved.add(name)
    if exported['template']=='DB2-E':unresolved.update(['echo','pace'])
    result['unresolved_fields']=sorted(unresolved)
    return {'draft':result}


def measure(sample,result):
    expected=sample['submission'];mode=sample.get('mode','clear')
    row={'id':sample['id'],'base_id':sample['base_id'],'template':sample['template'],
        'lighting':sample.get('lighting','procedural'),'mode':mode,'retake':'error'in result,
        'false_cells':0,'missed_cells':0,'wrong_choices':0,'wrong_team':False,'unassigned_team':False,
        'unexpected_unresolved_fields':0,'expected_legacy_review_fields':0,'unresolved_fields':0,
        'unclear_selected_fields':0,'exact':False}
    if row['retake']:
        row['reason']=result['error']['code'];return row
    actual=result['draft'];got=set(map(tuple,actual['cells']));want=set(map(tuple,expected['cells']))
    pending=set(actual.get('unresolved_fields',[]));legacy={'echo','pace'} if sample['template']=='DB2-E' else set()
    row.update(false_cells=len(got-want),missed_cells=len(want-got),
        wrong_choices=sum(actual.get(k)!=expected.get(k) for k in ['mutation','selection','echo','pace']),
        wrong_team=actual['team'] is not None and actual['team']!=expected['team'],
        unassigned_team=actual['team'] is None,unresolved_fields=len(pending),
        unexpected_unresolved_fields=len(pending-legacy),expected_legacy_review_fields=len(pending&legacy))
    if mode=='unclear':row['unclear_selected_fields']=len(got)+sum(actual.get(k)is not None for k in ['mutation','selection','echo','pace'])
    row['exact']=(not row['false_cells'] and not row['missed_cells'] and not row['wrong_choices'] and
        not row['wrong_team'] and not row['unassigned_team'] and not row['unexpected_unresolved_fields'])
    return row


def summary(rows):
    clear=[r for r in rows if r['mode']=='clear'];weak=[r for r in rows if r['mode']=='unclear']
    return {'sheets':len(rows),'clear_sheets':len(clear),'exact_clear_sheets':sum(r['exact'] for r in clear),
        'retakes_clear':sum(r['retake'] for r in clear),
        'false_cells_clear':sum(r['false_cells'] for r in clear),'missed_cells_clear':sum(r['missed_cells'] for r in clear),
        'wrong_choices_clear':sum(r['wrong_choices'] for r in clear),
        'wrong_teams':sum(r['wrong_team'] for r in rows),'unassigned_teams_clear':sum(r['unassigned_team'] for r in clear),
        'unexpected_unresolved_fields_clear':sum(r['unexpected_unresolved_fields'] for r in clear),
        'expected_legacy_review_fields':sum(r['expected_legacy_review_fields'] for r in rows),
        'unclear_sheets':len(weak),'unclear_fields_selected':sum(r['unclear_selected_fields'] for r in weak),
        'unclear_unresolved_fields':sum(r['unexpected_unresolved_fields'] for r in weak),
        'unclear_retakes':sum(r['retake'] for r in weak),'rows':rows}


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--manifest',required=True);parser.add_argument('--scanner',required=True)
    parser.add_argument('--policy',default=str(ROOT/'assets/scanner/recognizer-v3.json'))
    parser.add_argument('--split',choices=['train','validation','test'],required=True);parser.add_argument('--output',required=True)
    args=parser.parse_args();path=Path(args.manifest).resolve();source=json.loads(path.read_text())
    configuration=json.loads(Path(args.policy).read_text());groups={};rows={'optical_only':[],'hybrid':[]}
    for sample in source['samples']:
        previous=groups.setdefault(sample['base_id'],sample['split'])
        if previous!=sample['split']:raise ValueError('Base-sheet split leakage')
        if sample['split']!=args.split:continue
        with tempfile.TemporaryDirectory() as folder:
            command=subprocess.run([str(Path(args.scanner).resolve()),'--image',str(path.parent/sample['image']),
                '--export-crops',folder],text=True,capture_output=True)
            real=json.loads(command.stdout);export=Path(folder)/'crops.json'
            if export.exists():
                evidence=json.loads(export.read_text())
                if evidence['model_sha256']!=configuration['model_sha256']:
                    raise ValueError('Model artifact does not match the frozen comparison manifest')
                ablation=optical(evidence,configuration['policy'])
            else:ablation=real
            rows['optical_only'].append(measure(sample,ablation));rows['hybrid'].append(measure(sample,real))
    result={'domain':source.get('domain','synthetic'),'split':args.split,'manifest_sha256':sha(path),
        'scanner_sha256':sha(args.scanner),'policy_sha256':sha(args.policy),
        'method':'offline optical ablation of exact native evidence; hybrid is actual native CLI; shared global gates; no runtime opt-out',
        'evaluation_changes_runtime':False,'real_photos_validated':False,
        **{key:summary(value) for key,value in rows.items()}}
    Path(args.output).write_text(json.dumps(result,indent=2)+'\n')
    print(json.dumps({k:({a:b for a,b in v.items() if a!='rows'} if k in rows else v) for k,v in result.items()}))


if __name__=='__main__':main()
