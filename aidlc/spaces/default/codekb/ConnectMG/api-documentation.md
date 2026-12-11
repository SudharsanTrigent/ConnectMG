# API Documentation

All secrets found in the source are shown as `[redacted]`; this file names only where they are defined.

## Safety Rule for Development and Testing

The person requires that no data is ever sent to the Texas or Florida servers during development and testing, that no call plans are created with the test account, and that only login and reading calls are allowed. Every call below is marked **READ** or **WRITE**. A WRITE call creates, updates or deletes data (or sends a message). Because almost every OSIS call is a `POST`, the HTTP method does not tell reads from writes: use the `action` value or the `Table` value.

Allowed in development and test: R1 to R8 and the external read calls E1 and E2. Blocked: W1 to W10 and E3.

## Server Selection (Texas versus Florida)

- Stored value: `server_state` in local storage, `TX` (default) or `FL` (`ServerStateService`; any other value throws).
- `ApiEndpoints` reads it on every call:
  - `TX` base URL `https://osis.amwinsauto.com/osis/webapp`
  - `FL` base URL `https://fl.amwinsauto.com/osis/webapp`
  - Basic-auth username and password differ per server and are hard-coded constants in `lib/core/constants/api_endpoints.dart` ([redacted]). The header is `Authorization: Basic base64(username:password)`.
  - Agent summary web page base: `https://osis.amwinsauto.com/osis/agent_summaries` (TX) or `https://fl.amwinsauto.com/osis/agent_summaries` (FL).
- The reports API also takes `State` = `TX` or `FL` in the body.
- Switching (OSIS Server card on Home): clear `lastClosestAgent`, `lastCheckOUTAgent`, the in-memory agent record and `lastPlaceViewedID`; save the new state; wait 100 ms; refresh the call plan cache and the Home data with forced location re-initialisation. Recently viewed agents are kept in two lists (`recentlyViewedAgentsTX`, `recentlyViewedAgentsFL`). The in-memory agent cache also drops itself when it sees a different state.

## Auth and Token Handling

- Login is `POST {base}/marketingRep/` with `username` and `password`. The response is the user record; there is no token. The code stores the user JSON (`user_data`), username keys, full name, an `auth` flag, and puts the user's email in `auth_token`. The typed password is also stored in clear text (`password`) and reused to re-post login as a status poll. Do not port the password storage.
- "Authenticated" at start-up means saved `user_data` exists; there is no expiry or refresh.
- Logout only clears local storage (all keys except `elevatedNotes`, `callPlanWorkCheckListVisitedArray`, `prospectData_*`, `app_version`). A remote `/auth/logout` constant and use case exist but are not wired.
- Login error text: HTTP 4xx bodies are parsed for `message`; the login view model strips prefixes such as `Failed to perform POST Form request: `, `AppException: `, `INVALID - ` and the `(Code: nnn)` suffix to show text like "Password is incorrect."

## Error and Retry Handling

- `NetworkService._handleResponse`: 2xx returns the decoded JSON (a JSON array is turned into `{}` when empty or `{"data": [...]}` otherwise); 4xx throws `ServerException(message from body or "Client error: <code>", code)`; other codes throw `ServerException("Server error: <code>")`; transport failures and parse errors are wrapped in `NetworkException`.
- Repositories map exceptions to `ServerFailure` or `NetworkFailure` and return `Left`; there is no retry, back-off, cancel or timeout on OSIS calls. The Google Directions call has a 20-second timeout.
- Many background calls swallow errors and log them (call plan cache, stats). Stats and visit-count failures leave the previous values.
- A generic `ApiClient` (Bearer header, JSON body) exists but is not used by any data source.

## OSIS Endpoints

Common request: `POST`, `Content-Type: application/x-www-form-urlencoded`, `Authorization: Basic [redacted]`. Dates `YYYYMMDD` unless stated.

### READ calls

**R1 Login** `POST {base}/marketingRep/`
- Request: `username`, `password`.
- Response fields used: `full_name`, `email` (required), `current_checked_in_agent`, `current_checked_in_visit_id`, `last_checked_out_agent`, `security_tags` (map of strings). Saved as `user_data`; after success the app starts `saveRepCallPlanAsObject` in the background (R3) and the work checklist init.

