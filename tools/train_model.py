#!/usr/bin/env python3
"""Adapt the pinned SmallOMRNet on synthetic crops; export and verify ONNX parity."""
import argparse
import hashlib
import json
from pathlib import Path
import random

import numpy as np
import onnx
from onnx import helper, numpy_helper
import onnxruntime as ort
from PIL import Image
import torch
from torch import nn
from torch.nn import functional as F


class ImportedSmallOMRNet(nn.Module):
    """Narrow, explicit importer for this artifact's five operation types.

    No downloaded Python or pickle is executed. Initializers become trainable
    parameters; the original ONNX node order/attributes define the forward pass.
    """
    def __init__(self, path):
        super().__init__()
        graph = onnx.load(path)
        onnx.checker.check_model(graph)
        allowed = {"Conv", "Relu", "GlobalAveragePool", "Flatten", "Gemm"}
        if any(node.op_type not in allowed for node in graph.graph.node):
            raise ValueError("Base graph has operations outside the supported SmallOMRNet architecture")
        self.names = [value.name for value in graph.graph.initializer]
        self.weights = nn.ParameterList([
            nn.Parameter(torch.from_numpy(numpy_helper.to_array(value).copy()).float())
            for value in graph.graph.initializer
        ])
        self.nodes = [(node.op_type, list(node.input), list(node.output),
                       {a.name: helper.get_attribute_value(a) for a in node.attribute})
                      for node in graph.graph.node]
        self.input_name = graph.graph.input[0].name
        self.output_name = graph.graph.output[0].name

    def forward(self, tensor):
        values = dict(zip(self.names, self.weights))
        values[self.input_name] = tensor
        for operation, names, outputs, attributes in self.nodes:
            data = [values[name] for name in names]
            if operation == "Conv":
                pads = attributes.get("pads", [0, 0, 0, 0])
                source = F.pad(data[0], [pads[1], pads[3], pads[0], pads[2]]) if any(pads) else data[0]
                result = F.conv2d(source, data[1], data[2] if len(data)>2 else None,
                                  stride=attributes.get("strides", [1,1]),
                                  dilation=attributes.get("dilations", [1,1]), groups=attributes.get("group", 1))
            elif operation == "Relu": result = F.relu(data[0])
            elif operation == "GlobalAveragePool": result = data[0].mean(dim=(-2,-1), keepdim=True)
            elif operation == "Flatten": result = torch.flatten(data[0], start_dim=attributes.get("axis", 1))
            else:
                left = data[0].t() if attributes.get("transA", 0) else data[0]
                right = data[1].t() if attributes.get("transB", 0) else data[1]
                result = attributes.get("alpha", 1.) * (left @ right)
                if len(data)>2: result = result + attributes.get("beta", 1.) * data[2]
            values[outputs[0]] = result
        return values[self.output_name]


class Crops(torch.utils.data.Dataset):
    def __init__(self, manifest, split, maximum=None):
        path = Path(manifest).resolve()
        source = json.loads(path.read_text())
        seen = {}
        self.items = []
        for sample in source["samples"]:
            previous = seen.setdefault(sample["base_id"], sample["split"])
            if previous != sample["split"]: raise ValueError("Base sheet leaks across splits")
            for field in sample["fields"]:
                if field["split"] != sample["split"]: raise ValueError("Crop leaks across splits")
                if field["split"] != split or field.get("ambiguous", False): continue
                if field.get("tensor"):
                    if field.get("preprocessing") != "registered-gray64-v1":
                        raise ValueError("Unknown native tensor preprocessing")
                    image = (path.parent/field["tensor"]).resolve()
                else:
                    image = (path.parent/field["image"]).resolve()
                if not image.is_relative_to(path.parent): raise ValueError("Unsafe image/tensor path")
                self.items.append((image, float(field["marked"])))
        if maximum: self.items = self.items[:maximum]

    def __len__(self): return len(self.items)

    def __getitem__(self, index):
        path, label = self.items[index]
        if path.suffix == '.f32':
            data = np.fromfile(path,dtype='<f4')
            if data.size != 64*64 or not np.all(np.isfinite(data)) or np.any(np.abs(data)>1.00001):
                raise ValueError(f"Invalid native tensor: {path.name}")
            data = data.reshape(64,64)
        else:
            image = Image.open(path).convert("L").resize((64,64), Image.Resampling.BILINEAR)
            data = (np.asarray(image).astype(np.float32)/255.0 - .5)/.5
        return torch.from_numpy(data.copy()).unsqueeze(0), torch.tensor([label], dtype=torch.float32)


