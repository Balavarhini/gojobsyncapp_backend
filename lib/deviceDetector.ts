/**
 * Device and IP Detection Utilities
 * Detects whether client is Laptop/Desktop vs Phone/Mobile vs Tablet
 * Resolves accurate client IP address through proxies and load balancers.
 */

export interface DeviceInfo {
  deviceType: 'laptop' | 'mobile' | 'tablet' | 'desktop' | 'unknown';
  deviceCategory: 'Laptop' | 'Phone' | 'Tablet' | 'Desktop' | 'Unknown Device';
  os: string;
  browser: string;
  deviceSummary: string;
  isMobile: boolean;
  isTablet: boolean;
  isLaptop: boolean;
}

/**
 * Extracts the real client IP address from request headers or socket.
 * Handles Cloudflare (cf-connecting-ip), reverse proxies (x-real-ip, x-forwarded-for), etc.
 */
export function getClientIp(headers: Headers | Record<string, string | string[] | undefined> | any): string {
  if (!headers) return '127.0.0.1';

  const getHeader = (name: string): string | null => {
    try {
      if (typeof headers.get === 'function') {
        return headers.get(name);
      }
      const val = headers[name] || headers[name.toLowerCase()];
      if (Array.isArray(val)) return val[0] || null;
      return typeof val === 'string' ? val : null;
    } catch {
      return null;
    }
  };

  // Priority header order for real client IP
  const candidateHeaders = [
    'cf-connecting-ip',      // Cloudflare
    'x-real-ip',             // Nginx / Caddy / Traefik
    'x-client-ip',           // Apache / Squid
    'x-forwarded-for',       // Standard proxy (comma-separated list: client, proxy1, proxy2)
    'fastly-client-ip',      // Fastly CDN
    'true-client-ip',        // Akamai / Cloudflare Enterprise
    'x-cluster-client-ip',   // Rackspace / load balancers
    'forwarded-for',
    'forwarded',
  ];

  let rawIp = '';

  for (const h of candidateHeaders) {
    const val = getHeader(h);
    if (val && typeof val === 'string' && val.trim().length > 0) {
      if (h === 'x-forwarded-for' || h === 'forwarded-for') {
        // Take the first public client IP in the chain
        const parts = val.split(',').map(p => p.trim());
        rawIp = parts[0] || '';
      } else {
        rawIp = val.trim();
      }
      if (rawIp) break;
    }
  }

  return cleanIpAddress(rawIp || '127.0.0.1');
}

/**
 * Normalizes IP address:
 * - Strips IPv6-mapped IPv4 prefix (::ffff:192.168.1.1 -> 192.168.1.1)
 * - Converts ::1 to 127.0.0.1 (Localhost)
 * - Strips trailing port numbers (e.g. 136.185.14.60:54321 -> 136.185.14.60)
 */
export function cleanIpAddress(rawIp: string | null | undefined): string {
  if (!rawIp) return '127.0.0.1';
  let ip = rawIp.trim();

  // Strip IPv6-mapped IPv4 prefix
  if (ip.startsWith('::ffff:')) {
    ip = ip.replace('::ffff:', '');
  }

  // IPv6 localhost
  if (ip === '::1' || ip === '0:0:0:0:0:0:0:1') {
    return '127.0.0.1 (Localhost)';
  }

  // If port is attached to IPv4 (e.g. 192.168.1.1:44321)
  if (ip.includes(':') && ip.split(':').length === 2 && !ip.includes('::')) {
    ip = ip.split(':')[0];
  }

  // If localhost
  if (ip === '127.0.0.1') {
    return '127.0.0.1 (Localhost)';
  }

  return ip || '127.0.0.1';
}

/**
 * Parses a user agent string to identify Device Category (Laptop vs Phone vs Tablet), OS, and Browser.
 */
