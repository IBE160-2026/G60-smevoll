# Deferred work

- source_spec: `.docs/implementation-artifacts/spec-2-7-the-reminder-window-after-a-completed-session.md`
  summary: A tab that misses the hide message (bfcache-restored or discarded) may keep a stale reminder into break or idle, where «Ny økt» would start a session.
  evidence: Unverified (maybe-false, medium if true). To settle it, test in Chrome whether a bfcache-restored or discarded tab still shows the overlay after Ta pause in another tab. Fits story 2.8 hardening.
