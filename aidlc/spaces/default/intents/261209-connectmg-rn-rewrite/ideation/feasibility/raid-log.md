# RAID Log: ConnectMG (DASH rewrite in React Native)

Upstream input: `intent-statement.md` (Intent Capture & Framing).

## Risks

| ID | Risk | Mitigation to decide later | Source |
|----|------|----------------------------|--------|
| R-1 | Testing edits change real prospect records, because the test account is on production | Ask for a non-production environment or agree on test-only records and a no-write mode before Construction | [Q8] |
| R-2 | Mixed React Native experience slows early work | Plan shared conventions and review early | [Q2] |
| R-3 | Behavior in the Flutter app differs from the older API document | Treat the Flutter code as the source of truth and verify flows against it | [desc] |
| R-4 | No timeline or budget, so scope cannot be checked against a limit | Set a target date before Delivery Planning | [Q4] |
| R-5 | Release route is undefined, so signing and store rules appear late | Decide the route before Deployment stages | [Q5] |

## Assumptions

None.

## Issues

| ID | Issue | Source |
|----|-------|--------|
| I-1 | The test account is on production, and no test environment is known to exist | [Q8] [Q6] |

## Dependencies

| ID | Dependency | Source |
|----|-----------|--------|
| D-1 | The unchanged DASH backend on Texas and Florida servers | [Q1] [desc] |
| D-2 | The Flutter source as the reference for logic and API flow | [desc] |
| D-3 | Figma exports (light and dark) and design assets | [desc] |
| D-4 | A marketing account with Texas and Florida access | [Q6] |

## Assumptions & Open Questions

None.
