# Robust local recognition for the printed Life and bats sheets

Status: published as GitHub #28; scanner Round 7 is answered; repair is authorized alongside the bats revision. Preserve already printed layouts.

## Problem Statement

The teacher's first real Life photograph has clear dark fills, yet the reader invents three extra cells and produces 43 warnings. Most prior validation was synthetic. The current ink-area decision and pretrained classifier do not reliably distinguish real paper/background from marks. The new four-choice bats sheet is already printed but its versioned layout is not connected to recognition. Correcting many cells defeats the intended fast photo→preview→Start classroom flow.

## Solution

Repair the native preprocessing/decision/data/model pipeline for the existing printed layouts. Use clear dark filled squares as the primary supported protocol. Reject globally unusable photographs with a short retake reason; keep locally ambiguous fields unselected/unresolved and require focused review. Clear valid sheets should arrive exactly with zero cell corrections and one Start. Train mainly on realistic synthetic photographs processed through the actual runtime crop pipeline; compare the corrected optical baseline, fine-tuned existing tiny model and a tiny replacement. Deliver an honest provisional candidate now, with independent real daylight validation still required from the user's limited spare sheets.

## User Stories

1. As a teacher, I want the current clearly filled Life photo read exactly, so that a normal first trial works.
2. As a teacher, I want paper shadows and creases kept separate from ink, so that empty cells do not become live cells.
3. As a teacher, I want solid dark pen/marker fills to be the primary protocol, so that children have one simple instruction.
4. As a teacher, I want the existing paper unchanged, so that printed copies remain usable.
5. As a teacher, I want the new bats sheet's team and all four choices read, so that camera input matches the game.
6. As a teacher, I want legacy sheet support preserved, so that earlier materials still produce honest previews.
7. As a teacher, I want globally poor photographs rejected before publishing a draft, so that a bad upload does not replace valid work.
8. As a teacher, I want a short useful retake reason, so that I can fix framing, lighting or blur quickly.
9. As a teacher, I want weak local evidence left unselected, so that uncertainty does not silently add a cell.
10. As a teacher, I want the few genuinely ambiguous fields highlighted, so that I do not read dozens of warnings.
11. As a teacher, I want unresolved fields to prevent Start until reviewed, so that uncertainty is an explicit choice.
12. As a teacher, I want team ambiguity to require assignment, so that the scanner never guesses a team.
13. As a teacher, I want one Start for clear inputs, so that the normal path stays fast.
14. As a teacher, I want corrected empty cells to be confirmable efficiently, so that conservative reading does not create an unnecessary click burden.
15. As a teacher, I want manual/graphical input independent of recognition, so that I can continue if a photo is unusable.
16. As a teacher, I want photo uploads never to launch or replace current runs, so that the six runners remain under my control.
17. As a teacher, I want local HEIC support and efficient preparation, so that phone capture does not require manual conversion.
18. As a teacher, I want offline local models/assets, so that classroom operation does not depend on a cloud service.
19. As a teacher, I want most training examples generated synthetically, so that I do not need to create a large dataset.
20. As a teacher, I want training crops produced by the deployed pipeline, so that training matches real inference inputs.
21. As a teacher, I want exact whole-sheet/correction metrics, so that crop accuracy does not conceal an incorrect submission.
22. As a teacher, I want current-photo development and unseen-photo validation reported separately, so that success is not overstated.
23. As a teacher, I want artificial light, flash and daylight differences represented honestly, so that a night test does not imply daylight readiness.
24. As a teacher, I want the small number of spare sheets conserved, so that fresh real validation remains possible.
25. As a teacher, I want the current server and teams left alone during development, so that experiments do not interrupt my session.
26. As a teacher, I want a concrete reviewed candidate and short phone trial checklist, so that I can test the actual repair myself.

## Implementation Decisions

