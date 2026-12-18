/**
 * Comprehensive Email Validation Engine
 * Validates syntax, checks for invalid/typo TLDs (e.g., .con instead of .com),
 * detects misspelled popular domains (e.g., gamil.com), and blocks disposable/fake email providers.
 */

export interface EmailValidationResult {
  isValid: boolean;
  error?: string;
  suggestion?: string;
  cleanEmail: string;
}

// Common typo top-level domains that do not exist or are accidental misspellings
const INVALID_TYPO_TLDS = new Set([
  'con',    // typo for com
  'cpm',    // typo for com
  'ocm',    // typo for com
  'cmo',    // typo for com
  'comm',   // typo for com
  'coom',   // typo for com
  'xom',    // typo for com
  'vom',    // typo for com
  'col',    // typo for com
  'cm',     // typo for com or Cameroon (rarely used for consumer email)
  'ogr',    // typo for org
  'prg',    // typo for org
  'orgg',   // typo for org
  'nte',    // typo for net
  'nett',   // typo for net
  'ed',     // typo for edu
  'coi',    // typo for co.in or com
]);

// Misspelled popular domain providers and their corrections
const DOMAIN_TYPO_SUGGESTIONS: Record<string, string> = {
  'gamil.com': 'gmail.com',
  'gmial.com': 'gmail.com',
  'gmaill.com': 'gmail.com',
  'gmaik.com': 'gmail.com',
  'gmai.com': 'gmail.com',
  'gmal.com': 'gmail.com',
  'gmeil.com': 'gmail.com',
  'gmail.con': 'gmail.com',
  'gmail.co': 'gmail.com',
  'gmail.cm': 'gmail.com',
  'gmail.cpm': 'gmail.com',
  'gmail.ocm': 'gmail.com',

  'yaho.com': 'yahoo.com',
  'yhaoo.com': 'yahoo.com',
  'yahooo.com': 'yahoo.com',
  'yahoo.con': 'yahoo.com',
  'ymail.con': 'ymail.com',

  'hotmial.com': 'hotmail.com',
  'hotmai.com': 'hotmail.com',
  'hotmali.com': 'hotmail.com',
  'hotmail.con': 'hotmail.com',

  'outlok.com': 'outlook.com',
  'outloo.com': 'outlook.com',
  'outlock.com': 'outlook.com',
  'outlook.con': 'outlook.com',

  'iclud.com': 'icloud.com',
  'icoud.com': 'icloud.com',
  'icloud.con': 'icloud.com',
};

// Known temporary, burner, and disposable fake email providers
const DISPOSABLE_EMAIL_DOMAINS = new Set([
  'mailinator.com',
  'tempmail.com',
  'temp-mail.org',
  'tempmail.net',
  '10minutemail.com',
  '10minutemail.net',
  'guerrillamail.com',
  'guerrillamail.net',
  'guerrillamail.org',
  'guerrillamail.biz',
  'guerrillamail.info',
  'sharklasers.com',
  'grr.la',
  'throwawaymail.com',
  'yopmail.com',
  'yopmail.fr',
  'yopmail.net',
  'dispostable.com',
  'fakeinbox.com',
  'trashmail.com',
  'trashmail.net',
  'trashmail.me',
  'getairmail.com',
  'maildrop.cc',
  'inboxkitten.com',
  'burnermail.io',
  'crazymailing.com',
  'nada.ltd',
  'mohmal.com',
  'mytemp.email',
  'tempail.com',
  'fakemailgenerator.com',
  'dropmail.me',
  'armyspy.com',
  'cuvox.de',
  'dayrep.com',
  'fleckens.hu',
  'gustr.com',
  'jourrapide.com',
  'rhyta.com',
  'superrito.com',
  'teleworm.us',
  'einrot.com',
]);

// Dummy test placeholders commonly entered during testing
const DUMMY_EMAILS = new Set([
  'test@test.com',
  'admin@admin.com',
  'fake@fake.com',
  'dummy@dummy.com',
  'asdf@asdf.com',
  'user@user.com',
  '123@123.com',
  'a@a.com',
  'sample@sample.com',
  'demo@demo.com',
]);

/**
 * Validates an email address thoroughly.
 * Returns isValid: false with a user-friendly error message if invalid.
 */
