/**
 * Non-secret app settings for the Home and agent features (U2).
 * Values come from the functional-spec and NFR designs; none is a credential.
 */
/** Visit goal for one week. */
export const GOAL_WEEK_TARGET = 30;
/** Visit goal for one month. */
export const GOAL_MONTH_TARGET = 130;
/** Most search rows drawn in the dropdown. */
export const SEARCH_ROW_LIMIT = 50;
/** Wait after the last keystroke before a search is sent. */
export const SEARCH_WAIT_MS = 400;
/** Fewest trimmed characters that start a search. */
export const SEARCH_MIN_CHARS = 3;
/** Most characters of the typed text that are used. */
export const SEARCH_MAX_CHARS = 60;
/** Time for the normal position read. */
export const POSITION_READ_MS = 3000;
/** Extra time for the Android system location manager read. */
export const POSITION_FALLBACK_MS = 2000;
/** A position newer than this is reused by the Home load (4 minutes). */
export const POSITION_REUSE_MS = 240000;
/** Most agents kept in a recently viewed list. */
export const RECENT_LIMIT = 19;
/** Agents asked for by the nearby search. */
export const NEARBY_COUNT = 8;
/** Radius of the nearby search (about 250 m). */
export const NEARBY_RADIUS = 0.155343;
/** Agents asked for by the check-out range search. */
export const CHECKOUT_COUNT = 50;
/** Radius of the check-out range search (about 1.2 km). */
export const CHECKOUT_RADIUS = 0.7456454;
/** A whole number above this value is an agent number search. */
export const AGENT_NUMBER_MIN = 99999;
/** App version shown in the profile menu (same as the Flutter app, app_strings.dart). */
export const APP_VERSION = '2.0.6';

// Settings of the Call Plan Unit (U4). None is a secret.
/** The fixed address the map page is loaded under. It is not a real site. */
export const MAP_BASE_URL = 'https://connectmg.local/map/';
/** Time allowed for one Google geocoding call. */
export const GEOCODE_TIMEOUT_MS = 20000;
/** A Home focus refresh is skipped when the call plan copy loaded less than this ago. */
export const HOME_REFRESH_SKIP_MS = 60000;
/** Smallest and largest search radius, and the default. */
export const RADIUS_MIN = 10;
export const RADIUS_MAX = 1000;
export const RADIUS_DEFAULT = 400;
/** Most agents asked for by the region search. */
export const MAX_AGENTS = 200;
/** The call plan is read from the current Monday to this many months ahead. */
export const PLAN_RANGE_MONTHS = 2;
// Settings of the Routes and Plans Unit (U5). None is a secret.
/** Time allowed for one Google Directions call. */
export const DIRECTIONS_TIMEOUT_MS = 20000;
/** Most waypoints Google accepts in one request. */
export const WAYPOINT_LIMIT = 23;
/** The tablet's position is used as the route start only when this close to the agents. */
export const ORIGIN_LIMIT_KM = 100;
/** Most ticks kept for one week. */
export const MAX_TICKS_PER_WEEK = 1000;
/** Most points of one decoded route line. */
export const MAX_ROUTE_POINTS = 50000;
/** Longest encoded route line accepted from Google. */
export const MAX_ENCODED_LINE = 100000;
// Settings of the Summary Unit (U6).
/** The agent Summary shows when none was viewed yet (Flutter summary_view_model.dart, _defaultPlaceID). */
export const DEFAULT_SUMMARY_AGENT = '999999';
