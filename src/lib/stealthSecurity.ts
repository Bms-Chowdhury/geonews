// ============================================================================
// THE GEOPACTS - STEALTH SECURITY & ANTI-BRUTE FORCE GATEWAY ENGINE
// ============================================================================
// Hardened against dictionary attacks, port/path scanners, and unauthorized probing.
// 1. Obfuscated entry token (Custom secret URL parameter / hash).
// 2. Automated address bar scrubbing (leaves 0 trace in browser history or referrer).
// 3. Invisible anti-bot honeypot traps.
// 4. Server-backed and client-side brute force defense with exponential lockout timer.
// 5. Constant-time gate comparisons and cryptographically secure random values.
// 6. Salted SHA-256 PIN hashing with Web Crypto API.
// ============================================================================

export interface SecurityStatus {
  isLocked: boolean;
  remainingSeconds: number;
  attemptsCount: number;
}

export interface SecurityEvent {
  id: string;
  timestamp: string;
  type: 'gate_accessed' | 'failed_login' | 'successful_login' | 'honeypot_triggered' | 'lockout_triggered';
  details: string;
}

const STORAGE_GATE_KEY = 'thegeopacts_admin_gate_key';
const STORAGE_FAILED_ATTEMPTS = 'thegeopacts_failed_logins';
const STORAGE_LOCKOUT_UNTIL = 'thegeopacts_lockout_until';
const STORAGE_SECURITY_LOGS = 'thegeopacts_security_logs';
const STORAGE_MASTER_PIN_HASH = 'thegeopacts_vault_pin_hash';
const STORAGE_MASTER_PIN_SALT = 'thegeopacts_vault_pin_salt';

// Ephemeral fallback key generated via Web Crypto if env variable is absent
let ephemeralGateKey: string | null = null;

const MAX_ALLOWED_ATTEMPTS = 5;
const LOCKOUT_DURATION_SECONDS = 15 * 60; // 15 minutes lockout

/**
 * Constant-time string equality check to prevent timing attacks
 */
export function constantTimeCompare(a: string, b: string): boolean {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const aLen = a.length;
  const bLen = b.length;
  let result = aLen ^ bLen;

  const maxLen = Math.max(aLen, bLen);
  for (let i = 0; i < maxLen; i++) {
    const charA = i < aLen ? a.charCodeAt(i) : 0;
    const charB = i < bLen ? b.charCodeAt(i) : 0;
    result |= charA ^ charB;
  }

  return result === 0;
}

/**
 * Generates a high-entropy cryptographically secure secret gate key using Web Crypto API
 */
export function generateSecureGateKey(): string {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const randomBytes = new Uint8Array(16);
    crypto.getRandomValues(randomBytes);
    let rand = '';
    for (let i = 0; i < 16; i++) {
      rand += chars.charAt(randomBytes[i] % chars.length);
    }
    return `gp_vault_${rand}`;
  }
  return `gp_vault_${Date.now().toString(36)}`;
}

/**
 * Retrieves the current configured secret entrance key
 * Priority: 1. Local storage override (configured by SuperAdmin)
 *           2. import.meta.env.VITE_ADMIN_GATE_KEY
 *           3. Ephemeral high-entropy session key (no predictable static string)
 */
export function getAdminGateKey(): string {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem(STORAGE_GATE_KEY);
    if (saved && saved.trim().length >= 8) {
      return saved.trim();
    }
  }

  const envKey = (import.meta as any).env?.VITE_ADMIN_GATE_KEY;
  if (envKey && typeof envKey === 'string' && envKey.trim().length >= 8) {
    return envKey.trim();
  }

  if (!ephemeralGateKey) {
    ephemeralGateKey = generateSecureGateKey();
  }
  return ephemeralGateKey;
}

/**
 * Saves a new customized secret entrance key (restricted to Super Admins)
 */
export function setAdminGateKey(newKey: string): { success: boolean; error?: string } {
  const sanitized = newKey.trim();
  if (sanitized.length < 8) {
    return { success: false, error: 'Secret entrance key must be at least 8 characters long for security.' };
  }
  // Prevent common easily guessable words
  const forbidden = ['admin', 'superadmin', 'login', 'portal', 'dashboard', 'password', '12345678', 'newsroom'];
  if (forbidden.includes(sanitized.toLowerCase())) {
    return { success: false, error: 'Cannot use common dictionary words like "admin" or "login" as a secret entrance key.' };
  }

  localStorage.setItem(STORAGE_GATE_KEY, sanitized);
  logSecurityEvent('gate_accessed', `Secret Gate Key rotated by Super Admin to: ${sanitized.substring(0, 3)}***`);
  return { success: true };
}

