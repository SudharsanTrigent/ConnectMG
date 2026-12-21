# Project-Level Rules

> Project-specific specialisation and corrections. Loaded after `org.md` and
> `team.md` as strict-additive guidance.
> Populated by practices-discovery and the self-learning loop.
>
> Use sparingly: most teams don't need a project layer. Reach for it
> only when this specific project needs stable, durable guidance beyond the
> team practice (for example, package-specific release checks or an additional
> regression suite for a legacy component).

## Way of Working

<!-- Project-specific specialisation. Example: -->
<!-- This monorepo requires package-scoped branch names and a package owner -->
<!-- review in addition to the team's normal merge policy. -->
<!-- A project that merges into another branch than team.md names says so on its own line, read before team.md's: -->
<!-- - **Integration branch**: develop -->

- **Integration branch**: develop
- Developers branch from develop and open their pull requests into develop. The main branch holds frozen, release-ready code: it is never branched from for Unit work and nothing is merged into it directly. After develop integration is done, a reviewer promotes develop into main. This replaces the earlier team rule that named main as the integration branch. (learned 2026-12-21) <!-- cid:261209-connectmg-rn-rewrite:functional-design:7c836530b2ab76a66bd5da11f2539d7ac65b1dc81b9e7caa9b398cc3766d498d -->

## Walking Skeleton

<!-- Project-specific specialisation. Example: -->
<!-- The walking skeleton must exercise the legacy service adapter as well -->
<!-- as the new service boundary. -->

## Testing Posture

<!-- Project-specific specialisation. -->

## Guard Policy

<!-- Project-specific. Mode: strict, relaxed, or off. Strict here holds for every intent, whatever one person asks in chat; relaxed or off here applies to every intent whose policy came from its scope, unless the person sets another; changing this line changes it. A section under the retired Change Control heading, written by an earlier release, is still read. -->

## Deployment

<!-- Project-specific specialisation. -->

## Code Style

<!-- Project-specific specialisation. -->

## Tech Stack

<!-- Technology choices locked for this project. -->

## Decided

<!-- Decisions made in earlier stages that should not be re-asked. -->
<!-- Format: DECIDED: [decision] (Stage [slug], [date]) -->

## Scope Overrides

<!-- Custom scope rules for this project. -->

## Forbidden

<!-- Populated by practices-discovery affirmation gate. -->
<!-- Format: - NEVER [behavior] (affirmed [date]) -->
<!-- Example: - NEVER throw exceptions across service layer boundaries (affirmed 2026-05-17) -->

- NEVER store passwords or API keys in code or in AI-DLC documents. (affirmed 2026-12-10)

- NEVER send data to the Texas or Florida servers during development or testing, and never create call plans with the test account. Only login and reading calls are allowed with the test account; calls that create or change call plans, notes, contacts, prospects, check-ins or SMS are never made. The Flutter call to updateUserCheckInStatus runs on a timer and can auto check-out, so it must be disabled in the port. (affirmed 2026-12-10)

- NEVER modify the Flutter source under reference/flutter-windows/Amwins Dash App; it is read-only. (affirmed 2026-12-10)

## Mandated

<!-- Populated by practices-discovery affirmation gate. -->
<!-- Format: - ALWAYS [behavior] (affirmed [date]) -->
<!-- Example: - ALWAYS use Result<T,E> for fallible operations in service layer (affirmed 2026-05-17) -->

- ALWAYS use the existing src/ layout (config, core, data, domain, presentation). (affirmed 2026-12-10)

- ALWAYS use mock server responses in automated tests and block calls that create or change data in development builds. (affirmed 2026-12-10)

- ALWAYS stop after each Unit's code-generation stage and ask the person to test that Unit's screens on an Android tablet emulator or iPad simulator (run /aidlc-unit-device-check), and wait for their Pass or Fail before starting the next Unit. (learned 2026-12-13) <!-- cid:261209-connectmg-rn-rewrite:functional-design:d985671aa2489f5669f10c93d43e0dfef28f7cca2fa3381e70a89dcc9bc64f78 -->

## Corrections

<!-- Project-specific corrections from human feedback. -->
<!-- Format: NEVER/ALWAYS [behavior] (learned [date]) -->
- ALWAYS limit real-server calls during development and testing to check-in, check-out and the automatic check-out on both the Texas and Florida servers, and revert that data through the Web App. NEVER send notes or any other data-changing call to the real servers. This narrows the earlier rule that no data is ever sent to the servers. (learned 2026-12-10) <!-- cid:261209-connectmg-rn-rewrite:requirements-analysis:5b6ceaefee872ba0f56382039f11ddcee3d643ca3a1c5503737c65e87a4cd2df -->