**R2 Re-login status poll** `POST {base}/marketingRep/` (same request as R1 using the stored password)
- Used by `SummaryViewModel.updateUserCheckInStatus` (on Summary load, after check-in or out, and from the 247-second location timer) and before a manual check-in. It overwrites `user_data` with the new record.

**R3 Get call plan** `POST {base}/callPlan/`
- Request: `username`, `action=getCallPlan`, `start_date`, `end_date`, `include_cancelled_visits=N`.
- Response: object whose keys are day strings (`MM/dd/yyyy`) and whose values are arrays of visits: `VisitId`, `AgentNumber`, `AgentName`, `AgentAddress`, `AgentCity`, `AgentState`, `AgentZIP`, `AgentCurrentStatus`, `AgentStatus`, `AgentSuspCode`, `AgentMktRep`, `AgentLatitude`, `AgentLongitude`, `SunOpen`, `SunClose` through `SatOpen`, `SatClose`. Empty plan: `[]`.
- Callers: Call Plan screen (current Monday to today plus 2 months), table view and work view (Monday to Friday of the selected week), duplicate check before create (W1), background cache `jsonOSISCallPlanWorkData` (values `ERROR`, `EMPTY` or the JSON; used to look up today's visit id for check-in; returns `000` when none).

**R4 Visit stats** `POST {base}/callPlan/`
- Request: `username`, `action=visitStats`, `start_date`, `end_date`. Response: `visits_completed` (number or text).
- Home asks twice: start of week (Sunday) to today, and start of month to today.

**R5 Agent search by location** `POST {base}/agentSearch/`
- Request: `location` = `<lat>::<lng>`, `num_agents`, `radius`; optional `mkt_rep` (login username when "assigned to me"), optional `agent_current_status` (`A`, `S`, `C`, combinations joined by `::`; omitted when all three are chosen).
- Uses: nearby list (8 agents, radius 0.155343), check-out list (50 agents, radius 0.7456454), call plan build (up to 200 agents, radius 10 to 1000; unit not stated in code, confirm).
- Response: `agents[]` with `visit_id`, `distance`, `agent_number`, `agent_current_status`, `agent_status`, `agent_susp_code`, `agent_susp_date`, `agent_name1`, `agent_name2`, `agent_address1`, `agent_address2`, `agent_city`, `agent_state`, `agent_zip1`, `agent_zip2`, `lat`, `long`, `agent_location_last_update`, `agent_phone_number`, `agent_fax`, `agent_{sun|mon|tues|wed|thur|fri|sat}_{open|close}_time`, `agent_checkin_enabled`, `mkt_rep_full_name`, `mkt_rep_username`, `mkt_rep_email`, `radius`, `recent_nb_app_count`, `agent_info`, `last_contact`.

**R6 Agent search by name** `POST {base}/agentSearch/`
- Request: `multi_field_search_value`, `multi_field_search_fields=agt_name::city`, `multi_field_search_sort_order=agent_status::agt_name`, `num_agents=250`. Response: same `agents[]` shape (name, address, number, city, state used).

**R7 Agent access (agent record)** `POST {base}/`
- Request: `action=agentAccess`, `agent_number`. Used for the agent-number search, the Summary screen (cached in memory per agent and server, forced refresh after each edit) and agent-name lookup for check-out.
- Response (uppercase keys): `AGENT_NUMBER`, `AGENT_AGENCY_CODE`, `AGENT_MASTER_GROUP_CODE`, `AGENT_NAME1`, `AGENT_MAIL_*`, `AGENT_PH_AREA`, `AGENT_PH_NBR1`, `AGENT_PH_NBR2`, `AGENT_FAX_*`, `agent_current_status`, `AGENT_STATUS`, `AGENT_SUSP_CODE/REASON/DATE`, `AGENT_1099_TYPE`, `AGENT_TAX_NAME`, `AGENT_PHY_ADDR1/2`, `AGENT_PHY_CITY/ST/ZIP1/ZIP2/COUNTY`, `AGENT_PHY_LATITUDE`, `AGENT_PHY_LONGITUDE`, `AGENT_LAT_LONG_STATUS`, `AGENT_MKT_REP`, `marketing_rep`, `marketing_rep_full_name`, `marketing_rep_email`, `AGENT_E_AND_O`, `AGENT_E_AND_O_LIM`, `AGENT_EMAIL_ADDR`, `AGENT_COMPARATIVE_RATER`, `AGENT_NOTIFY_METHOD`, `AGENT_PREM_VOLUME`, `AGENT_MKTG_GRADE`, `AGENT_UW_GRADE`, `AGENT_CONTRACT_DATE`, `AGENT_CONTRACT_VERSION_NUM` (`000` no agreement on file, `001` agreement on file), `AGENT_{SUN|MON|TUES|WED|THUR|FRI|SAT}_{OPEN|CLOSE}_TIME`, `AGENT_CHECKIN_ENABLED`, `agent_id`, `callplan_total_checkins`, `callplan_total_checkins_by_current_rep`, `callplan_last_visit_date`, `callplan_last_visit_by_rep_date`, `Office Count`, `Master Count`; arrays `Officers`, `Contacts` (`AGENT_CONTACT_NAME/TITLE/EMAIL`), `AGENT_NOTES` (`NOTES_LINES`, `NOTES_SUBJECT`, `NOTES_DATE`, `NOTES_CREATE_USER`, `NOTES_CREATE_DATE`, `NOTES_CREATE_TIME`), `AGENT_MARKETING_ADVICE_NOTES`, `AGENT_COMPETITORS` (`COMPETITOR_COMPANY_NAME`, `COMPETITOR_STATE`, `COMPETITOR_ID`, `IS_AGENT_ASSIGNED` = `YES` when picked), `RECENT_POLICIES`.
- Date text `00000000` and `99999999` mean no date.

**R8 Reports** `POST {base}/reports/`
- Request: `Report=Marketing`, `Table`, `RptDate=YYYYMM` (previous month), `State`, and `Rep` (for `mobile_mktg_rep`) or `Office` (for `mobile_mktg_store` and `mobile_mktg_prefix`; Office is the agent number).
- Tables: `mobile_mktg_rep` (rep totals on Home), `mobile_mktg_store` (agent production on Summary), `mobile_mktg_prefix` (drilldown by prefix). Empty answer is `{"success": []}`. Fields include agency and office counts and WP, PIF, NBC, RQC, IL, EP series for MTD, YTD, ITD and their `_DELTA_D` change values; sums start at 0.00001 to avoid zero division.

### WRITE calls (blocked in development and test)

| ID | Request | What it changes | Called from |
|---|---|---|---|
| W1 | `POST {base}/callPlan/` `action=createCallPlan`, `username`, `call_plan` = JSON text `[{"checkin_date": <YYYYMMDD number>, "visits": [{"id": "<visitId>"} or {"number": "<agentNumber>"}]}]` (only days that have agents; Monday to Friday) | CREATES a week of visits | table view `createCallPlan`, optimise routes `createCallPlan` |
| W2 | `POST {base}/callPlan/` `action=updateVisits`, `username`, `visits` = JSON text `[{"visit_id": <number or text>, "visit_status": "C"}]` | UPDATES a visit to cancelled | table view `removeAgentFromSelectedDay` (edit mode, agent with visit id) |
| W3 | `POST {base}/callPlan/` `action=checkIn`, `username`, `agent_number`, `checkin_date`, `checkin_time` (HHMMSSSS, last two digits are hundredths), `visit_type` (`C` with `visit_id`, or `A`) | CREATES a check-in | summary `manualCheckIn` |
| W4 | `POST {base}/callPlan/` `action=checkOut`, `username`, `agent_number`, `visit_id`, `checkout_date`, `checkout_time` | UPDATES the visit; also fired automatically by the geofence counter | summary `manualCheckOut`, `updateUserCheckInStatus` |
| W5 | `POST {base}/` `action=agentUpdate`, `agent_number`, `new_contact` = JSON `{"NOTES_AUTHOR": <login username>, "NOTES_SUBJECT": "<subject> - <reason code>", "NOTES_LINES": <text>}` | CREATES a contact note | notes view model `saveNotes` |
| W6 | `POST {base}/` `action=agentUpdate`, `agent_number`, `agent_comparative_rater` | UPDATES rater | summary `updateRater` |
| W7 | same with `competitors` = `1,2,3` or `0` | UPDATES competitors | summary `updateCompetitors` |
| W8 | same with `agent_contact_name{n}`, `agent_contact_title{n}`, `agent_contact_email{n}`, n = 1 to 5 | UPDATES contact slot n | summary `updateContact` |
| W9 | same as W8 with all three empty | DELETES contact slot n | summary `deleteContact` |
| W10 | same with any of `agent_email_addr`, `agent_ph_area`, `agent_ph_nbr1`, `agent_ph_nbr2`, `agent_prem_volume`, `agent_{mon|tues|wed|thur|fri|sat|sun}_{open|close}_time` | UPDATES agent info and hours | summary `updateAgentInfo` |

Other WRITE-like behaviour: none of R1 to R8 sends data beyond its lookup keys, but R1 and R2 send the real password.

## External Services

- **E1 Google Geocoding** (READ): `GET https://maps.googleapis.com/maps/api/geocode/json?key=[redacted]&address=<text>`. Uses `results[0].geometry.location.lat/lng` and `formatted_address`. Used by call plan build "set region".
- **E2 Google Directions** (READ): `GET https://maps.googleapis.com/maps/api/directions/json?key=[redacted]&origin=<lat,lng>&destination=<lat,lng>&waypoints=optimize:true|<lat,lng>|...` (20 s timeout). Uses `status`, `routes[0].legs[].distance.value`, `legs[].duration.value`, `overview_polyline.points`, `waypoint_order`. Rules: drop agents without numeric coordinates; origin (the rep's saved position) is used only if the Haversine distance to the agents' centre is under 100 km, otherwise the first agent is the origin; the last agent is the destination; `optimize:true` only when there are at least 2 waypoints; one agent gives a trivial route.
- **E3 Clickatell SMS** (WRITE, sends a message): `POST https://api.clickatell.com/rest/message`, headers `Authorization: Bearer [redacted]` and `X-Version: 1`, body `{"text", "to": ["+1<10 digits>"], "mo": "1", "from": "[redacted sender number]"}`. Text format: `DASH CP Visit: (<MMM d  h:mm a>)`, newline, `<agentName> (<agentNumber>)`, newline, `<address>`. Sent to the rep's own saved mobile number.
- **Google Maps JavaScript** (READ) loaded by `assets/html/map.html` with a key placeholder replaced at runtime ([redacted]).
- **Agent statistics page** (opened in the browser): `{summaries base}/acid/show/<agentNumber>#statistics_tab`.
- **Email**: `mailto:` draft (Outlook on Windows) with fallback to Chrome or the default browser opening Gmail (`mail.google.com`, if the sender email is Gmail) or Outlook web (`outlook.office.com`) compose. Templates in `core/constants/email_templates.dart` (Custom, Post-Visit Follow-Up, Loss Ratio Discussion, Production Check-In) with `{{Field}}` merge tokens.

## Defined but Unused Endpoints

`/auth/logout`, `/auth/refresh`, `/auth/status`, `/user/profile`, `/user/update`; `EnvironmentConfig` URLs `dev-api.example.com`, `staging-api.example.com`, `api.example.com`. Do not port.

## Local Storage Contract (Flutter shared_preferences keys)

`server_state`, `user_data`, `login_username`, `username`, `osis_username`, `fullname`, `userID`, `auth`, `auth_token` (holds an email), `password` (do not port), `user_email`, `mobile_number`, `user_latitude`, `user_longitude`, `location_last_update`, `lastClosestAgent`, `lastCheckOUTAgent`, `lastPlaceViewedID`, `recentlyViewedAgentsTX`, `recentlyViewedAgentsFL`, `jsonOSISCallPlanWorkData`, `callPlanWorkCheckListDate`, `callPlanWorkCheckListVisitedArray`, `call_plan_build_results`, `call_plan_selected_start_date`, `call_plan_selected_end_date`, `call_plan_search_latitude`, `call_plan_search_longitude`, `call_plan_search_name`, `call_plan_tableview_origin`, `call_plan_flow_mode`, `call_plan_table_selected_day`, `optimise_routes_assigned_agents_by_date`, the per-user scheduler key (`StorageService.callPlanSchedulerKey(username)`), `call_plan_work_checked_agents_<yyyy-MM-dd>`, `call_plan_work_week_start`, `call_plan_work_week_agents`, `notesSubject`, `notesReasonCode`, `elevatedNotes`, `outOfGeoFenceRangeCount`, `lastCheckInDateTime`, `prospectData_files`, `prospectData_selected`, `prospectData_<fileName>`, `app_version`.
