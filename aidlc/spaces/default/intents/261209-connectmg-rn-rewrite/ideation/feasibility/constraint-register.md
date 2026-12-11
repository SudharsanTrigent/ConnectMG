# Constraint Register: ConnectMG (DASH rewrite in React Native)

Upstream input: `intent-statement.md` (Intent Capture & Framing).

## Technical Constraints

| ID | Constraint | Source |
|----|------------|--------|
| C-T1 | The app is built in React Native with TypeScript for Android tablets and iPads, in light and dark mode. | [desc] |
| C-T2 | The backend is unchanged. Texas and Florida servers are both supported. | [desc] [Q1] |
| C-T3 | The Flutter code is the source of truth for logic and API flow, over the older API document. | [desc] |
| C-T4 | The code uses the existing `src/` layout: config, core, data, domain, presentation. | [desc] |
| C-T5 | The supported OS versions are those the project's React Native version supports. | [Q7] |
| C-T6 | The Flutter source under `reference/flutter-windows/Amwins Dash App` is read-only. | [desc] |

## Organizational Constraints

| ID | Constraint | Source |
|----|------------|--------|
| C-O1 | The team mixes experienced and new React Native and TypeScript developers. | [Q2] |
| C-O2 | Timeline and budget are not yet defined. | [Q4] |
| C-O3 | The distribution route to reps' tablets is not yet defined. | [Q5] |
| C-O4 | The product owner decides scope. | `intent-statement.md` (from Intent Capture) |

## Regulatory and Security Constraints

| ID | Constraint | Source |
|----|------------|--------|
| C-R1 | Prospect and contact details are handled and company policy applies. No specific regulation is named. | [Q3] |
| C-R2 | Passwords and API keys are never stored in code or in AI-DLC documents. | [desc] |

## Testing Constraints

| ID | Constraint | Source |
|----|------------|--------|
| C-X1 | Developers use hard-coded test locations (latitude, longitude, and a radius the API accepts) for development. | [Q6] |
| C-X2 | The marketing account has Texas and Florida access and is on production. Edits during testing would change real prospect records. | [Q6] [Q8] |

## Assumptions & Open Questions

None.
