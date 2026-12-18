/**
 * Email normalization and strict format validation helpers.
 */

const EMAIL_LOCAL_RE = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+$/;
const EMAIL_DOMAIN_LABEL_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?$/;
const EMAIL_TLD_RE = /^[a-zA-Z]{2,24}$/;

export function normalizeEmail(value) {
  return String(value || '').trim().toLowerCase();
}

export function validateEmail(value) {
  const email = normalizeEmail(value);

  if (!email) {
    return { valid: false, email, error: 'Email address is required.' };
  }

  if (email.length > 254 || /\s/.test(email)) {
    return {
      valid: false,
      email,
      error: 'Email cannot contain spaces and must be under 254 characters.',
    };
  }

  const parts = email.split('@');
  if (parts.length !== 2) {
    return {
      valid: false,
      email,
      error: 'Enter a valid email format with "@" (e.g., name@university.edu).',
    };
  }

  const [local, domain] = parts;

  if (
    !local ||
    local.length > 64 ||
    local.startsWith('.') ||
    local.endsWith('.') ||
    local.includes('..') ||
    !EMAIL_LOCAL_RE.test(local)
  ) {
    return {
      valid: false,
      email,
      error: 'Check the username before "@" — avoid spaces or consecutive dots.',
    };
  }

  const labels = domain.split('.');
  if (labels.length < 2 || labels.some((label) => !EMAIL_DOMAIN_LABEL_RE.test(label))) {
    return {
      valid: false,
      email,
      error: 'Enter a valid email domain (e.g., name@university.edu).',
    };
  }

  const tld = labels[labels.length - 1];
  if (!EMAIL_TLD_RE.test(tld)) {
    return {
      valid: false,
      email,
      error: 'Email domain must end with a valid extension (e.g., .edu, .com).',
    };
  }

  return { valid: true, email, error: '' };
}
