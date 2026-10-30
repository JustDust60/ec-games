# Revision 5 findings awaiting final independent review

These are development findings, not a completed independent review or acceptance. Keep them visible when reviewing the final integrated candidate. The final review's findings should be handled together by one fix implementer, then separately merged and rechecked.

## F1 — preparation cancellation readiness (P2, open)

The interface regression exposed a real lifecycle gap. `cancel_maps` marks a preparation job cancelled before its cooperative qualification worker releases the preparation permit. `MapControls` then enables another preparation request, while `prepare_maps` can still return 409 `preparation_busy`.

Observed user-facing sequence: the page reports **Подготовка остановлена…**, followed by **Подготовка ещё останавливается…** when the newly enabled preparation control is used. Assignments and runs remain intact, but the page claims readiness before it exists.

The interface implementer independently confirmed this is an application issue. Isolating browser tests onto fresh servers prevents cross-test leakage; it does not fix this path.

Required behavior: expose/communicate an honest cancelling state until preparation is actually ready for another request, and enable controls consistently with that public state. Cover cancellation followed promptly by another preparation through the approved public HTTP/real-browser seam. Do not solve it with an arbitrary sleep in the UI or by deleting the regression.

## Independent evaluation gate (open, engineering response in progress)

The first frozen candidate's [study](revision5-calibration.md) fails its preregistered robust cross-family ranking predicate. Both independent implementations agree; the raw evidence and original thresholds remain unchanged. Runtime engineering is addressing real maze/controller/resource causes. A changed candidate requires a new source freeze, fresh certificates and a fresh preregistered evaluation cohort; this is separate from F1 and must not be reported as a passing review check.
