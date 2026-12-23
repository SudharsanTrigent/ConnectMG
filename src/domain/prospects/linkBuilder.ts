/**
 * Builds the maps, phone and email links of the detail sheet (functional-spec
 * W7, NFR6.4). Each builder returns null when its button must be disabled.
 * Values are encoded or reduced to safe characters; nothing is used as a path or markup.
 */
import type { Prospect } from './types';

const MAPS_BASE = 'https://www.google.com/maps/search/?api=1&query=';

/** Google Maps search link from the non-blank Address, City, State, Zip and Country. */
export function mapsLink(prospect: Prospect): string | null {
  const parts = [
    prospect.address,
    prospect.city,
    prospect.state,
    prospect.zip,
    prospect.country,
  ]
    .map(part => part.trim())
    .filter(part => part !== '');
  if (parts.length === 0) {
    return null;
  }
  return `${MAPS_BASE}${encodeURIComponent(parts.join(', '))}`;
}

/** `tel:` with digits only and one leading `+`; null when the value has no digit. */
export function phoneLink(prospect: Prospect): string | null {
  const value = prospect.phone.trim();
  const digits = value.replace(/\D/g, '');
  if (digits === '') {
    return null;
  }
  return `tel:${value.startsWith('+') ? '+' : ''}${digits}`;
}

/** `mailto:` with the encoded value; null unless it has one `@` and no space or line break. */
export function emailLink(prospect: Prospect): string | null {
  const value = prospect.email.trim();
  if (value === '' || value.split('@').length !== 2) {
    return null;
  }
  // eslint-disable-next-line no-control-regex
  if (/[\s\u0000-\u001f\u007f]/.test(value)) {
    return null;
  }
  return `mailto:${encodeURIComponent(value)}`;
}