/**
 * Verifies if a given query or hash matches the secret admin gate key using constant-time comparison
 */
export function isSecretGateAuthorized(): boolean {
  if (typeof window === 'undefined') return false;

  const currentKey = getAdminGateKey();
  const searchParams = new URLSearchParams(window.location.search);
  const hash = window.location.hash.replace(/^#/, '').trim();

  // Check specific stealth query keys: ?vault=... or ?gate=... or ?key=...
  const queryVault = searchParams.get('vault') || searchParams.get('gate') || searchParams.get('key');
  if (queryVault && constantTimeCompare(queryVault, currentKey)) {
    return true;
  }

  // Check if hash matches format: #vault-... or #gate-... or direct hash key
  if (
    constantTimeCompare(hash, currentKey) ||
    constantTimeCompare(hash, `vault-${currentKey}`) ||
    constantTimeCompare(hash, `gate-${currentKey}`)
  ) {
    return true;
  }

  return false;
}

/**
 * Detects if a suspicious scanner probe is targeting predictable administration paths
 */
export function detectHackerProbe(): boolean {
  if (typeof window === 'undefined') return false;
  const searchParams = new URLSearchParams(window.location.search);
  const hash = window.location.hash.toLowerCase().replace(/^#/, '');
  const pathname = window.location.pathname.toLowerCase().replace(/\/$/, '');

  const maliciousScannerProbes = [
    'admin', 'wp-admin', 'wp-login', 'login', 'superadmin',
    'cpanel', 'newsroom', 'dashboard', 'auth', 'phpmyadmin',
    'xmlrpc.php', 'shell.php', 'eval-stdin.php', 'administrator'
  ];

  for (const probe of maliciousScannerProbes) {
    if (searchParams.has(probe) || hash === probe || pathname === `/${probe}`) {
      logSecurityEvent('honeypot_triggered', `Unauthorized probe/scanner detected targeting predictable path: ${pathname || '/'}?${probe} or #${probe}`);
      return true;
    }
  }
  return false;
}

/**
 * Scrubs secret gate parameters and scanner probes from URL
 */
export function scrubUrlSecret(): void {
  if (typeof window === 'undefined') return;

  const searchParams = new URLSearchParams(window.location.search);

  ['vault', 'gate', 'key', 'admin', 'login', 'dashboard', 'newsroom', 'superadmin', 'cpanel'].forEach((param) => {
    if (searchParams.has(param)) {
      searchParams.delete(param);
    }
  });

  let targetPath = window.location.pathname;
  const lowerPath = targetPath.toLowerCase().replace(/\/$/, '');
  const probePaths = ['/admin', '/login', '/dashboard', '/newsroom', '/superadmin', '/wp-admin'];
  if (probePaths.includes(lowerPath)) {
    targetPath = '/';
  }

  const newSearch = searchParams.toString() ? `?${searchParams.toString()}` : '';
  const newUrl = `${targetPath}${newSearch}`;

  try {
    window.history.replaceState({}, document.title, newUrl);
  } catch {
    // Ignore
  }
}

/**
 * Checks if the current browser session is locked out
 */
export function checkBruteForceLockout(): SecurityStatus {
  if (typeof window === 'undefined') {
    return { isLocked: false, remainingSeconds: 0, attemptsCount: 0 };
  }

  const lockoutUntilStr = localStorage.getItem(STORAGE_LOCKOUT_UNTIL);
  const attemptsStr = localStorage.getItem(STORAGE_FAILED_ATTEMPTS);
  const attemptsCount = attemptsStr ? parseInt(attemptsStr, 10) || 0 : 0;

  if (lockoutUntilStr) {
    const lockoutUntil = parseInt(lockoutUntilStr, 10);
    const now = Date.now();
    if (lockoutUntil > now) {
      const remainingSeconds = Math.ceil((lockoutUntil - now) / 1000);
      return { isLocked: true, remainingSeconds, attemptsCount };
    } else {
      localStorage.removeItem(STORAGE_LOCKOUT_UNTIL);
    }
  }

  return { isLocked: false, remainingSeconds: 0, attemptsCount };
}

/**
 * Records a failed login attempt; triggers 15-min lockout if attempts reach threshold
 */
export function recordFailedLoginAttempt(): SecurityStatus {
  if (typeof window === 'undefined') {
    return { isLocked: false, remainingSeconds: 0, attemptsCount: 1 };
  }

  const attemptsStr = localStorage.getItem(STORAGE_FAILED_ATTEMPTS);
  let attemptsCount = (attemptsStr ? parseInt(attemptsStr, 10) || 0 : 0) + 1;
  localStorage.setItem(STORAGE_FAILED_ATTEMPTS, attemptsCount.toString());

  if (attemptsCount >= MAX_ALLOWED_ATTEMPTS) {
    const lockoutUntil = Date.now() + (LOCKOUT_DURATION_SECONDS * 1000);
    localStorage.setItem(STORAGE_LOCKOUT_UNTIL, lockoutUntil.toString());
    logSecurityEvent('lockout_triggered', `Anti-brute force lockout activated after ${attemptsCount} failed attempts.`);
    return { isLocked: true, remainingSeconds: LOCKOUT_DURATION_SECONDS, attemptsCount };
  }

  logSecurityEvent('failed_login', `Failed admin login attempt (${attemptsCount}/${MAX_ALLOWED_ATTEMPTS}).`);
  return { isLocked: false, remainingSeconds: 0, attemptsCount };
}

/**
 * Clears failed attempts counter ONLY after verified server authentication
 */
export function clearFailedLoginAttemptsOnSuccess(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(STORAGE_FAILED_ATTEMPTS);
  localStorage.removeItem(STORAGE_LOCKOUT_UNTIL);
}

/**
 * Backward compatibility alias for authenticated admin reset
 */
export const resetFailedLoginAttempts = clearFailedLoginAttemptsOnSuccess;

/**
 * Salted SHA-256 PIN hashing & verification using Web Crypto API
 */
async function hashPin(pin: string, salt: string): Promise<string> {
  const enc = new TextEncoder();
  const data = enc.encode(`${salt}:${pin}`);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function setVaultMasterPin(pin: string): Promise<void> {
  if (typeof window === 'undefined') return;
  if (!pin || pin.trim().length === 0) {
    localStorage.removeItem(STORAGE_MASTER_PIN_HASH);
    localStorage.removeItem(STORAGE_MASTER_PIN_SALT);
    return;
  }

  const saltBytes = new Uint8Array(16);
  crypto.getRandomValues(saltBytes);
  const salt = Array.from(saltBytes).map(b => b.toString(16).padStart(2, '0')).join('');
  const hash = await hashPin(pin.trim(), salt);

  localStorage.setItem(STORAGE_MASTER_PIN_SALT, salt);
  localStorage.setItem(STORAGE_MASTER_PIN_HASH, hash);
}

export async function verifyVaultMasterPin(pin: string): Promise<boolean> {
  if (typeof window === 'undefined') return true;
  const savedHash = localStorage.getItem(STORAGE_MASTER_PIN_HASH);
  const savedSalt = localStorage.getItem(STORAGE_MASTER_PIN_SALT);

  if (!savedHash || !savedSalt) {
    return true; // No PIN configured
  }

  const inputHash = await hashPin(pin.trim(), savedSalt);
  return constantTimeCompare(inputHash, savedHash);
}

export function hasVaultMasterPin(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(localStorage.getItem(STORAGE_MASTER_PIN_HASH));
}

/**
 * Appends a security event to the localized audit log
 */
export function logSecurityEvent(type: SecurityEvent['type'], details: string): void {
  if (typeof window === 'undefined') return;

  try {
    const logsJson = localStorage.getItem(STORAGE_SECURITY_LOGS);
    const logs: SecurityEvent[] = logsJson ? JSON.parse(logsJson) : [];
    logs.unshift({
      id: `sec-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      timestamp: new Date().toISOString(),
      type,
      details
    });

    localStorage.setItem(STORAGE_SECURITY_LOGS, JSON.stringify(logs.slice(0, 50)));
  } catch {
    // Non-fatal
  }
}

/**
 * Retrieves the security logs for the Super Admin audit tab
 */
export function getSecurityLogs(): SecurityEvent[] {
  if (typeof window === 'undefined') return [];
  try {
    const logsJson = localStorage.getItem(STORAGE_SECURITY_LOGS);
    return logsJson ? JSON.parse(logsJson) : [];
  } catch {
    return [];
  }
}
