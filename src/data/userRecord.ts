/**
 * The saved user record. Fields follow the login response (api-documentation R1):
 * full_name, email, current_checked_in_agent, current_checked_in_visit_id,
 * last_checked_out_agent and security_tags. It holds no password or token.
 */
export interface UserRecord {
  fullName: string;
  email: string;
  securityTags: Record<string, string>;
  currentCheckedInAgent: string | null;
  currentCheckedInVisitId: string | null;
  lastCheckedOutAgent: string | null;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function textOrNull(value: unknown): string | null {
  if (typeof value === 'string') {
    return value.length > 0 ? value : null;
  }
  if (typeof value === 'number') {
    return String(value);
  }
  return null;
}

function tagsFrom(value: unknown): Record<string, string> {
  const tags: Record<string, string> = {};
  if (isObject(value)) {
    Object.keys(value).forEach(key => {
      const tag = value[key];
      if (typeof tag === 'string') {
        tags[key] = tag;
      }
    });
  }
  return tags;
}

/** Reads the login response. Returns null when full_name or email is missing. */
export function parseUserRecord(body: unknown): UserRecord | null {
  if (!isObject(body)) {
    return null;
  }
  const fullName = body.full_name;
  const email = body.email;
  if (typeof fullName !== 'string' || typeof email !== 'string') {
    return null;
  }
  return {
    fullName,
    email,
    securityTags: tagsFrom(body.security_tags),
    currentCheckedInAgent: textOrNull(body.current_checked_in_agent),
    currentCheckedInVisitId: textOrNull(body.current_checked_in_visit_id),
    lastCheckedOutAgent: textOrNull(body.last_checked_out_agent),
  };
}

/** Reads a record that was saved by this app. Returns null when it cannot be read. */
export function readSavedUserRecord(text: string): UserRecord | null {
  try {
    const parsed: unknown = JSON.parse(text);
    if (
      isObject(parsed) &&
      typeof parsed.fullName === 'string' &&
      typeof parsed.email === 'string' &&
      isObject(parsed.securityTags)
    ) {
      return {
        fullName: parsed.fullName,
        email: parsed.email,
        securityTags: tagsFrom(parsed.securityTags),
        currentCheckedInAgent: textOrNull(parsed.currentCheckedInAgent),
        currentCheckedInVisitId: textOrNull(parsed.currentCheckedInVisitId),
        lastCheckedOutAgent: textOrNull(parsed.lastCheckedOutAgent),
      };
    }
    return null;
  } catch {
    return null;
  }
}
