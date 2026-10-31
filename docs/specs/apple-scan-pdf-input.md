# Optional Apple document-scan PDF input

Status: published as GitHub issue #33; authorized follow-up to the user's request to exploit Apple's native document scanner, based on primary Apple/WebKit feasibility research. This is optional input-format support; existing photo capture remains available and recognition reliability must be measured separately.

## Problem Statement

The teacher frequently needs more than one capture attempt. Apple's native scanner can help frame and straighten a page, but Notes/Preview scans are PDFs and the current phone webpage accepts images only. Safari does not directly expose the native document-camera controller.

## Solution

Keep the current camera button and add a file-picker path for an Apple-generated one-page PDF. Rasterize it offline through macOS Core Graphics and pass it through the same registered form reader, editable preview and explicit teacher Start. Do not add an iPhone app or promise an untested one-tap Shortcut.

## User Stories

1. As a teacher, I want to use Apple's built-in document capture, so that I can try its framing/skew assistance.
2. As a teacher, I want to upload the saved PDF directly, so that I do not need a conversion service.
3. As a teacher, I want ordinary photos to work as before, so that the common quick path remains available.
4. As a teacher, I want one file to represent one sheet, so that the system never silently chooses a page or team.
5. As a teacher, I want the same editable preview and explicit Start, so that uncertain recognition stays under my control.
6. As a teacher, I want local bounded processing without a new model, so that the runtime remains light and offline.
7. As a teacher, I want clear rejected-PDF feedback without losing current work, so that I can retry a supported scan.
8. As a teacher, I want honest first-attempt/correction evidence, so that Apple capture is not mistaken for verified recognition improvement.

## Implementation Decisions

- Preserve the existing camera input/button; add a secondary photo/PDF file picker without forcing camera capture. Use concise Russian controls. Keep upload limits, busy-state coordination and repeated-sheet support.
- Detect PDF data and accept exactly one readable page. Reject malformed, locked, empty and multipage PDFs clearly; never silently select the first page or assign a team. Keep the existing upload byte limit.
- Use built-in macOS Core Graphics C APIs through a small Rust/C adapter, with no new PDFium/browser/Python runtime or model. Check page bounds, cap raster dimensions/allocation, fill a white background, honor page rotation/aspect ratio and release native resources correctly. Feed the raster through the unchanged registration/mark pipeline and existing bounded worker flow.
- Non-macOS PDF handling may give an explicit unsupported-format message; existing image support remains portable. macOS M1 Pro is the delivery target.
- Preserve printed geometry, QR/corner targets, model/preprocessing/decision policy, Life/bats rules and explicit teacher review. No automatic NN retraining follows from this feature.
- Stage/review separately and preserve the user's current session and both previous immutable packages. Update the normal launcher only for the next manual start.

## Testing Decisions

- Reuse approved public native CLI/HTTP and real Chrome seams. TDD actual synthetic one-page Life/E4 PDFs with independently known asymmetric fields and page rotation; no private FFI tests or invented classification results.
- Test malformed/locked/multipage input, bounded page rendering, editable preview/no-auto-start/state preservation and existing image/HEIC regression. Browser tests must exercise the actual file picker/upload, not only MIME helpers.
- Run appropriate build/format/Clippy and relevant scanner/capture regression checks. Independently review native resource lifetimes, limits, rotation and unchanged model/source behavior; route findings through one fix implementer and separate merger.
- Distinguish synthetic PDF checks, the supplied development photo and future actual Apple-captured PDFs. No real first-attempt reliability claim is made before a paired physical test.

## Out of Scope

Native iPhone app, automatic invocation of Notes from Safari, unverified generated Shortcuts, cloud OCR/conversion, batch/multipage import, new persistent photo history, paper redesign or model tuning without evidence.

## Further Notes

Research is recorded in the project's Apple document-scanning note with primary links. Apple added a Notes scanning Shortcuts action, but its exact output/cancellation/multipart behavior still requires actual-device verification. Prefer device-local storage and preserve the full sheet/targets; filters/cropping may alter recognition evidence. The optional Q48 failure-category answer helps diagnose existing photo retries independently of PDF support.
