/**
 * Parses a location value that may be stored as a JSON string
 * (e.g., {"country":"UAE","state":"Dubai","district":"Dubai","city":"Dubai"})
 * or as a plain string (e.g., "Chennai, India").
 * 
 * Returns a human-readable string.
 */
export function parseLocation(location: string | null | undefined, fields: string[] = ['city', 'district', 'state', 'country']): string {
  if (!location) return '';
  
  const trimmed = location.trim();
  if (!trimmed.startsWith('{')) return trimmed;
  
  try {
    const loc = JSON.parse(trimmed);
    const parts = fields
      .map(f => loc[f])
      .filter(Boolean);
    return parts.join(', ') || trimmed;
  } catch {
    return trimmed;
  }
}
