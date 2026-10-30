# Revision 5 scanner trial

Status: the provisional scanner build has passed software checks and independent review and is available for this real-photo trial. Fresh phone/night/daylight readiness remains unverified. Bats balance work continues separately; it does not prevent testing this reader.

## Launch this reviewed provisional build

Stop any previous server yourself with Control-C in its terminal, then run:

```sh
cd /Users/melikhov/Repos/ec-games
./.local/releases/revision5/run.sh
```

Reload the Mac teacher page and the phone capture page after switching. The phone URL remains [https://macos.tail5ba253.ts.net/capture](https://macos.tail5ba253.ts.net/capture), with Tailscale connected on both devices. Review and Start remain on the Mac at [http://127.0.0.1:3000/](http://127.0.0.1:3000/).

This package is frozen at source `11c0073`, game fingerprint `d77410dc…`, selected model `f2c7608a…`. Its 22 payload hashes, 61 Chrome cases, 13 model/data CLI checks and isolated offline six-run/upload rehearsal passed. [The integrated checkpoint](../validation/revision5-integrated-checkpoint.md) and [independent review](../validation/revision5-integrated-review.md) record the evidence. Its bats defaults/bands have native checked-profile evidence, but the robust cross-family ranking test still fails; a future bats candidate will be staged in a different directory. This current package will be retained for your scanner trial. No server is started automatically.

## What has and has not been demonstrated

The supplied `IMG_3794.HEIC` is development data. Its independently recorded answer is team 1 with exactly **C3, C6, D2, E2, E6, F2, F3, F4, F5**. A candidate reading it correctly repairs that regression; it does not establish accuracy on unseen photographs. Rephotographing the same sheet gives related development views, not independent held-out sheets.

The supported marking protocol is a clearly filled square in black or dark-blue pen/marker. Leave unused squares empty. Keep the whole page, four targets and QR visible. Use the already printed Life and four-choice bats sheets; no redesign or reprint is required. Pencil, ticks, crosses and erasures are not first-release guarantees.

## Small real-photo budget

You reported about six spare Life sheets and three spare bats sheets. The following uses only three Life sheets and two bats sheets, leaving spares. Record the intended input before submitting each photograph. Keep new validation photos outside training until their first results have been recorded.

| Phase | New physical sheets | Suggested input | Lighting |
| --- | --- | --- | --- |
| First unseen functional check | One Life | Team 2; C4, D5, E3, E4, E5 | Current artificial light |
| First unseen functional check | One four-choice bats | Team 5; changes 1, parents 3, echo 2, pace 1 | Current artificial light |
| Reserved independent check | Two different Life sheets | Pick and record different valid 1–12-cell seeds and teams before scanning | Lesson-like daylight |
| Reserved independent check | One different four-choice bats sheet | Pick and record one option in every row and one team before scanning | Lesson-like daylight |

An extra flash photograph of a night sheet can expose a lighting failure without consuming another form. Report it as a related view of that sheet. Two views of one sheet do not count as two independent sheets. If an initial failure leads to tuning, keep the reserved sheets unseen until the next frozen candidate is ready.

## Run each check

1. Launch the verified staged release. Open the Mac teacher page and the usual private phone capture URL from [the guide](../user-guide.md).
2. Photograph and submit the whole sheet. Note whether it accepted the photograph or asked for a retake, and roughly how long the editable preview took.
3. Before editing, compare the preview with your recorded input: team, every selected Life cell, or all four bats choices. Record extra/missing selections and unresolved fields. Do not silently correct the preview and call the original scan exact.
4. For a clear correct sheet, confirm with one **Старт**. An upload alone must not start a run. Existing results remain until you explicitly start the replacement.
5. If a local field is highlighted, compare it with the paper and either edit it or explicitly confirm it empty. Start must remain blocked until required review is complete. A confidently empty cell should require no review.
6. If the whole image is rejected, retake it. A rejected upload must leave the prior preview and run intact. Manual/graphical input remains available.

For the first night check, use the first photographs before trying alternate lighting repeatedly. Retakes are useful operationally, but retain the initial failure in the record. Do not spend all spare sheets to produce a large training collection.

## Record

| Sheet / related-view group | Lighting | Expected input | First result / retake reason | Extra / missing marks | Wrong or unresolved team | Other unresolved fields | Corrections before Start | Approx. wait |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| | | | | | | | | |
| | | | | | | | | |
| | | | | | | | | |

**Candidate release / model version:**

**Did clear sheets need zero corrections and one Start?**

**Did uncertain-field review and retake behavior make sense?**

**Phone / daylight observations or requested corrections:**

Blank observations are not acceptance. Synthetic checks, the tuned reference photograph and source/issue status cannot verify these real-photo outcomes.
