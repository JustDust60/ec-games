#!/usr/bin/env python3
"""Generate camera photographs, export native inputs, and evaluate whole sheets.

Training and related camera views share a base-sheet split. Current real-photo
experiments are development only and are never relabeled as synthetic holdout.
"""
import argparse
import hashlib
import json
from pathlib import Path
import random
import subprocess
import tempfile

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from synthetic_data import ROOT, GEOMETRY, SIZE, blank_form, field_definitions, perspective, box_pixels

FAMILIES = {'train': ['warm-gradient', 'side-shadow', 'flash'],
            'validation': ['crease', 'cool-gradient'], 'test': ['cross-shadow', 'daylight']}
TEMPLATES = ['DB2-L', 'DB2-E4', 'DB2-E']
PREPROCESS = 'registered-gray64-v1'


def digest(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def printed_blank(template, forms_dir):
    if not forms_dir:
        return blank_form(template)
    if template != 'DB2-E4':
        return blank_form(template, forms_dir)
    with tempfile.TemporaryDirectory() as folder:
        prefix = str(Path(folder)/'page')
        subprocess.run(['pdftoppm','-singlefile','-scale-to-x','840','-scale-to-y','1188',
                        '-png',str(ROOT/'output/pdf/bats-form-v4.pdf'),prefix],check=True,capture_output=True)
        return Image.open(prefix+'.png').convert('L')


def draw_mark(page, bbox, rng, unclear=False):
    x,y,w,h = bbox
    margin = rng.uniform(.10,.24)
    left,top,right,bottom = box_pixels([x+w*margin,y+h*margin,w*(1-2*margin),h*(1-2*margin)])
    color = rng.randint(172,218) if unclear else rng.randint(0,45)
    ImageDraw.Draw(page).rounded_rectangle([left,top,right,bottom], radius=rng.randint(0,3),fill=color)


def camera(page, rng, family):
    values = np.asarray(page).astype(np.float32)
    yy,xx = np.mgrid[0:1:complex(SIZE[1]),0:1:complex(SIZE[0])]
    illumination = rng.uniform(.78,1.) - rng.uniform(.04,.20)*xx - rng.uniform(0,.12)*yy
    if family in ['side-shadow','cross-shadow','crease']:
        center = rng.uniform(.1,.9)
        width = rng.uniform(.018,.13) if family == 'crease' else rng.uniform(.09,.23)
        illumination -= rng.uniform(.06,.25)*np.exp(-((xx-center)/width)**2)
    if family == 'cross-shadow':
        illumination -= .13*np.exp(-((yy-rng.uniform(.2,.8))/.12)**2)
    if family == 'flash':
        illumination += .24*np.exp(-((xx-.5)**2+(yy-.35)**2)/.10)
    if family == 'cool-gradient':
        illumination += .10*yy
    if family == 'daylight':
        illumination += .06*xx
    noise = np.random.default_rng(rng.getrandbits(64)).normal(0,rng.uniform(.3,1.8),values.shape)
    values = np.clip(values*illumination+noise,0,255).astype(np.uint8)
    page = Image.fromarray(values).filter(ImageFilter.GaussianBlur(rng.uniform(.05,.65)))
    photo,_ = perspective(page,rng,True,rng.choice([0,0,0,90,180,270]))
    if family in ['cool-gradient','cross-shadow','daylight']:
        angle = rng.choice([-1,1]) * (rng.uniform(1.,2.5) if family=='cool-gradient' else rng.uniform(3.5,5.5))
        photo = photo.rotate(angle,resample=Image.Resampling.BILINEAR,expand=True,fillcolor=145)
    return photo


def pattern_split(submission, template):
    pattern = {k:submission[k] for k in ['cells','mutation','selection','echo','pace']}
    pattern['cells'] = sorted(pattern['cells'])
    signature = json.dumps(pattern,sort_keys=True)
    if template == 'DB2-E':
        index = (submission['mutation']-1)*3+submission['selection']-1
        bucket = 9 if index==8 else 7 if index==7 else 0
    else:
        bucket = int(hashlib.sha256(signature.encode()).hexdigest()[:8],16)%10
    return ('train' if bucket<7 else 'validation' if bucket<9 else 'test'), signature


def generate(args):
    root = Path(args.output).resolve(); root.mkdir(parents=True,exist_ok=True)
    if any(root.iterdir()):
        raise SystemExit(f'Dataset output is not empty: {root}. Choose a new directory; existing data was not changed.')
    rng = random.Random(args.seed)
    blanks = {t:printed_blank(t,args.forms_dir) for t in TEMPLATES}
    samples = []
    for i in range(args.count):
        split = 'train' if i%10<7 else 'validation' if i%10<9 else 'test'
        template = TEMPLATES[i%3]
        base_id = f'camera-{args.seed}-{i:06d}'
        submission = {'team':rng.randint(1,6),'game':'life' if template=='DB2-L' else 'bats',
                      'life_mode':'finite','cells':[], 'mutation':None,'selection':None,'echo':None,'pace':None}
        for attempt in range(10000):
            if template == 'DB2-L':
                submission['cells'] = rng.sample([[x,y] for y in range(8) for x in range(8)],rng.randint(1,12))
            else:
                for key in ['mutation','selection'] + (['echo','pace'] if template=='DB2-E4' else []):
                    submission[key] = rng.randint(1,3)
            assigned, signature = pattern_split(submission,template)
            if assigned == split: break
        else: raise ValueError('Could not sample an isolated mark pattern')
        page = blanks[template].copy()
        labels = {}
        # Clear supported sheets form the main corpus; weak fills are deliberately
        # unresolved examples, never forced positive/negative training labels.
        mode = 'unclear' if args.include_unclear and i%11==10 else 'clear'
        if args.quality_set:
            mode = 'reject'
            if i%2==0: ImageDraw.Draw(page).rectangle(box_pixels([6,6,8,8]),fill=255)
        for f in field_definitions(template):
            marked = f['value'] in submission['cells'] if f['field']=='cells' else f['value']==submission[f['field']]
            if marked: draw_mark(page,f['bbox_mm'],rng,mode=='unclear' and f['field']!='team')
            labels[(f['field'],json.dumps(f['value']))] = {'marked':marked,'ambiguous':mode=='reject' or mode=='unclear' and marked and f['field']!='team'}
        # Obsolete attempt markings are independent nuisance ink only.
        if 'attempt' in GEOMETRY['templates'][template]['fields']:
            for choice in GEOMETRY['templates'][template]['fields']['attempt']['choices']:
                if rng.random()<.4: draw_mark(page,choice['bbox_mm'],rng)
        for variant in range(args.variants):
            directory = root/split/f'{base_id}-v{variant}'; directory.mkdir(parents=True,exist_ok=True)
            family = rng.choice(FAMILIES[split])
            photo = camera(page,rng,family)
            if mode=='reject' and i%2: photo=photo.filter(ImageFilter.GaussianBlur(6.))
            path = directory/'sheet.jpg'
            photo.save(path,quality=rng.randint(76,97),subsampling=0)
            native = directory/'native'
            process = subprocess.run([str(Path(args.scanner).resolve()),'--image',str(path),'--export-crops',str(native)],
                                     text=True,capture_output=True)
            result = json.loads(process.stdout) if process.stdout.strip() else {'error':{'code':'cli_failure','message':process.stderr}}
            fields = []
            crop_manifest = native/'crops.json'
            if crop_manifest.exists():
                exported = json.loads(crop_manifest.read_text())
                for field in exported['fields']:
                    label = labels[(field['field'],json.dumps(field['value']))]
                    fields.append({**field,**label,'split':split,'preprocessing':exported['preprocessing'],
                        'image':str((native/field['image']).relative_to(root)),
                        'tensor':str((native/field['tensor']).relative_to(root))})
            samples.append({'id':directory.name,'base_id':base_id,'split':split,'template':template,
                'image':str(path.relative_to(root)),'image_sha256':digest(path),'lighting':family,
                'mode':mode,'pattern_signature':signature,'submission':submission,'fields':fields,'development_read':({'error':result['error']} if 'error' in result else {'draft':result['draft']})})
    manifest = {'version':3,'generator':'native-camera-v3','seed':args.seed,'domain':'synthetic',
        'printed_forms':'exact_local_pdfs' if args.forms_dir else 'procedural_geometry',
        'preprocessing':PREPROCESS,'scanner_sha256':digest(args.scanner),'lighting_families':FAMILIES,
        'real_photos_validated':False,'samples':samples}
    (root/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
    print(json.dumps({'samples':len(samples),'native_crops':sum(len(s['fields']) for s in samples),
        'development_preparation_rejects':sum('error' in s['development_read'] for s in samples if s['split']!='test'),
        'test_labels_not_scored':True,'domain':'synthetic'}))


def evaluate(args):
    manifest_path = Path(args.manifest).resolve(); source = json.loads(manifest_path.read_text())
    groups = {}
    rows = []
    for sample in source['samples']:
        previous = groups.setdefault(sample['base_id'],sample['split'])
        if previous != sample['split']: raise ValueError('Related base sheets leak across splits')
        if sample['split'] != args.split: continue
        command = subprocess.run([str(Path(args.scanner).resolve()),'--image',str(manifest_path.parent/sample['image'])],text=True,capture_output=True)
        result = json.loads(command.stdout)
        row = {'id':sample['id'],'template':sample['template'],'lighting':sample['lighting'],
            'mode':sample['mode'],'rejected':command.returncode!=0,'false_cells':0,'missed_cells':0,
            'wrong_team':False,'unassigned_team':False,'wrong_choices':0,'unresolved':0,'unexpected_unresolved':0,'unclear_selected_fields':0,'exact':False}
        if command.returncode:
            row['reason'] = result.get('error',{}).get('code')
        else:
            actual = result['draft']; expected = sample['submission']
            cells = set(map(tuple,actual['cells'])); correct = set(map(tuple,expected['cells']))
            row.update(false_cells=len(cells-correct),missed_cells=len(correct-cells),
                wrong_team=actual['team'] is not None and actual['team']!=expected['team'],
                unassigned_team=actual['team'] is None,unresolved=len(actual.get('unresolved_fields',[])),
                wrong_choices=sum(actual.get(k)!=expected.get(k) for k in ['mutation','selection','echo','pace']),
                elapsed_ms=result['stats']['elapsed_ms'])
            expected_review = {'echo','pace'} if sample['template']=='DB2-E' else set()
            row['unexpected_unresolved'] = len(set(actual.get('unresolved_fields',[]))-expected_review)
            if sample['mode']=='unclear':
                row['unclear_selected_fields'] = len(actual['cells']) + sum(actual.get(k) is not None for k in ['mutation','selection','echo','pace'])
            row['exact'] = (not row['wrong_team'] and not row['unassigned_team'] and not row['false_cells']
                and not row['missed_cells'] and not row['wrong_choices'] and not row['unexpected_unresolved'])
        rows.append(row)
    report = {'domain':source.get('domain','synthetic'),'split':args.split,'scanner_sha256':digest(args.scanner),
        'manifest_sha256':digest(manifest_path),'sheets':len(rows),'exact':sum(r['exact'] for r in rows),
        'rejected':sum(r['rejected'] for r in rows),
        'expected_retakes':sum(r['mode']=='reject' and r['rejected'] for r in rows),
        'accepted_unusable':sum(r['mode']=='reject' and not r['rejected'] for r in rows),'wrong_teams':sum(r['wrong_team'] for r in rows),
        'false_cells':sum(r['false_cells'] for r in rows if r['mode']=='clear'),'missed_cells':sum(r['missed_cells'] for r in rows if r['mode']=='clear'),
        'wrong_choices':sum(r['wrong_choices'] for r in rows if r['mode']=='clear'),'unassigned_teams':sum(r['unassigned_team'] for r in rows),
        'unresolved_fields':sum(r['unresolved'] for r in rows),
        'unexpected_unresolved_fields':sum(r['unexpected_unresolved'] for r in rows),
        'clear_sheets':sum(r['mode']=='clear' for r in rows),'clear_exact':sum(r['exact'] and r['mode']=='clear' for r in rows),
        'clear_retakes':sum(r['mode']=='clear' and r['rejected'] for r in rows),
        'unclear_sheets':sum(r['mode']=='unclear' for r in rows),
        'unclear_reviewed_or_retaken':sum(r['mode']=='unclear' and (r['rejected'] or r['unexpected_unresolved']>0) for r in rows),
        'unclear_selected_fields':sum(r['unclear_selected_fields'] for r in rows),
        'unselected_intended_cells_on_unclear_sheets':sum(r['missed_cells'] for r in rows if r['mode']=='unclear'),'rows':rows,'real_photos_validated':False}
    Path(args.output).write_text(json.dumps(report,indent=2)+'\n'); print(json.dumps({k:v for k,v in report.items() if k!='rows'}))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest='command',required=True)
    gen = sub.add_parser('generate');gen.set_defaults(run=generate)
    gen.add_argument('--output',required=True);gen.add_argument('--scanner',required=True)
    gen.add_argument('--count',type=int,default=120);gen.add_argument('--variants',type=int,default=2)
    gen.add_argument('--quality-set',action='store_true');gen.add_argument('--seed',type=int,default=6103);gen.add_argument('--forms-dir');gen.add_argument('--include-unclear',action='store_true')
    ev = sub.add_parser('evaluate');ev.set_defaults(run=evaluate)
    ev.add_argument('--manifest',required=True);ev.add_argument('--scanner',required=True)
    ev.add_argument('--split',choices=['train','validation','test'],required=True);ev.add_argument('--output',required=True)
    args = parser.parse_args()
    if args.command=='generate' and (args.count<1 or args.variants<1):parser.error('count and variants must be positive')
    args.run(args)


if __name__=='__main__':main()
