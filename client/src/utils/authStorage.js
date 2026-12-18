const REMEMBER_ME_KEY = 'svx-remember-me';
const REMEMBERED_EMAIL_KEY = 'svx-remembered-email';
const VERIFIED_KEY_PREFIX = 'svx-email-2fa:';
const REMEMBERED_2FA_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function readStorage(storage, key) {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(storage, key, value) {
  try {
    storage.setItem(key, value);
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

function removeStorage(storage, key) {
  try {
    storage.removeItem(key);
  } catch {
    // Ignore storage restrictions
  }
}

function parseVerifiedMarker(raw) {
  if (!raw) return false;
  if (raw === '1') return true;
  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed?.expiresAt === 'number') {
      return parsed.expiresAt > Date.now();
    }
    return false;
  } catch {
    return false;
  }
}

/** Returns true unless the user explicitly opted out of Remember Me. */
export function getRememberMePreference() {
  return readStorage(localStorage, REMEMBER_ME_KEY) !== '0';
}

/** Returns the remembered login email when Remember Me is enabled. */
export function getRememberedEmail() {
  if (!getRememberMePreference()) return '';
  return readStorage(localStorage, REMEMBERED_EMAIL_KEY) || '';
}

/** Persists the user's Remember Me preference and optional email (never passwords). */
export function saveRememberMePreference(remember, email = '') {
  const shouldRemember = Boolean(remember);
  writeStorage(localStorage, REMEMBER_ME_KEY, shouldRemember ? '1' : '0');

  if (shouldRemember) {
    const trimmed = String(email || '').trim().toLowerCase();
    if (trimmed) {
      writeStorage(localStorage, REMEMBERED_EMAIL_KEY, trimmed);
    }
  } else {
    removeStorage(localStorage, REMEMBERED_EMAIL_KEY);
  }
}

/** Checks whether the user has a valid email verification marker for the active session. */
export function isEmailSessionVerified(userId) {
  if (!userId) return false;
  const key = `${VERIFIED_KEY_PREFIX}${userId}`;

  const sessionRaw = readStorage(sessionStorage, key);
  if (parseVerifiedMarker(sessionRaw)) return true;

  if (getRememberMePreference()) {
    const localRaw = readStorage(localStorage, key);
    if (parseVerifiedMarker(localRaw)) return true;
    if (localRaw) removeStorage(localStorage, key);
  }

  return false;
}

/** Marks the user's email OTP verification in localStorage (30d) or sessionStorage. */
export function markEmailSessionVerified(userId, remember = getRememberMePreference()) {
  if (!userId) return;
  const key = `${VERIFIED_KEY_PREFIX}${userId}`;

  if (remember) {
    removeStorage(sessionStorage, key);
    writeStorage(
      localStorage,
      key,
      JSON.stringify({
        verifiedAt: Date.now(),
        expiresAt: Date.now() + REMEMBERED_2FA_TTL_MS,
      })
    );
  } else {
    removeStorage(localStorage, key);
    writeStorage(sessionStorage, key, '1');
  }
}

/** Clears all email OTP verification markers from both local and session storage. */
export function clearAllEmailSessionVerified() {
  [sessionStorage, localStorage].forEach((storage) => {
    try {
      const keysToRemove = [];
      for (let i = 0; i < storage.length; i += 1) {
        const k = storage.key(i);
        if (k && k.startsWith(VERIFIED_KEY_PREFIX)) keysToRemove.push(k);
      }
      keysToRemove.forEach((k) => storage.removeItem(k));
    } catch {
      // Ignore storage errors
    }
  });
}

/** Supabase auth storage adapter that switches between localStorage and sessionStorage. */
export const supabaseAuthStorage = {
  getItem(key) {
    if (getRememberMePreference()) {
      return readStorage(localStorage, key) ?? readStorage(sessionStorage, key);
    }
    return readStorage(sessionStorage, key) ?? readStorage(localStorage, key);
  },
  setItem(key, value) {
    if (getRememberMePreference()) {
      writeStorage(localStorage, key, value);
      removeStorage(sessionStorage, key);
    } else {
      writeStorage(sessionStorage, key, value);
      removeStorage(localStorage, key);
    }
  },
  removeItem(key) {
    removeStorage(localStorage, key);
    removeStorage(sessionStorage, key);
  },
};