def evaluate(network, dataset, batch_size):
    if not len(dataset): return None
    correct = total = 0
    with torch.no_grad():
        for images, labels in torch.utils.data.DataLoader(dataset, batch_size=batch_size):
            predicted = network(images) >= 0
            correct += int((predicted == labels.bool()).sum())
            total += labels.numel()
    return {"fields": total, "accuracy": correct/total, "domain": "synthetic"}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--manifest", required=True)
    parser.add_argument("--base-model", default="models/omr_model.onnx")
    parser.add_argument("--output", required=True)
    parser.add_argument("--epochs", type=int, default=3)
    parser.add_argument("--batch-size", type=int, default=64)
    parser.add_argument("--learning-rate", type=float, default=.0003)
    parser.add_argument("--max-samples", type=int)
    parser.add_argument("--seed", type=int, default=314159)
    parser.add_argument("--threads",type=int,default=2)
    args = parser.parse_args()
    if args.epochs < 1 or args.batch_size < 1: parser.error("epochs and batch-size must be positive")
    if args.threads < 1: parser.error("threads must be positive")
    torch.set_num_threads(args.threads)
    session_options = ort.SessionOptions(); session_options.intra_op_num_threads=args.threads; session_options.inter_op_num_threads=1
    torch.manual_seed(args.seed); np.random.seed(args.seed); random.seed(args.seed)
    torch.use_deterministic_algorithms(True)
    train = Crops(args.manifest, "train", args.max_samples)
    validation = Crops(args.manifest, "validation", args.max_samples)
    if not len(train): parser.error("No nonambiguous training crops")
    network = ImportedSmallOMRNet(args.base_model)
    example = torch.stack([train[i][0] for i in range(min(8,len(train)))])
    reference = ort.InferenceSession(args.base_model, sess_options=session_options, providers=["CPUExecutionProvider"])
    reference_logits = reference.run(None, {reference.get_inputs()[0].name:example.numpy()})[0]
    with torch.no_grad(): source_logits = network(example).numpy()
    if not np.allclose(reference_logits, source_logits, atol=1e-4, rtol=1e-4):
        raise ValueError("Imported architecture does not reproduce the original ONNX logits")
    positive = sum(label for _,label in train.items)
    loss = nn.BCEWithLogitsLoss(pos_weight=torch.tensor([(len(train)-positive)/max(positive,1)]))
    optimizer = torch.optim.AdamW(network.parameters(), lr=args.learning_rate)
    loader = torch.utils.data.DataLoader(train, batch_size=args.batch_size, shuffle=True,
                                         generator=torch.Generator().manual_seed(args.seed))
    steps = 0; history = []
    for epoch in range(args.epochs):
        network.train(); total_loss = 0.
        for images, labels in loader:
            optimizer.zero_grad(); value = loss(network(images), labels)
            value.backward(); optimizer.step(); steps += 1
            total_loss += float(value.detach())*len(images)
        network.eval()
        history.append({"epoch": epoch+1, "training_loss": total_loss/len(train),
                        "validation": evaluate(network, validation, args.batch_size)})
    output = Path(args.output); output.parent.mkdir(parents=True, exist_ok=True)
    network.eval()
    export_options = {"input_names":["input"], "output_names":["logit"],
                      "dynamic_axes":{"input":{0:"batch"},"logit":{0:"batch"}}, "opset_version":17}
    # Older installed PyTorch uses the legacy exporter directly; newer versions
    # expose the explicit dynamo switch. Both emit the same narrow ONNX contract.
    import inspect
    if "dynamo" in inspect.signature(torch.onnx.export).parameters:
        export_options["dynamo"] = False
    torch.onnx.export(network, example, str(output), **export_options)
    onnx.checker.check_model(onnx.load(output))
    exported = ort.InferenceSession(str(output), sess_options=session_options, providers=["CPUExecutionProvider"])
    exported_logits = exported.run(None,{"input":example.numpy()})[0]
    with torch.no_grad(): expected = network(example).numpy()
    parity = float(np.max(np.abs(expected-exported_logits)))
    if not np.allclose(expected, exported_logits, atol=1e-4, rtol=1e-4):
        output.unlink(missing_ok=True)
        raise ValueError(f"Export parity failed: max absolute logit error {parity}")
    report = {"seed":args.seed,"epochs":args.epochs,"optimizer_steps":steps,
              "train_fields":len(train),"validation_fields":len(validation),"history":history,
              "native_tensor_fields":sum(path.suffix==".f32" for path,_ in train.items),
              "preprocessing":"registered-gray64-v1",
              "base_model_sha256":hashlib.sha256(Path(args.base_model).read_bytes()).hexdigest(),
              "sha256":hashlib.sha256(output.read_bytes()).hexdigest(),"license":"AGPL-3.0",
              "export_parity_max_abs_logit_error":parity,"domain":"synthetic",
              "real_photos_validated":False,"test_split_used_for_training_or_tuning":False}
    output.with_suffix(".report.json").write_text(json.dumps(report,indent=2)+"\n")
    output.with_suffix(".provenance.json").write_text(json.dumps({"sha256":report["sha256"],"license":"AGPL-3.0",
        "base_model_sha256":report["base_model_sha256"],"input":"float32[N,1,64,64] normalized [-1,1]","output":"raw logits"},indent=2)+"\n")
    print(json.dumps(report))


if __name__ == "__main__": main()
