#!/usr/bin/env python3
"""Evaluate local weights/camera plumbing on a labeled synthetic manifest."""
import argparse
import json
from pathlib import Path
import statistics
import subprocess
import time

import numpy as np
import onnxruntime as ort
from PIL import Image


def equivalent(actual, expected):
    return (all(actual.get(field) == expected.get(field) for field in ["team","game","mutation","selection"])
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
    results=[]; neural_times=[]
    for sample in samples:
        values=[]
        # Historical v1 datasets remain readable, but obsolete printed attempt
        # crops no longer affect application-relevant accuracy or identity.
        active_fields = [field for field in sample["fields"] if field["field"] != "attempt"]
        obsolete_fields += len(sample["fields"]) - len(active_fields)
        for field in active_fields:
            image_path=(root/field["image"]).resolve()
            if not image_path.is_relative_to(root): raise ValueError("Unsafe crop path")
            image=Image.open(image_path).convert("L").resize((64,64),Image.Resampling.BILINEAR)
            values.append((np.asarray(image).astype(np.float32)/255.0-.5)/.5)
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
        result={"id":sample["id"],"crop_model_errors":wrong}
        if args.native_binary:
            command=subprocess.run([args.native_binary,"--image",str(root/sample["image"])],capture_output=True,text=True)
            native=json.loads(command.stdout)
            result["scanner"]=native
            result["scanner_exact_submission"]=bool(command.returncode==0 and equivalent(native["draft"],sample["submission"]))
        results.append(result)
    report={"domain":"synthetic","real_photos_validated":False,"split":args.split,"sheets":len(samples),
            "nonambiguous_fields":fields,"ambiguous_fields_excluded":ambiguous,"field_errors":errors,
            "obsolete_attempt_fields_excluded":obsolete_fields,
            "field_accuracy":None if not fields else 1-errors/fields,"identity_field_errors":identity_errors,
            "sheets_with_any_crop_model_error":sheet_errors,"neural_batch_p50_ms":statistics.median(neural_times)if neural_times else None,
            "timing_excludes":"crop preprocessing, phone transfer, rendering; native CLI runs are fresh processes",
            "results":results}
    if args.native_binary:
        report["scanner_exact_sheets"]=sum(r["scanner_exact_submission"]for r in results)
    text=json.dumps(report,ensure_ascii=False,indent=2)+"\n"
    if args.output: Path(args.output).write_text(text)
    print(text)


if __name__=="__main__":main()