- Preserve the original Life/legacy bats layouts and the already printed versioned four-choice bats layout. Retain four corner registration, exact QR/version identification and known field geometry; reject unknown/conflicting templates. Ignore obsolete attempt marks. No reprint or additional paper field is authorized.
- Primary valid marks are clearly filled dark squares using black/dark-blue pen or marker. The user's photo already satisfies this protocol; filling instructions alone cannot fix the failure. Ticks/crosses/pencil are not first-release guarantees. The user permits a different marking convention if a controlled comparison shows it reliably better, but do not silently change it or use it to excuse failure on clear filled squares.
- Maintain separate global photo quality and local field evidence. Global framing/registration/illumination/blur or widespread uncertainty can request a retake with no draft publication/state change. Local low-confidence fields remain unselected and explicitly unresolved. Confidence must be calibrated/quality-aware; raw neural probability alone is insufficient.
- Clear supported reference sheets must reconstruct exactly without unresolved fields. Truly ambiguous cells/options need a focused teacher edit or explicit empty review before Start; team ambiguity requires assignment. Keep the normal clear path one Start and retain the existing editable preview. Enforce unresolved review at the public run boundary as well as the UI; do not merely hide a warning.
- Compare robust local contrast/ink processing and neural evidence under a shared whole-sheet evaluation. Do not retain a permissive area cutoff as the unquestioned final selector. Normalize paper/illumination while preserving real stroke evidence; cropping/masking changes must be trained/evaluated rather than applied blindly.
- Generate labeled complete photographs with exact printed geometry, diverse marks, nearby fills, gray paper, wrinkles/shadows, lighting gradients, flash-like highlights, color casts, blur, compression and geometric distortions. Extract labeled field crops after the same native orientation/registration/resampling/preprocessing used in production. Split base sheets and related views before augmentation; include hard negatives and unclear/reject cases, not forced labels for erased intent.
- Engineering chooses architecture, preprocessing, thresholds and dataset size by measurement. Compare the corrected classical/hybrid baseline, fine-tuning the existing tiny network and a comparably small replacement if needed. Use identical disjoint cases; keep Rust/native inference and offline Python training/export. Do not add a large/cloud model without evidence of need.
- Version any promoted model with its preprocessing and checksum, preserve old artifacts for reproduction, and verify training/export/native inference parity. Bundle the selected weights/runtime locally. Missing or invalid selected artifacts must not silently enable the old unreliable reader.
- The current real photo is development data. Only that photo is available now; synthetic development and a provisional candidate are explicitly authorized. The user has roughly six spare Life sheets and three bats sheets and can test artificial/flash lighting now, daylight later. Do not require a training-sized real collection or consume all spares; reserve distinct future sheets/photos for validation before tuning on them.
- Report exact real case outcomes, wrong teams, false/missed cells, unresolved counts, retakes and teacher correction burden. Label night/flash/daylight and synthetic/development/held-out domains separately. Do not claim broad camera accuracy or completed physical acceptance from one tuned image.
- Optimize large HEIC preparation after correctness, retaining orientation and geometry. Measure cold/warm native recognition and photo-to-preview under concurrent bats work. Keep worker/memory limits and editable preview/no-auto-start/manual input behavior.
- Use isolated worktrees, candidate models/data and owned temporary servers. Never upload diagnostics into the user's live classroom state, overwrite live served browser assets/installed models or restart the user server during development.

## Testing Decisions

- Reuse approved public HTTP, real Chrome and model/data CLI boundaries; no new seam approval or private-function tests. Apply one meaningful red→green slice at a time with actual native inference and known independent labels.
- The real development-photo regression must return team 1 and exactly C3/C6/D2/E2/E6/F2/F3/F4/F5, with no phantom cells or spurious ambiguity. It must work through native HEIC and ordinary converted image inputs. Keep the photograph local rather than committing it or publishing it in issues/browser assets.
- Test the new four-choice bats QR/geometry independently from legacy forms. All four choices must be read or explicitly unresolved; no default filling of a scan, forced old-template fallback or silent team choice.
- Test clear dark fills and empty neighboring cells under varied paper/lighting/resampling, global rejection with state preservation, local uncertainty remaining unselected, review/empty confirmation and server-side Start guards, explicit team assignment and no automatic run.
- Build synthetic training/evaluation crops through the deployed native pipeline and verify labels/split isolation at the public tool CLI. Retain independent held-out base sheets, mark patterns, lighting/distortion families and corrupt/reject examples. Evaluate whole sheets through the real scanner, not only per-crop classification.
- Freeze candidate preprocessing/model/decision policy before synthetic holdout evaluation. Report every failure, rejection and correction; promote only by measured improvement. Exported model/native predictions must agree. The current photo and its augmentations never become held out after development use.
- Run relevant Rust/Chrome/model-tool regressions, strict builds, independent review and one implementer for review findings via a separate merger. Preserve all bats/Life/wall/demos and current scan routes. Stage the reviewed candidate separately from the running app and provide exact manual launch/restart instructions.
- A provisional software candidate can pass current-photo and disjoint synthetic checks while real-world readiness remains unverified. Actual fresh phone/daylight tests remain a separate user phase; do not close them by source status or synthetic accuracy.

## Out of Scope

- Reprinting/redesigning forms, extra gameplay questions or mandatory result copying.
- Cloud inference, arbitrary handwriting/OCR, a large general vision model or new persistent classroom/history administration.
- Guaranteed interpretation of faint/erased/unclear marks, silent guessing, skipped team review or automatic Start.
- Declaring broad real-photo/daylight accuracy from the current development image or requiring a large user-generated training set.
- Changing or restarting the current user session during development.

## Further Notes

Round 7: Q43 A with willingness to change mark style if evidence supports it; Q44 A with explicit global retake/local non-selection confidence policy and strong emphasis on speed; Q45 C with a limited future six-Life/three-bats paper budget and night-versus-daylight domain difference. The user says “Answered, proceed.” Scanner repair proceeds alongside the already active bats revision. Existing test-seam approvals persist.
