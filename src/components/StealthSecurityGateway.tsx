import React, { useState, useEffect } from 'react';
import { ShieldAlert, ShieldCheck, Lock, KeyRound, AlertCircle, RefreshCw, X, Eye, EyeOff, Terminal, Key } from 'lucide-react';
import { AppUser, Language } from '../types';
import { signInWithSupabase, getSupabaseClient } from '../lib/supabase';
import {
  checkBruteForceLockout,
  recordFailedLoginAttempt,
  clearFailedLoginAttemptsOnSuccess,
  logSecurityEvent,
  verifyVaultMasterPin,
  hasVaultMasterPin,
  SecurityStatus
} from '../lib/stealthSecurity';

interface StealthSecurityGatewayProps {
  isOpen: boolean;
  language: Language;
  onClose: () => void;
  onAuthenticated: (user: AppUser) => void;
}

export const StealthSecurityGateway: React.FC<StealthSecurityGatewayProps> = ({
  isOpen,
  language,
  onClose,
  onAuthenticated
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [vaultPin, setVaultPin] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [honeypotValue, setHoneypotValue] = useState('');
  const [requiresMfa, setRequiresMfa] = useState(false);
  const [mfaFactorId, setMfaFactorId] = useState<string | null>(null);

  // Brute force lockout timer state
  const [securityStatus, setSecurityStatus] = useState<SecurityStatus>({
    isLocked: false,
    remainingSeconds: 0,
    attemptsCount: 0
  });

  // Check lockout on mount and when modal opens
  useEffect(() => {
    if (isOpen) {
      setSecurityStatus(checkBruteForceLockout());
      setRequiresMfa(false);
      setMfaFactorId(null);
      setMfaCode('');
      setVaultPin('');
    }
  }, [isOpen]);

  // Real-time countdown timer when locked out
  useEffect(() => {
    if (!securityStatus.isLocked || securityStatus.remainingSeconds <= 0) return;

    const timer = setInterval(() => {
      setSecurityStatus((prev) => {
        if (prev.remainingSeconds <= 1) {
          clearInterval(timer);
          return { isLocked: false, remainingSeconds: 0, attemptsCount: 0 };
        }
        return { ...prev, remainingSeconds: prev.remainingSeconds - 1 };
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [securityStatus.isLocked, securityStatus.remainingSeconds]);

  if (!isOpen) return null;

  const formatLockoutTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleMfaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mfaCode.trim() || !mfaFactorId) return;

    setLoading(true);
    setErrorMsg(null);

    const supabase = getSupabaseClient();
    if (!supabase) {
      setLoading(false);
      setErrorMsg('Authentication client unavailable.');
      return;
    }

    try {
      const { data: challengeData, error: challengeErr } = await supabase.auth.mfa.challenge({
        factorId: mfaFactorId
      });

      if (challengeErr || !challengeData) {
        throw new Error(challengeErr?.message || 'Failed to initiate MFA challenge.');
      }

      const { data: verifyData, error: verifyErr } = await supabase.auth.mfa.verify({
        factorId: mfaFactorId,
        challengeId: challengeData.id,
        code: mfaCode.trim()
      });

      setLoading(false);

      if (verifyErr || !verifyData) {
        throw new Error(verifyErr?.message || 'Invalid 6-digit MFA verification code.');
      }

      clearFailedLoginAttemptsOnSuccess();
      logSecurityEvent('successful_login', `User MFA verified successfully (aal2).`);

      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: nrUser } = await supabase
          .from('newsroom_users')
          .select('*')
          .eq('id', user.id)
          .maybeSingle();

        if (nrUser) {
          onAuthenticated({
            id: nrUser.id,
            email: nrUser.email,
            name: nrUser.name,
            role: nrUser.role,
            avatar: nrUser.avatar || '/logo.png',
            active: true,
            title: nrUser.title || 'Newsroom Administrator',
            createdAt: nrUser.created_at || new Date().toISOString(),
            lastLogin: new Date().toISOString()
          });
        }
      }
    } catch (err: any) {
      setLoading(false);
      setErrorMsg(err?.message || 'MFA verification failed.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // 1. Honeypot check: automated bots fill all inputs
    if (honeypotValue.trim().length > 0) {
      logSecurityEvent('honeypot_triggered', 'Automated bot trap triggered in security gateway.');
      setLoading(true);
      setTimeout(() => {
        setLoading(false);
        setErrorMsg('Access denied. Verification token invalid.');
      }, 1500);
      return;
    }

    // 2. Lockout check
    const currentLockout = checkBruteForceLockout();
    if (currentLockout.isLocked) {
      setSecurityStatus(currentLockout);
      setErrorMsg(
        language === 'bn'
          ? `অতিরিক্ত ভুল প্রচেষ্টার কারণে গেটওয়ে সাময়িকভাবে লক করা হয়েছে। অপেক্ষা করুন: ${formatLockoutTime(currentLockout.remainingSeconds)}`
          : `Brute force protection active. Please wait ${formatLockoutTime(currentLockout.remainingSeconds)} before retrying.`
      );
      return;
    }

    if (!email.trim() || !password) {
      setErrorMsg(language === 'bn' ? 'ইমেইল ও পাসওয়ার্ড প্রদান করুন।' : 'Please provide both email and password.');
      return;
    }

    // 3. Optional Vault Master PIN check
    if (hasVaultMasterPin()) {
      if (!vaultPin.trim()) {
        setErrorMsg(language === 'bn' ? 'মাস্টার ভল্ট পিন প্রদান করুন।' : 'Master Vault PIN required.');
        return;
      }
      const isPinValid = await verifyVaultMasterPin(vaultPin);
      if (!isPinValid) {
        const updatedStatus = recordFailedLoginAttempt();
        setSecurityStatus(updatedStatus);
        setErrorMsg(language === 'bn' ? 'ভুল মাস্টার ভল্ট পিন!' : 'Invalid Master Vault PIN.');
        return;
      }
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      const result = await signInWithSupabase(email.trim(), password);
      setLoading(false);

      if (result.success && result.user) {
        // Check if user has MFA factors enrolled
        const supabase = getSupabaseClient();
        if (supabase) {
          try {
            const { data: factorsData } = await supabase.auth.mfa.listFactors();
            const verifiedTotp = factorsData?.totp?.find((f) => f.status === 'verified');
            if (verifiedTotp) {
              setRequiresMfa(true);
              setMfaFactorId(verifiedTotp.id);
              return;
            }
          } catch {
            // Non-fatal if MFA check unsupported
          }
        }

        clearFailedLoginAttemptsOnSuccess();
        logSecurityEvent('successful_login', `User ${result.user.email} successfully authenticated (${result.user.role}).`);
        onAuthenticated(result.user);
      } else {
        const updatedStatus = recordFailedLoginAttempt();
        setSecurityStatus(updatedStatus);

        if (updatedStatus.isLocked) {
          setErrorMsg(
            language === 'bn'
              ? `ভুল প্রচেষ্টার সীমা অতিক্রম করেছে! গেটওয়ে ১৫ মিনিটের জন্য লক করা হয়েছে (${formatLockoutTime(updatedStatus.remainingSeconds)})।`
              : `Maximum attempt limit exceeded! Security lockout activated for 15 minutes.`
          );
        } else {
          setErrorMsg(
            result.error ||
            (language === 'bn'
              ? `লগইন ব্যর্থ হয়েছে। অবশিষ্ট প্রচেষ্টা: ${5 - updatedStatus.attemptsCount}/5`
              : `Authentication failed. Remaining attempts: ${5 - updatedStatus.attemptsCount}/5`)
          );
        }
      }
    } catch (err: any) {
      setLoading(false);
      setErrorMsg(err?.message || 'Gateway connection error.');
    }
  };

  return (
    <div
      id="stealth-security-gateway-modal"
      className="fixed inset-0 z-70 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fadeIn"
    >
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 sm:p-7 shadow-2xl text-slate-100 relative overflow-hidden">
        {/* Top security accent bar */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-red-600 via-amber-500 to-indigo-600" />

        {/* Header */}
        <div className="flex items-start justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-indigo-400 shadow-inner">
              <Lock className="w-5 h-5 text-indigo-400" />
            </div>
            <div>
              <h2 className="text-base font-black text-white tracking-wide flex items-center gap-1.5">
                <span>The GeoPacts</span>
                <span className="text-xs px-2 py-0.5 rounded bg-indigo-950/80 text-indigo-300 font-mono border border-indigo-800/60">
                  SECURE VAULT
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                {language === 'bn' ? 'সুরক্ষিত অ্যাডমিনিস্ট্রেশন গেটওয়ে' : 'Zero-Trust Administration Gateway'}
              </p>
            </div>
          </div>
          <button
            type="button"
            id="btn-close-stealth-gateway"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Lockout Warning Banner: Note that reset button has been REMOVED for security */}
        {securityStatus.isLocked ? (
          <div className="mb-5 p-4 bg-red-950/60 border border-red-800/80 rounded-xl text-xs space-y-2 text-red-200">
            <div className="flex items-center gap-2 font-bold text-red-400">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>{language === 'bn' ? 'অ্যান্টি-ব্রুটফোর্স লকআউট সক্রিয়' : 'Anti-Brute Force Lockout Active'}</span>
            </div>
            <p className="text-[11px] text-red-300">
              {language === 'bn'
                ? `নিরাপত্তার স্বার্থে অতিরিক্ত ভুল প্রচেষ্টার কারণে গেটওয়ে সাময়িকভাবে লক করা হয়েছে। অপেক্ষা করুন:`
                : `Gateway locked due to excessive failed attempts. Please wait for the lockout timer to expire:`}
            </p>
            <div className="pt-1 flex items-center justify-center">
              <div className="text-2xl font-mono font-black text-red-400 tracking-wider">
                {formatLockoutTime(securityStatus.remainingSeconds)}
              </div>
            </div>
          </div>
        ) : null}

        {/* Error Feedback */}
        {errorMsg && !securityStatus.isLocked && (
          <div className="mb-4 p-3 bg-red-950/50 border border-red-800/60 rounded-xl text-xs text-red-300 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-400 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Multi-Factor Authentication (MFA / TOTP) Step */}
        {requiresMfa ? (
          <form onSubmit={handleMfaSubmit} className="space-y-4">
            <div className="p-3 bg-indigo-950/40 border border-indigo-800/50 rounded-xl text-xs text-indigo-300 flex items-center gap-2">
              <Key className="w-4 h-4 shrink-0 text-indigo-400" />
              <span>
                {language === 'bn'
                  ? 'আপনার টু-ফ্যাক্টর অথেনটিকেশন অ্যাপ (Google Authenticator) থেকে ৬-সংখ্যার কোড লিখুন।'
                  : 'Enter the 6-digit code from your authenticator app (TOTP).'}
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                {language === 'bn' ? '৬-সংখ্যার ওটিপি কোড' : '6-Digit TOTP Code'}
              </label>
              <input
                type="text"
                maxLength={6}
                autoFocus
                placeholder="000000"
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, ''))}
                className="w-full text-center text-lg tracking-widest font-mono py-2.5 rounded-xl border border-slate-700 bg-slate-800/80 text-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 transition-all"
              />
            </div>

            <div className="pt-2 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setRequiresMfa(false)}
                className="px-4 py-2.5 text-xs font-semibold text-slate-400 hover:text-white rounded-xl transition-colors cursor-pointer"
              >
                {language === 'bn' ? 'ফিরে যান' : 'Back'}
              </button>
              <button
                type="submit"
                disabled={mfaCode.length !== 6 || loading}
                className="flex-1 flex items-center justify-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl shadow-lg transition-all cursor-pointer disabled:opacity-50"
              >
                {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                <span>{language === 'bn' ? 'কোড যাচাই করুন' : 'Verify MFA Code'}</span>
              </button>
            </div>
          </form>
        ) : (
          /* Primary Login Form */
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {/* Invisible Honeypot field */}
            <input
              type="text"
              name="sys_honeypot_gate"
              value={honeypotValue}
              onChange={(e) => setHoneypotValue(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
              className="absolute opacity-0 -z-50 pointer-events-none w-0 h-0 p-0 border-0 m-0"
              aria-hidden="true"
            />

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                {language === 'bn' ? 'সুপাবেস অ্যাডমিন ইমেইল' : 'Supabase Admin Email'}
              </label>
              <input
                type="email"
                id="stealth-admin-email"
                required
                disabled={securityStatus.isLocked || loading}
                placeholder="admin@thegeopacts.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-700 bg-slate-800/80 text-white placeholder-slate-500 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                {language === 'bn' ? 'পাসওয়ার্ড' : 'Password'}
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="stealth-admin-password"
                  required
                  disabled={securityStatus.isLocked || loading}
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-3.5 pr-10 py-2.5 text-xs rounded-xl border border-slate-700 bg-slate-800/80 text-white placeholder-slate-500 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-200 cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {hasVaultMasterPin() && (
              <div>
                <label className="block text-xs font-semibold text-amber-300 mb-1 flex items-center gap-1.5">
                  <KeyRound className="w-3 h-3 text-amber-400" />
                  <span>{language === 'bn' ? 'মাস্টার ভল্ট পিন (২এফএ)' : 'Master Vault PIN (2FA)'}</span>
                </label>
                <input
                  type="password"
                  id="stealth-vault-pin"
                  required
                  disabled={securityStatus.isLocked || loading}
                  placeholder="••••"
                  value={vaultPin}
                  onChange={(e) => setVaultPin(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-amber-800/60 bg-slate-800/80 text-amber-200 placeholder-slate-500 focus:outline-hidden focus:ring-2 focus:ring-amber-500 disabled:opacity-50 transition-all font-mono"
                />
              </div>
            )}

            <div className="pt-2 flex items-center justify-between gap-3">
              <button
                type="button"
                id="btn-cancel-gateway"
                onClick={onClose}
                className="px-4 py-2.5 text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
              >
                {language === 'bn' ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="submit"
                id="btn-submit-stealth-gateway"
                disabled={securityStatus.isLocked || loading}
                className="flex-1 flex items-center justify-center gap-2 px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white text-xs font-bold rounded-xl shadow-lg shadow-indigo-600/30 transition-all active:scale-98 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>{language === 'bn' ? 'যাচাই করা হচ্ছে...' : 'Verifying Credentials...'}</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>{language === 'bn' ? 'ভল্ট আনলক করুন' : 'Unlock Portal Vault'}</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* Security Disclaimers */}
        <div className="mt-5 pt-4 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-500 font-mono">
          <div className="flex items-center gap-1.5">
            <Terminal className="w-3 h-3 text-indigo-400" />
            <span>Anti-Brute Force • Honeypot Protected</span>
          </div>
          <span>v2.5 Hardened</span>
        </div>
      </div>
    </div>
  );
};
