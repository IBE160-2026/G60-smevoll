# Deferred work

- source_spec: `.docs/implementation-artifacts/spec-2-7-the-reminder-window-after-a-completed-session.md`
  summary: A tab that misses the hide message (bfcache-restored or discarded) may keep a stale reminder into break or idle, where «Ny økt» would start a session.
  evidence: Unverified (maybe-false, medium if true). To settle it, test in Chrome whether a bfcache-restored or discarded tab still shows the overlay after Ta pause in another tab. Fits story 2.8 hardening.

- source_spec: `.docs/implementation-artifacts/spec-2-8-blocking-holds-up-at-the-edges.md`
  summary: On a bfcache restore, the shell's show* for the restored page could arrive before the overlay's pageshow(persisted) handler and be removed by it.
  evidence: Unverified (maybe-false, medium if true: an invisible warning that still aborts). To settle it, run the positive cases of MT-2.8-06 in Chrome; if no window appears, record the order of pageshow and runtime.onMessage.
