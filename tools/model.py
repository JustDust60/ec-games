#!/usr/bin/env python3
"""One-time pinned model/native-runtime setup. Normal inference stays native/offline."""
import argparse
import hashlib
import json
from pathlib import Path
import platform
import shutil
import subprocess
import sys
import tarfile
import tempfile


REVISION = "046c24e341099033cc565fa5ff0fbaea01fde938"
MODEL_URL = f"https://huggingface.co/hermitkk/omr-checkbox-classifier/resolve/{REVISION}/omr_model.onnx"
MODEL_SHA256 = "ada735da9eef990edc82e0c98c0621426b8b85bc35f204e3256f7ea89057e115"
RUNTIME_VERSION = "1.23.2"
RUNTIME_URL = "https://github.com/microsoft/onnxruntime/releases/download/v1.23.2/onnxruntime-osx-arm64-1.23.2.tgz"
RUNTIME_SHA256 = "b4d513ab2b26f088c66891dbbc1408166708773d7cc4163de7bdca0e9bbb7856"


def checksum(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def verified_download(source, target, expected):
    target = Path(target)
    target.parent.mkdir(parents=True, exist_ok=True)
    if target.exists() and checksum(target) == expected:
        return
    with tempfile.TemporaryDirectory(dir=target.parent) as folder:
        download = Path(folder) / "download"
        # curl uses the host's normal certificate store. Never disable TLS checks.
        subprocess.run(["curl", "--fail", "--location", "--silent", "--show-error",
                        "--retry", "2", "--output", str(download), source], check=True)
        actual = checksum(download)
        if actual != expected:
            raise ValueError(f"Checksum mismatch: expected {expected}, received {actual}")
        download.replace(target)


def fetch(args):
    output = Path(args.output)
    verified_download(args.source, output, MODEL_SHA256)
    metadata = {"model": "hermitkk/omr-checkbox-classifier", "revision": REVISION,
                "sha256": MODEL_SHA256, "license": "AGPL-3.0",
                "input": "float32[N,1,64,64], grayscale normalized to [-1,1]",
                "output": "float32[N,1] raw logits; apply sigmoid once"}
    output.with_suffix(".provenance.json").write_text(json.dumps(metadata, indent=2) + "\n")
    if args.runtime_dir:
        if platform.system() != "Darwin" or platform.machine() != "arm64":
            raise ValueError("Automatic native runtime setup currently supports macOS arm64 only; set ORT_DYLIB_PATH for another supported ONNX Runtime installation.")
        directory = Path(args.runtime_dir)
        directory.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(dir=directory) as folder:
            archive = Path(folder) / "runtime.tgz"
            verified_download(RUNTIME_URL, archive, RUNTIME_SHA256)
            # Extract only the expected regular files; never extract archive paths.
            with tarfile.open(archive) as source:
                library = next((m for m in source.getmembers()
                                if m.isfile() and m.name.endswith(f"/lib/libonnxruntime.{RUNTIME_VERSION}.dylib")), None)
                if library is None:
                    raise ValueError("Approved runtime archive lacks the expected library")
                with source.extractfile(library) as inp, (directory / "libonnxruntime.dylib").open("wb") as out:
                    shutil.copyfileobj(inp, out)
                for name in ["LICENSE", "ThirdPartyNotices.txt"]:
                    member = next((m for m in source.getmembers() if m.isfile() and m.name.endswith("/" + name)), None)
                    if member:
                        with source.extractfile(member) as inp, (directory / ("onnxruntime-" + name)).open("wb") as out:
                            shutil.copyfileobj(inp, out)
        metadata["runtime"] = {"version": RUNTIME_VERSION, "archive_sha256": RUNTIME_SHA256,
                               "library_sha256": checksum(directory / "libonnxruntime.dylib"), "license": "MIT"}
        (directory / "runtime.provenance.json").write_text(json.dumps(metadata["runtime"], indent=2) + "\n")
    print(json.dumps(metadata))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    fetch_parser = sub.add_parser("fetch", help="download and verify the pinned classifier")
    fetch_parser.add_argument("--output", default="models/omr_model.onnx")
    fetch_parser.add_argument("--source", default=MODEL_URL, help="mirror URL; the pinned checksum is still enforced")
    fetch_parser.add_argument("--runtime-dir", help="also install the verified native macOS arm64 runtime")
    args = parser.parse_args()
    try:
        fetch(args)
    except (ValueError, OSError, subprocess.CalledProcessError, tarfile.TarError) as error:
        print(str(error), file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
