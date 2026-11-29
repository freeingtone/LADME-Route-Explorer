# v3.2.2 verification

Passed: original PK output byte-identical, all existing Node suites, added unwanted-effect checks and 15 classroom server tests. Pending: visual browser, mobile and screen-reader checks. The unwanted-effect curve is invented and does not represent risk or clinical thresholds.

# v3.2.1 verification

Passed: original PK regression stdout identical to v3.2.0; all existing Node suites; classroom server tests; new dose-response zero, half-maximum, saturation, time scaling and PK-state checks. Pending: visual browser, mobile, Thai layout and screen-reader verification. The model is illustrative, not fitted to real drugs.

# QA / test report — v3.2.0
Build: 20261120-live-classroom

## Passed — automated
- `python3 build.py` generated index.html and classroom.html; Python compilation and JavaScript syntax checks passed.
- All 9 existing Node suites passed, plus new `node test-classroom.cjs` (10 Node suites total).
- Existing `test-app.cjs` is byte-identical to v3.1.5 and its before/after stdout is byte-identical. Core maxMassError 3.694822225952521e-13, minimumAmount 0. Original app logic before the translation catalogue differs only in version/build labels.
- 15 Python application/HTTP-handler tests: teacher creation key, hashed token persistence, role authorization, pre-reveal privacy, revision and round guards, answer updates counted once, all six rounds, bilingual explanations, input limits, join/reconnect, demonstration synchronization, concurrent writes, capacity/expiry/delete, read-only polls, origin/content checks and private-file access denial.
- Client/real-backend integration through a DOM adapter and Python JSON-lines bridge: teacher, student, restored device, EN/TH draft preservation, all six rounds, shared sliders, reflection, close, and localhost → classroom-IP share link.
- Exact receptor fixtures: 50% partial occupancy → 20% response with 40% ceiling; agonist 25% + antagonist 50% occupancy → 25% response; antagonist 50% occupancy alone → 0% response.
- `node tests/classroom-http.cjs`: real Python HTTP server, 60 concurrent student joins/submissions, unique learner numbers, exact 30/30 aggregate, teacher-only controls, reveal, locked answers, origin rejection, denied private files and teacher export.
- The real server started and answered health/API requests in this environment. This supersedes earlier uncertainty about whether a local HTTP listener could run.

## Pending — visual / classroom / manual
- `node tests/classroom-browser.cjs` attempted. The HTTP server became ready, but Chromium failed before opening a page: `FATAL:chrome/browser/process_singleton_posix.cc:297 ... socket() failed: Operation not permitted`.
- No screenshots or visual verification claimed. Browser script is included for repetition on a working machine: all four explorer tabs + teacher/student classroom at 320, 390, 1360 px in English and Thai; no sideways scroll; page errors; reduced motion; basic keyboard focus.
- Full keyboard walkthrough, screen-reader pronunciation/announcements, Thai wrapping/SVG labels, 200% zoom, print layout, and real-phone touch checks.
- Classroom Wi-Fi/firewall/device-isolation check and projector pass. Test one physical phone before teaching.
- A production deployment, HTTPS reverse proxy and an actual 120-device load test. Cap is 120 joined devices; 60 concurrent HTTP clients were tested.
- Existing PHP analytics runtime tests remain separate and pending (no PHP interpreter available).

## Scope and privacy decisions
- Teacher-paced synchronous classroom over the included same-origin Python server. No video/audio, chat, student accounts, remote hosting or GitHub publication in this task.
- Student answers/reasons use numbered devices. Before reveal students see their own answer only; after reveal they see own explanation and class totals. Written reasons remain teacher-only. Rendering uses textContent for untrusted student text.
- Private teacher creation key and bearer tokens are sent in POST bodies, never share URLs. Tokens are hashed in SQLite. Browser tokens use sessionStorage and are lost if that storage/tab is discarded.
- Room expiry is absolute 12 hours; access is blocked immediately after expiry, with periodic cleanup while the server runs. Exports remain under teacher control. No classroom IP log is created. Existing PHP counter is preserved independently.
- The built-in server is intended for a trusted classroom LAN. Public deployments need HTTPS and suitable reverse-proxy/host operations, described in DEPLOYMENT.md.
- No change to existing PK/PD equations, rate defaults, dose plans, AUC, target band, mass balance, original question bank or advanced mode.

## Sources, illustration credits and licence
- New classroom pedagogy is based on the existing receptor lesson and its IUPHAR pharmacodynamics reference. H1 antihistamine limitations retain the existing mechanistic reference (PubMed 23173575).
- New receptor symbols/response meter are original HTML/CSS, CC0 1.0; no external image, font, QR library or script was added. Original SVG/third-party credits remain in the explorer.
- New bilingual teaching text and classroom implementation authored for this release; the project LICENSE is retained unchanged.

## Source provenance
GitHub `freeingtone/LADME-Route-Explorer`, main commit
`9c6c970d1e0fdc157850cad8e9c2642c2e793f99`, version 3.1.5.
Work was prepared as a manual-download release. No remote branch or live site was changed.
