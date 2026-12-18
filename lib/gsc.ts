import { google } from 'googleapis';

/**
 * Creates an authenticated Google Search Console client using
 * a Service Account (recommended for server-side use).
 *
 * Required env vars:
 *   GSC_SERVICE_ACCOUNT_EMAIL  – service account email
 *   GSC_PRIVATE_KEY            – private key (with \n escaped)
 *   GSC_SITE_URL               – e.g. https://gojobsync.com/
 */
function getSearchConsoleClient() {
  const auth = new google.auth.GoogleAuth({
    credentials: {
      client_email: process.env.GSC_SERVICE_ACCOUNT_EMAIL,
      private_key: process.env.GSC_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    },
    scopes: ['https://www.googleapis.com/auth/webmasters.readonly'],
  });

  return google.searchconsole({ version: 'v1', auth });
}

export const SITE_URL = process.env.GSC_SITE_URL ?? '';

export default getSearchConsoleClient;
