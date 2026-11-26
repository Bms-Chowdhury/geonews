/**
 * The GeoPacts - Cloudflare Turnstile Verification Utility
 * 
 * Validates Turnstile challenge response tokens on edge endpoints
 * (e.g., login-guard, admin actions, content submission).
 * 
 * Flow:
 * 1. Checks if TURNSTILE_SECRET_KEY is configured in the environment.
 * 2. If not configured (e.g. dev/local preview), gracefully bypasses verification.
 * 3. If configured, dispatches server-to-server POST to:
 *    https://challenges.cloudflare.com/turnstile/v0/siteverify
 * 4. Enforces strict challenge validation.
 */

export interface TurnstileVerificationResult {
  success: boolean;
  error?: string;
  hostname?: string;
  challengeTs?: string;
  action?: string;
}

export async function verifyTurnstileToken(
  token: string | undefined | null,
  secretKey: string | undefined | null,
  clientIp?: string
): Promise<TurnstileVerificationResult> {
  // Graceful fallback for environments where Turnstile is not configured
  if (!secretKey || secretKey.trim() === '') {
    return { success: true };
  }

  // When secretKey is configured, the token is mandatory
  if (!token || typeof token !== 'string' || token.trim() === '') {
    return {
      success: false,
      error: 'Bot protection verification failed: Missing Turnstile response token.'
    };
  }

  try {
    const formData = new FormData();
    formData.append('secret', secretKey.trim());
    formData.append('response', token.trim());
    if (clientIp && clientIp !== '127.0.0.1') {
      formData.append('remoteip', clientIp);
    }

    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: formData
    });

    if (!response.ok) {
      return {
        success: false,
        error: `Turnstile challenge verification failed with status ${response.status}.`
      };
    }

    const data: any = await response.json();
    if (data && data.success === true) {
      return {
        success: true,
        hostname: data.hostname,
        challengeTs: data.challenge_ts,
        action: data.action
      };
    }

    const errorCodes = Array.isArray(data?.['error-codes'])
      ? data['error-codes'].join(', ')
      : 'Invalid or expired challenge response';

    return {
      success: false,
      error: `Turnstile challenge verification failed: ${errorCodes}`
    };
  } catch (err: any) {
    return {
      success: false,
      error: `Turnstile verification request failed: ${err?.message || 'Network failure'}`
    };
  }
}