export function validateEmail(input: string | null | undefined): EmailValidationResult {
  if (!input || typeof input !== 'string') {
    return {
      isValid: false,
      error: 'Email address is required.',
      cleanEmail: '',
    };
  }

  const cleanEmail = input.trim().toLowerCase();

  // 1. Basic length check
  if (cleanEmail.length < 5 || cleanEmail.length > 254) {
    return {
      isValid: false,
      error: 'Email address must be between 5 and 254 characters.',
      cleanEmail,
    };
  }

  // 2. Must contain exactly one '@'
  const atParts = cleanEmail.split('@');
  if (atParts.length !== 2) {
    return {
      isValid: false,
      error: 'Email must contain exactly one "@" symbol.',
      cleanEmail,
    };
  }

  const [localPart, domainPart] = atParts;

  // 3. Validate local part (before @)
  if (!localPart || localPart.length === 0 || localPart.length > 64) {
    return {
      isValid: false,
      error: 'The username part of the email is invalid.',
      cleanEmail,
    };
  }

  if (localPart.startsWith('.') || localPart.endsWith('.')) {
    return {
      isValid: false,
      error: 'Email address cannot start or end with a dot (.)',
      cleanEmail,
    };
  }

  if (localPart.includes('..')) {
    return {
      isValid: false,
      error: 'Email address cannot contain consecutive dots (..)',
      cleanEmail,
    };
  }

  // Local part regex: allowed characters
  const localRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+$/;
  if (!localRegex.test(localPart)) {
    return {
      isValid: false,
      error: 'Email address contains invalid characters in username.',
      cleanEmail,
    };
  }

  // 4. Validate domain part (after @)
  if (!domainPart || domainPart.length === 0 || domainPart.length > 253) {
    return {
      isValid: false,
      error: 'The domain part of the email is invalid.',
      cleanEmail,
    };
  }

  if (!domainPart.includes('.')) {
    return {
      isValid: false,
      error: 'Email domain must include an extension (e.g. .com, .in, .org)',
      cleanEmail,
    };
  }

  if (domainPart.startsWith('.') || domainPart.endsWith('.') || domainPart.startsWith('-') || domainPart.endsWith('-')) {
    return {
      isValid: false,
      error: 'Email domain cannot start or end with a dot or hyphen.',
      cleanEmail,
    };
  }

  if (domainPart.includes('..')) {
    return {
      isValid: false,
      error: 'Email domain cannot contain consecutive dots (..)',
      cleanEmail,
    };
  }

  // Check domain structure: each label separated by dot
  const domainLabels = domainPart.split('.');
  const labelRegex = /^[a-zA-Z0-9-]+$/;
  for (const label of domainLabels) {
    if (!label || label.length > 63 || !labelRegex.test(label) || label.startsWith('-') || label.endsWith('-')) {
      return {
        isValid: false,
        error: `Invalid domain label "${label}" in email address.`,
        cleanEmail,
      };
    }
  }

  // 5. Check Top-Level Domain (TLD) - the part after the last dot
  const tld = domainLabels[domainLabels.length - 1].toLowerCase();

  // TLD must only contain letters and be between 2 and 24 characters
  if (!/^[a-z]{2,24}$/.test(tld)) {
    return {
      isValid: false,
      error: `Invalid domain extension ".${tld}". A valid domain extension (e.g. .com, .in, .org) is required.`,
      cleanEmail,
    };
  }

  // 6. Check for common typo TLDs (e.g., .con instead of .com)
  if (INVALID_TYPO_TLDS.has(tld)) {
    const correction = tld === 'con' || tld === 'cpm' || tld === 'ocm' || tld === 'comm' ? '.com' : tld === 'ogr' ? '.org' : '.com';
    return {
      isValid: false,
      error: `Invalid domain extension ".${tld}". Did you mean "${correction}"?`,
      suggestion: cleanEmail.replace(new RegExp(`\\.${tld}$`), correction),
      cleanEmail,
    };
  }

  // 7. Check for popular domain misspellings (e.g. @gamil.com, @hotmial.com)
  if (DOMAIN_TYPO_SUGGESTIONS[domainPart]) {
    const suggestedDomain = DOMAIN_TYPO_SUGGESTIONS[domainPart];
    const suggestedEmail = `${localPart}@${suggestedDomain}`;
    return {
      isValid: false,
      error: `Invalid email domain "${domainPart}". Did you mean "${suggestedEmail}"?`,
      suggestion: suggestedEmail,
      cleanEmail,
    };
  }

  // 8. Block disposable / fake burner email providers
  if (DISPOSABLE_EMAIL_DOMAINS.has(domainPart)) {
    return {
      isValid: false,
      error: 'Temporary or disposable email addresses are not accepted. Please use a permanent email address (e.g. Gmail, Outlook, Yahoo, or company email).',
      cleanEmail,
    };
  }

  // 9. Block dummy test placeholder emails
  if (DUMMY_EMAILS.has(cleanEmail)) {
    return {
      isValid: false,
      error: 'Please enter a real, valid email address to complete registration.',
      cleanEmail,
    };
  }

  return {
    isValid: true,
    cleanEmail,
  };
}
