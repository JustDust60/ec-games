# Revision 5 findings awaiting final independent review

This list preserves development findings and their disposition. The independent scanner review and coordinated fix recheck are complete; final bats review and acceptance remain pending. One implementer handles all review fixes through separate merges.

## F1 — preparation cancellation readiness (P2, resolved)

The interface regression exposed a real lifecycle gap. `cancel_maps` marks a preparation job cancelled before its cooperative qualification worker releases the preparation permit. `MapControls` then enables another preparation request, while `prepare_maps` can still return 409 `preparation_busy`.

Observed user-facing sequence: the page reports **Подготовка остановлена…**, followed by **Подготовка ещё останавливается…** when the newly enabled preparation control is used. Assignments and runs remain intact, but the page claims readiness before it exists.

The interface implementer independently confirmed this is an application issue. Isolating browser tests onto fresh servers prevents cross-test leakage; it does not fix this path.

Required behavior: expose/communicate an honest cancelling state until preparation is actually ready for another request, and enable controls consistently with that public state. Cover cancellation followed promptly by another preparation through the approved public HTTP/real-browser seam. Do not solve it with an arbitrary sleep in the UI or by deleting the regression.

Resolution: fix `862740e` was separately merged at `2536f8b`. The [independent recheck](revision5-scanner-recheck.md) confirms honest `cancelling` state and controls until worker exit/permit release. The same implementer fixed scanner S1/S2; both are also independently resolved. No recognition/model/engine change was needed.

## Independent evaluation gate (open, engineering response in progress)

The first frozen candidate's [study](revision5-calibration.md) fails its preregistered robust cross-family ranking predicate. Both independent implementations agree; the raw evidence and original thresholds remain unchanged. Runtime engineering is addressing real maze/controller/resource causes. A changed candidate requires a new source freeze, fresh certificates and a fresh preregistered evaluation cohort; this is separate from F1 and must not be reported as a passing review check.
