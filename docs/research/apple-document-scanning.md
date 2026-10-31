# Apple-assisted document capture for DB-2

Research date: 2026-10-31. Primary Apple documentation and WebKit source only. This is a feasibility assessment, not implementation or a physical-camera validation result. No live app, server, model or release was changed.

## Recommendation

A useful lightweight route exists: keep the ordinary photo button, add an optional **single-page PDF upload**, and let the teacher use Apple's built-in document capture in Files/Notes/Preview first. Render the PDF locally on the Mac with the built-in Core Graphics C API, then pass the raster through the existing registration/mark reader. This avoids a custom iPhone app, extra model or cloud inference. Apple's scanner can assist capture geometry; it does not replace our form recognition or prove that retries disappear.

There is also a promising **Shortcuts** route: Apple added the Notes document-scan action in iOS/iPadOS 18.5, supports launching an installed shortcut from a browser URL, and supports HTTP form/file requests. The scan action's exact output and attachment extraction are not specified in the official article; inspect that action on the actual iPhone before promising a one-tap scan→upload shortcut. [Apple's Shortcuts release notes](https://support.apple.com/en-gb/121131), [running a saved shortcut from a URL](https://support.apple.com/guide/shortcuts/apd624386f42/ios), [HTTP requests in Shortcuts](https://support.apple.com/guide/shortcuts/apd58d46713f/ios).

## What the supported Apple paths provide

| Route | Verified facts | Project implication |
| --- | --- | --- |
| Notes | Camera capture can run automatically after page detection; the resulting document is stored as a PDF attachment. | Uploading the scan needs PDF support or an explicit prior image conversion. |
| Files | A built-in document-scan command captures pages and saves into a chosen location. | Prefer a local Files location; then choose that saved scan in our upload picker. |
| Preview on iPhone | Its document-capture tool creates PDFs; multiple captures become one PDF. | Another native capture option, not a separate recognition engine for our marks. |
| Mac Continuity Camera | Finder and other supported Mac apps can request an iPhone document scan; the scan arrives as PDF. | Optional fallback that bypasses the browser phone-transfer step, while retaining the same Mac PDF reader. |

Sources: [Notes PDF output](https://support.apple.com/en-gb/guide/iphone/iph653f28965/ios), [Notes/Files scanning procedure](https://support.apple.com/en-us/108963), [Preview document scanning](https://support.apple.com/guide/iphone/iphd81075862/ios), [Continuity document scanning](https://support.apple.com/en-us/102332).

A practical phone workflow would be: Files → scan one complete sheet → save locally → return to `/capture` → choose the saved scan → review on the Mac → explicit Start. Apple's Files help confirms capture/save but does not explicitly name the saved format; check the resulting file on the device. Notes and Preview have direct official PDF-output documentation, so either supplies the most strictly documented PDF test case. Apple's Files documentation identifies **On My iPhone** as device-local storage, distinct from iCloud Drive. We should not require iCloud or imply that the app scans directly inside Safari. This workflow requires our optional PDF/file-picker work first; the currently image-only upload cannot consume the PDF unchanged. [Files storage locations](https://support.apple.com/en-ie/102570).

Continuity is a different optional route, with additional setup: both devices need Wi-Fi and Bluetooth enabled and the same Apple Account with two-factor authentication. It therefore should not replace the independent Tailscale/LAN phone-upload route. Actual availability/offline behavior on the user's devices remains untested. [Continuity requirements](https://support.apple.com/en-us/102332).

## Can the Safari page directly summon the Notes scanner?

Apple's documented VisionKit scanner is a native `UIViewController`, presented by Swift/Objective-C app code, and produces per-page images that a native app may export as PDF. It is not documented as a JavaScript/browser API. [VisionKit document camera](https://developer.apple.com/documentation/visionkit/vndocumentcameraviewcontroller).

WebKit's current iOS file-upload implementation uses ordinary image-camera, photo-library and file-picker routes. The camera route instantiates `UIImagePickerController`; its upload actions do not expose a VisionKit document-camera action. This supports the engineering conclusion that changing `accept` or `capture` cannot reliably turn our webpage camera button into Apple's Notes scanner. This is an inference from the documented native interface and current WebKit source, not an Apple promise about every future Safari version or every embedded Files picker. [WebKit file-upload implementation](https://github.com/WebKit/WebKit/blob/main/Source/WebKit/UIProcess/ios/forms/WKFileUploadPanel.mm).

An **installed Shortcut** is a supported external bridge rather than a direct web API: a browser can open a saved shortcut through `shortcuts://run-shortcut?...`. The user must first have the shortcut installed/configured. A potential shortcut could scan, obtain the attachment, and POST it to the existing private endpoint using a form file field; exact Notes-action output, cancellation, permissions and multipart payload need actual-device verification. Do not ship an untested generated shortcut or replace the dependable photo/file path. [URL invocation](https://support.apple.com/guide/shortcuts/apd624386f42/ios), [request body types](https://support.apple.com/guide/shortcuts/apd58d46713f/ios).

## Small offline Mac PDF adapter

Core Graphics already supplies native C functions to open PDF bytes through a data provider, inspect page count, obtain a page, and draw it into a bitmap context. This fits Rust FFI or a small C shim and avoids adding PDFium, Python, a browser PDF renderer or an iOS app. The relevant symbols are present in this Mac's installed official Xcode SDK headers; no runtime benchmark or implementation was performed. [Open PDF data](https://developer.apple.com/documentation/coregraphics/cgpdfdocument/init(_:)-gbq6?language=objc), [page count](https://developer.apple.com/documentation/coregraphics/cgpdfdocument/numberofpages), [bitmap context](https://developer.apple.com/documentation/coregraphics/cgcontext/init(data:width:height:bitspercomponent:bytesperrow:space:bitmapinfo:)-10b3i?language=objc), [draw a PDF page](https://developer.apple.com/documentation/coregraphics/cgcontext/drawpdfpage(_:)?language=objc).

Recommended bounded first implementation, subject to the normal agreed specification/testing pipeline:

- Recognize PDF bytes as well as the browser MIME/extension hint. Preserve the current image path and upload byte limit.
- Accept exactly **one page**; reject a multiple-page PDF clearly rather than silently choosing a page/team. A separate future page-selection feature would be needed for batches.
- Reject unreadable/locked PDFs and invalid/zero page bounds. Use a checked, capped raster allocation and a white background, then the existing grayscale/registration pipeline. Do not trust arbitrary PDF dimensions.
- Honor page rotation and preserve the page aspect ratio; keep all page content needed for the four targets and QR. Core Graphics provides the appropriate page drawing transform. Do not take a low-resolution browser thumbnail/screenshot.
- Keep conversion inside the existing bounded worker/lifetime model. Apple warns against splitting pages of one PDF object across threads; separate document objects per worker avoid that pattern.
- Feed the result to the same editable preview and explicit team/Start checks. No new classifier or retraining follows automatically from adding this input format.

Sources: [locked-document state](https://developer.apple.com/documentation/coregraphics/cgpdfdocument/isunlocked?language=objc), [rotation/aspect drawing transform](https://developer.apple.com/documentation/coregraphics/cgpdfpage/getdrawingtransform(_:rect:rotate:preserveaspectratio:)?language=objc), [PDF provider/threading note](https://developer.apple.com/documentation/coregraphics/cgpdfdocument/init(_:)-gbq6?language=objc).

## Expected benefit and unresolved evidence

Apple explicitly describes automatic edge detection and skew correction for Continuity scans. **Inference:** that may reduce failures caused by framing/perspective. It cannot restore missing printed targets, recover a blurred/saturated QR, decide an ambiguous filled square reliably, or establish our NN's accuracy. Aggressive crop or contrast filters may also remove/change evidence. Keep the whole paper, QR and four printed targets visible; begin with a color/minimally processed scan and compare before choosing a filter. Apple's documentation confirms capture/filter controls, not improved DB-2 accuracy. [Capture controls](https://support.apple.com/en-us/108963), [edge/skew correction](https://support.apple.com/en-gb/guide/mac-help/mchl9aebdc99/mac).

No newly failing photo or exact error message was supplied with this feedback. The useful next diagnostic is the first-attempt failure category: QR unreadable, page registration/global-quality retake, or wrongly selected/unresolved fields. One original failed capture plus an Apple-assisted scan of the same marked sheet would provide a paired comparison of exact fields, retakes, correction burden and time. Keep that pair as development/diagnostic data if used for tuning, and preserve different sheets for fresh validation. The earlier `IMG_3794.HEIC` success is a development regression and does not answer this new reliability report.

The smallest verified recommendation is therefore **optional Apple-generated PDF input plus a short native-app workflow**. Treat a native Shortcut as a second, promising convenience experiment after its on-device action/output is checked. Neither requires rebuilding the game's controllers or paper-recognition model.
