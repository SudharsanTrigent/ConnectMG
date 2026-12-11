# Infrastructure Specification: u1-app-skeleton (U1)

Inputs: `performance-design.md`, `security-design.md` and `logical-components.md` from NFR Design, the component catalogue `components.md`, the functional-spec (`functional-spec.md`) and `contract-summary.md`. Answers Q1 to Q3 are in `infrastructure-design-questions.md`. The app is a tablet app with no server of its own: the DASH servers (TX and FL) and Google already exist. No cloud resources are created by this Unit, so no AWS service is selected.

## Deployment

| Facet | Choice | Rationale |
|-------|--------|-----------|
| Compute model | The installed React Native app on an Android tablet or iPad. No server, container or function of our own. | The back end already exists (contract-summary E1). |
| Networking | Outbound HTTPS form calls from the tablet to the TX or FL server through the gateway. Inbound traffic: none. | Functional-spec W6. The known server addresses start with https; no rule forces it (security-design, Q1 B in NFR Design). |
| Storage strategy | On the tablet only: keychain (username, password), AsyncStorage (user record, theme, server). | security-design: Credential Storage. |
| Build kinds | Two: development and release (Q1 A). The automated test run is a Jest run, not a third build, and mocks every call. | Keeps the write-guard behavior to three cases that map onto two settings files plus the test run. |
| Settings files | One `.env` file per build kind, kept out of git, handed over by the project owner. A committed `.env.example` lists the setting names with empty values. | NFR1.5, security-design: Build-time Configuration. |
| Environments | No staging or production servers of our own. Development builds reach TX or FL for reads and the three check-in family calls only. Release builds allow all calls. | Project rules, functional-spec W6. |
| IaC approach | None. No cloud resources exist to describe. | No infrastructure to provision. |
| Resource sizing | Not applicable. The 4-second start and 1-second tap targets are the only capacity limits (performance-design). | NFR7.1, NFR7.2. |
| Device support | Android 10 or later and iPadOS 16 or later. | NFR5.1. |

## Infrastructure Services

| Service | Role | Configuration | Notes |
|---------|------|---------------|-------|
| Device keychain or keystore | Secret store | Unlocked-only, this-device-only access (security-design) | One component reaches it (SecureStore in logical-components). |
| AsyncStorage | Local key-value store | Theme, server, user record | One component reaches it (LocalStore). |
| DASH servers TX and FL | Existing back end (consumed) | Form POST through the gateway | Not provisioned here. |
| Local mock server | Start-time measurement only | Answers in 2 seconds, no real call | Built when the first release build exists (performance-design, Q7 A). |

No database, cache, queue, search service, CDN, DNS or load balancer is created.

## Shared Infrastructure

| Shared Resource | Owner Unit | Consumer Units | Access Boundary |
|-----------------|------------|----------------|-----------------|
| Gateway, Session, Theme, Logger and Config modules | U1 | U2, U4, U5, U6, U7 | TypeScript interfaces C0 to C3 in the domain layer (contract-summary) |
| `.env` build settings | U1 | All Units that call a server | Read only through the Config module |

## Traceability

See `traceability.json`. Requirements that need a resource or setting map to the rows above; requirements about code behavior map to the design documents and are marked N/A here with the reason.

## Assumptions & Open Questions

- The release build is produced on a developer's machine and installed by hand until distribution is planned. [assumption]
- Android signing keys and iOS signing are handled when distribution is planned and are not designed here. [assumption]
