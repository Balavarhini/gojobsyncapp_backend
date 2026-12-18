/**
 * Utility to encode, detect, and parse external job application links (Company Website / ATS Apply).
 * Allows employers to specify whether candidates apply on GoJobSync or get redirected to their official site.
 * Preserves 100% backward compatibility and zero database schema alterations.
 */

export interface JobApplyConfig {
  isExternal: boolean;
  applyUrl: string | null;
}

const APPLY_URL_REGEX = /<!--\s*APPLY_EXTERNAL_URL:\s*(https?:\/\/[^\s>]+)\s*-->/i;

/**
 * Validates whether a string is a well-formed http(s) URL
 */
export function isValidHttpUrl(string: string): boolean {
  if (!string || typeof string !== 'string') return false;
  const trimmed = string.trim();
  if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
    return false;
  }
  try {
    const url = new URL(trimmed);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch (_) {
    return false;
  }
}

/**
 * Appends the external apply metadata marker to the job description
 */
export function encodeExternalApplyUrl(url: string): string {
  const cleanUrl = url.trim();
  if (!cleanUrl) return '';
  return `<!-- APPLY_EXTERNAL_URL: ${cleanUrl} -->`;
}

/**
 * Parses a job description to determine if the job is an external application
 */
export function parseJobApplyInfo(description?: string | null): JobApplyConfig {
  if (!description || typeof description !== 'string') {
    return { isExternal: false, applyUrl: null };
  }
  const match = description.match(APPLY_URL_REGEX);
  if (match && match[1]) {
    const url = match[1].trim();
    if (isValidHttpUrl(url)) {
      return {
        isExternal: true,
        applyUrl: url
      };
    }
  }
  return {
    isExternal: false,
    applyUrl: null
  };
}

/**
 * Strips the metadata comment and unwanted backslash escape sequences
 * from the job description for clean user-facing presentation.
 */
export function formatJobDescription(description?: string | null): string {
  if (!description || typeof description !== 'string') return '';
  return description
    .replace(APPLY_URL_REGEX, '')
    .replace(/\\+r\\+n/g, '\n')
    .replace(/\\+n/g, '\n')
    .replace(/\\+r/g, '')
    .replace(/\\+t/g, ' ')
    .replace(/\\+/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Strips the metadata comment from the job description for clean user-facing presentation
 */
export function stripApplyMetadata(description?: string | null): string {
  return formatJobDescription(description);
}
