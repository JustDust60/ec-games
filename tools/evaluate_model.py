#!/usr/bin/env python3
"""Evaluate local weights/camera plumbing on a labeled synthetic manifest."""
import argparse
import hashlib
import os
import tempfile
import json
from pathlib import Path
import statistics
import subprocess
import time

import numpy as np
import onnxruntime as ort
from PIL import Image


def equivalent(actual, expected):
    return (all(actual.get(field) == expected.get(field) for field in ["team","game","mutation","selection","echo","pace"])
            and actual.get("life_mode", "finite") == expected.get("life_mode", "finite")
            and sorted(actual.get("cells", [])) == sorted(expected.get("cells", [])))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--manifest", required=True)
    parser.add_argument("--model", default="models/omr_model.onnx")
    parser.add_argument("--split", choices=["train","validation","test","all"], default="test")
    parser.add_argument("--native-binary", help="also evaluate whole-sheet recognition through ec-games-scan")
    parser.add_argument("--output")
    args = parser.parse_args()
    path = Path(args.manifest).resolve(); root = path.parent
    manifest = json.loads(path.read_text())
    samples = [s for s in manifest["samples"] if args.split=="all" or s["split"]==args.split]
    options = ort.SessionOptions(); options.intra_op_num_threads = 2
    session = ort.InferenceSession(args.model, sess_options=options, providers=["CPUExecutionProvider"])
    fields=errors=ambiguous=sheet_errors=identity_errors=obsolete_fields=0
    native_parity=[]; neural_exact=0; neural_false=neural_missed=neural_wrong_teams=0
    model_digest=hashlib.sha256(Path(args.model).read_bytes()).hexdigest()
    results=[]; neural_times=[]
    for sample in samples:
        values=[]
        # Historical v1 datasets remain readable, but obsolete printed attempt
        # crops no longer affect application-relevant accuracy or identity.
        active_fields = [field for field in sample["fields"] if field["field"] != "attempt"]
        obsolete_fields += len(sample["fields"]) - len(active_fields)
        for field in active_fields:
            image_path=(root/field.get("tensor",field["image"])).resolve()
            if not image_path.is_relative_to(root): raise ValueError("Unsafe crop/tensor path")
            if field.get("tensor"):
                if field.get("preprocessing") != "registered-gray64-v1": raise ValueError("Unknown native tensor preprocessing")
                data=np.fromfile(image_path,dtype='<f4')
                if data.size!=4096 or not np.all(np.isfinite(data)) or np.any(np.abs(data)>1.00001):
                    raise ValueError("Invalid native tensor")
                values.append(data.reshape(64,64))
            else:
                image=Image.open(image_path).convert("L").resize((64,64),Image.Resampling.BILINEAR)
                values.append((np.asarray(image).astype(np.float32)/255.0-.5)/.5)
        if not values:
            results.append({"id":sample["id"],"unprepared":True})
            continue
        tensor=np.stack(values)[:,None,:,:]
        before=time.perf_counter()
        logits=session.run(None,{session.get_inputs()[0].name:tensor})[0].ravel()
        neural_times.append((time.perf_counter()-before)*1000)
        # Threshold raw logits at zero. No extra/double sigmoid is involved.
        wrong=[]
        for field,logit in zip(active_fields,logits):
            if field.get("ambiguous",False): ambiguous+=1;continue
            fields+=1
            if bool(logit>=0)!=field["marked"]:
                errors+=1;wrong.append(field.get("coordinate",field["field"]))
                identity_errors+=int(field["field"] == "team")
        sheet_errors+=int(bool(wrong))
        selected={}
        for field,logit in zip(active_fields,logits):
            if logit>=0: selected.setdefault(field['field'],[]).append(field['value'])
        predicted={"game":sample['submission']['game'],"life_mode":"finite","cells":selected.get('cells',[])}
        for key in ['team','mutation','selection','echo','pace']:
            choices=selected.get(key,[]);predicted[key]=choices[0] if len(choices)==1 else None
        neural_exact+=int(equivalent(predicted,sample['submission']))
        got=set(map(tuple,predicted['cells']));want=set(map(tuple,sample['submission']['cells']))
        neural_false+=len(got-want);neural_missed+=len(want-got)
        neural_wrong_teams+=int(predicted['team'] is not None and predicted['team']!=sample['submission']['team'])
        result={"id":sample["id"],"crop_model_errors":wrong,"neural_submission":predicted}
        if args.native_binary:
            environment=dict(os.environ,EC_GAMES_MODEL=str(Path(args.model).resolve()),EC_GAMES_MODEL_SHA256=model_digest)
            with tempfile.TemporaryDirectory() as directory:
                command=subprocess.run([args.native_binary,"--image",str(root/sample["image"]),"--export-crops",directory],capture_output=True,text=True,env=environment)
                native=json.loads(command.stdout)
                exported=Path(directory)/'crops.json'
                if exported.exists() and all(f.get('tensor') for f in active_fields):
                    native_fields=json.loads(exported.read_text())['fields']
                    probabilities={(f['field'],json.dumps(f['value'])):f['probability'] for f in native_fields}
                    for field,logit in zip(active_fields,logits):
                        probability=1/(1+np.exp(-float(np.clip(logit,-80,80))))
                        native_parity.append(abs(probability-probabilities[(field['field'],json.dumps(field['value']))]))
            result["scanner"]=native
            result["scanner_exact_submission"]=bool(command.returncode==0 and equivalent(native["draft"],sample["submission"]) and not native['draft'].get('unresolved_fields',[]))
        results.append(result)
    report={"domain":"synthetic","real_photos_validated":False,"split":args.split,"sheets":len(samples),
            "nonambiguous_fields":fields,"ambiguous_fields_excluded":ambiguous,"field_errors":errors,
            "obsolete_attempt_fields_excluded":obsolete_fields,
            "field_accuracy":None if not fields else 1-errors/fields,
            "model_sha256":model_digest,"neural_exact_sheets":neural_exact,"neural_false_cells":neural_false,
            "neural_missed_cells":neural_missed,"neural_wrong_teams":neural_wrong_teams,
            "native_probability_max_abs_error":max(native_parity) if native_parity else None,"identity_field_errors":identity_errors,
            "sheets_with_any_crop_model_error":sheet_errors,"neural_batch_p50_ms":statistics.median(neural_times)if neural_times else None,
            "timing_excludes":"crop preprocessing, phone transfer, rendering; native CLI runs are fresh processes",
            "results":results}
    if args.native_binary:
        report["scanner_exact_sheets"]=sum(r.get("scanner_exact_submission",False)for r in results)
    text=json.dumps(report,ensure_ascii=False,indent=2)+"\n"
    if args.output: Path(args.output).write_text(text)
    print(text)


if __name__=="__main__":main()