export function parseUserAgent(uaString: string | null | undefined): DeviceInfo {
  const ua = (uaString || '').trim();

  if (!ua || ua.toLowerCase() === 'unknown') {
    return {
      deviceType: 'unknown',
      deviceCategory: 'Unknown Device',
      os: 'Unknown OS',
      browser: 'Unknown Browser',
      deviceSummary: 'Unknown Device',
      isMobile: false,
      isTablet: false,
      isLaptop: true,
    };
  }

  const uaLower = ua.toLowerCase();

  // 1. Detect OS
  let os = 'Unknown OS';
  if (uaLower.includes('windows nt 10.0') || uaLower.includes('windows nt 11.0')) {
    os = 'Windows 11/10';
  } else if (uaLower.includes('windows nt 6.3')) {
    os = 'Windows 8.1';
  } else if (uaLower.includes('windows nt 6.2')) {
    os = 'Windows 8';
  } else if (uaLower.includes('windows nt 6.1')) {
    os = 'Windows 7';
  } else if (uaLower.includes('windows')) {
    os = 'Windows';
  } else if (uaLower.includes('iphone')) {
    const match = ua.match(/OS (\d+[._]\d+)/);
    os = match ? `iOS ${match[1].replace('_', '.')}` : 'iOS (iPhone)';
  } else if (uaLower.includes('ipad')) {
    const match = ua.match(/OS (\d+[._]\d+)/);
    os = match ? `iPadOS ${match[1].replace('_', '.')}` : 'iPadOS';
  } else if (uaLower.includes('macintosh') || uaLower.includes('mac os x')) {
    os = 'macOS';
  } else if (uaLower.includes('android')) {
    const match = ua.match(/Android\s+([0-9.]+)/i);
    os = match ? `Android ${match[1]}` : 'Android';
  } else if (uaLower.includes('cros')) {
    os = 'ChromeOS';
  } else if (uaLower.includes('ubuntu')) {
    os = 'Ubuntu Linux';
  } else if (uaLower.includes('linux')) {
    os = 'Linux';
  }

  // 2. Detect Browser
  let browser = 'Browser';
  if (uaLower.includes('edg/') || uaLower.includes('edge/')) {
    browser = 'Edge';
  } else if (uaLower.includes('opr/') || uaLower.includes('opera')) {
    browser = 'Opera';
  } else if (uaLower.includes('samsungbrowser')) {
    browser = 'Samsung Internet';
  } else if (uaLower.includes('chrome') || uaLower.includes('crios')) {
    browser = 'Chrome';
  } else if (uaLower.includes('firefox') || uaLower.includes('fxios')) {
    browser = 'Firefox';
  } else if (uaLower.includes('safari') && !uaLower.includes('chrome')) {
    browser = 'Safari';
  } else if (uaLower.includes('brave')) {
    browser = 'Brave';
  } else if (uaLower.includes('ucbrowser')) {
    browser = 'UC Browser';
  }

  // 3. Determine Device Category & Type
  // Tablet check
  const isTablet =
    uaLower.includes('ipad') ||
    uaLower.includes('tablet') ||
    uaLower.includes('silk') ||
    uaLower.includes('kindle') ||
    (uaLower.includes('android') && !uaLower.includes('mobile'));

  // Mobile Phone check
  const isMobile =
    !isTablet &&
    (uaLower.includes('iphone') ||
      uaLower.includes('ipod') ||
      (uaLower.includes('android') && uaLower.includes('mobile')) ||
      uaLower.includes('mobile') ||
      uaLower.includes('windows phone') ||
      uaLower.includes('blackberry'));

  // Laptop / Desktop check
  const isLaptop = !isTablet && !isMobile;

  let deviceType: 'laptop' | 'mobile' | 'tablet' | 'desktop' = 'laptop';
  let deviceCategory: 'Laptop' | 'Phone' | 'Tablet' | 'Desktop' = 'Laptop';

  if (isTablet) {
    deviceType = 'tablet';
    deviceCategory = 'Tablet';
  } else if (isMobile) {
    deviceType = 'mobile';
    deviceCategory = 'Phone';
  } else {
    deviceType = 'laptop';
    deviceCategory = 'Laptop';
  }

  // Format clean summary: e.g. "Laptop (Windows · Chrome)" or "Phone (iPhone · Safari)"
  let deviceSummary = '';
  if (deviceCategory === 'Laptop') {
    deviceSummary = `Laptop (${os} · ${browser})`;
  } else if (deviceCategory === 'Phone') {
    const phoneModel = uaLower.includes('iphone') ? 'iPhone' : os.startsWith('Android') ? 'Android' : 'Phone';
    deviceSummary = `Phone (${phoneModel} · ${browser})`;
  } else if (deviceCategory === 'Tablet') {
    const tabModel = uaLower.includes('ipad') ? 'iPad' : 'Tablet';
    deviceSummary = `Tablet (${tabModel} · ${browser})`;
  } else {
    deviceSummary = `${deviceCategory} (${os} · ${browser})`;
  }

  return {
    deviceType,
    deviceCategory,
    os,
    browser,
    deviceSummary,
    isMobile,
    isTablet,
    isLaptop,
  };
}
