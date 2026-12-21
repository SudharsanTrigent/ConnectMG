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
