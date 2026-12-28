# Infrastructure Specification: u6-summary (U6)

Inputs: `performance-design.md`, `security-design.md` and `logical-components.md` from NFR Design, the component catalogue `components.md`, `functional-spec.md` and `contract-summary.md`. Answers Q1 and Q2 are in `infrastructure-design-questions.md`. U6 runs inside the same installed tablet app as U1 to U5. No cloud resource is created and no AWS service is selected. Only what U6 adds is listed.

## Deployment

| Facet | Choice | Rationale |
|-------|--------|-----------|
| Compute model | The installed React Native app on an Android tablet or iPad. No server, container or function of our own. | The back end is an existing service (contract-summary). |
| Networking | Outbound HTTPS only, through the U1 gateway: the agent record read, the agent production read (`mobile_mktg_store`) and, in a release build for a real user only, the agent edit write. Inbound: none. | functional-spec S1 to S8; security-design edit guard. |
| Storage strategy | On the tablet only: `elevatedNotes` (agent number and note text) in AsyncStorage. Records and production are held in memory. | NFR1.7. |
| Build kinds | Unchanged from U1: development and release. The edit guard inside C5 `update` refuses every edit in development and test builds, and for the test account in any build. | NFR1.1, NFR1.2. |
| Settings files | One new optional setting, `TEST_ACCOUNT_USERNAME`, read in `src/config/config.ts` from the settings file of the build kind (Q1 A). The project reads one file per build: `.env.development` for a development build and `.env.release` for a release build (`android/app/build.gradle` envConfigFiles); both are git-ignored. `.env.example` lists the setting with an empty value and a comment. The person's answer was that the release build takes the value from `.env.development`: since a release build reads only `.env.release`, the same username is copied into `.env.release` next to its own server values. It is a username, never a password or key. | Q1 A; security-design edit guard. |
| Missing setting | A release build without `TEST_ACCOUNT_USERNAME` blocks every edit with "Editing is not set up in this build". This supersedes the NFR1.2 wording in `security-requirements.md`. | NFR Design Q1 A. |
| Native setup | None added. No new library, permission or pod. | tech-stack-decisions. |
| Environments | No server environments of our own. In a development build the two reads reach TX or FL (reads are allowed) and no edit is sent. | Project rules. |
| IaC approach | None. | No infrastructure to provision. |
| Resource sizing | Not applicable. The 5 s block, 1 s switch and 1 s dialog targets are the limits. | performance-design. |
| Device support | Android 10 or later and iPadOS 16 or later, as in U1. The device check for this Unit runs on the Android tablet emulator only. | NFR5.1. |

## Infrastructure Services

| Service | Role | Configuration | Notes |
|---------|------|---------------|-------|
| DASH servers TX and FL | Existing back end (consumed) | Form POSTs through the gateway: record read, `mobile_mktg_store` read, `agentUpdate` write | Not provisioned here. The write is never sent in development or test. |
| AsyncStorage | Local key-value store | `elevatedNotes` key | Reached only through the storage service. |
| Local mock transport | Tests and stopwatch runs | Fixtures for the record, production and edit answers with invented data; fake gateway for the release path | Built in Code Generation. |

No database, cache service, queue, search service, CDN, DNS or load balancer is created.

## Shared Infrastructure

| Shared Resource | Owner Unit | Consumer Units | Access Boundary |
|-----------------|------------|----------------|-----------------|
| Gateway and write guard (W5 to W10) | U1 | U6 | Gateway module; `agentUpdate` is built only inside the C5 data source |
| Agent data source (C5) | U2 | U6 (adds `update`, `agencyCode`, `slot`) | Module in `data`; changes reviewed by both developers |
| Config module | U1 | U6 (adds `TEST_ACCOUNT_USERNAME`) | `src/config/config.ts` only |
| Fixtures folder | U1 | U6 tests | The shared fixtures folder |

## Traceability

See `traceability.json`. Requirements that need a setting or resource map to the rows above. Requirements about code behaviour map to the design documents and are marked N/A with the reason.

## Assumptions & Open Questions

- The release build gets the same `TEST_ACCOUNT_USERNAME` value as `.env.development`, by copying it into `.env.release` (the file a release build reads). [assumption]
- Accepted risk (Q2 B): a release build whose `.env.release` lacks the username blocks all editing with "Editing is not set up in this build". The developer who makes the release build owns the check that the value is present. [accepted risk]
- No release checklist entry is added (Q2 B), so the release edit path is covered by tests against fakes only. [assumption]
