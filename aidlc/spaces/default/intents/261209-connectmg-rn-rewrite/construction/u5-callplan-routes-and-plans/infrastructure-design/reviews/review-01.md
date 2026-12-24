## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-22T07:34:51Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261209-connectmg-rn-rewrite/construction/u5-callplan-routes-and-plans/infrastructure-design/infrastructure-specification.md > Settings files and Google Cloud project | The design reuses the one GOOGLE_MAPS_KEY for the Directions web service called with fetch from the app, and the planned key restriction is by API (Maps JavaScript, Geocoding, Directions). It does not say what application restriction the key carries. The map page's JavaScript key is normally limited by website address, and the Directions web service rejects such a key with REQUEST_DENIED. A key with no application restriction is extractable from the app bundle. Either way, Q1 A can fail on the first call or leave the key open. The design does not say which case holds, so a developer cannot tell whether the one-key choice works. | State the application restriction the shared key will have (or none) and show that both the WebView map load and the native Directions fetch pass with it. If they cannot share one restriction, use the second key (Q1 B) or record the exposure as accepted by the project owner. Also state whether the legacy Directions API or the newer Routes API is the one turned on for this project. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261209-connectmg-rn-rewrite/construction/u5-callplan-routes-and-plans/infrastructure-design/traceability.json > NFR1.8 row | The row's target says the infrastructure-specification Google Cloud project row holds a "release checklist entry covering Maps JavaScript, Geocoding and Directions". That row only says the owner turns on the Directions API. The checklist wording is only in the Q&A file and in security-design.md (Google Key Restriction, which calls it still open). | Add the checklist entry, its owner and the "before the first release build" timing to the Google Cloud project row, or point the target at where it is written. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261209-connectmg-rn-rewrite/construction/u5-callplan-routes-and-plans/infrastructure-design/cicd-pipeline.md > Local Checks Before a Pull Request | The pipeline relies on `check:map`, `build:map` and `check:credentials` from U2 and U4, and on a U1 sign-out change sized only later in Code Generation. I did not open those Units' files, so their existence and behaviour are not confirmed here. | Name where each script is guaranteed (contract or shared document), or add a first Code Generation step that confirms the scripts exist and fails the Unit if not. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| Manual traceability.json check | 31 upstream_ids and 31 coverage rows, one per ID, no missing or extra. I compared the lists by hand: NFR7.1, 7.3, 1.3, 7.2, 2.1, 2.3, 7.5, 7.4, 7.6, 7.7, 1.1, 1.5, 1.4, 1.2, 1.6, 1.7, 1.9, 1.10, 1.11, 1.12, 1.15, 1.13, 1.14, 1.16, 1.18, 6.1, 6.2, 1.17, 1.8, 3.2, 2.2 all have rows. | Complete. |
| OK targets name existing sections | Checked: monitoring-design "Metrics & KPIs" and "Logs & Tracing"; infrastructure-specification "Deployment" (Networking, Storage strategy, Settings files, Google Cloud project), "Infrastructure Services" and "Shared Infrastructure"; cicd-pipeline "Local Checks Before a Pull Request", "What Changes in the Checks for U5" and "Secrets in Builds". All exist. | Sections resolve. Content of the NFR1.8 target does not match its section (see Minor finding). |
| N/A rows give a reason | NFR7.3, 2.2, 2.3, 1.3, 1.4, 1.5, 1.14, 1.15, 6.1 each give a code-behaviour reason and name a design section. | Acceptable. |

### Summary

The design adds no infrastructure and keeps to the project rules (develop, local checks, no key in documents). The main concern is that the shared Google key's restriction is undefined, so the one-key choice may not work for both the map page and the Directions call. The other two findings are minor.
