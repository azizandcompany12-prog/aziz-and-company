import React, { useState, useEffect } from 'react';
import {
  X,
  Heart,
  PackageCheck,
  MapPin,
  ShoppingBag,
  FileText,
  Trash2,
  Shield,
  LogOut,
  Mail,
  Lock,
  User as UserIcon,
  Eye,
  EyeOff,
  Check,
  Loader2,
  KeyRound,
  Pencil
} from 'lucide-react';
import type { User } from '@supabase/supabase-js';
import { CustomerProfile, Order, Product, WeddingQuoteRecord } from '../types';
import { isOwnerEmail, isSupabaseConfigured, saveAuthReturnPath, supabase } from '../lib/supabase';

interface AccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  location: string;
  onOpenLocation: () => void;
  orders: Order[];
  quotes: WeddingQuoteRecord[];
  wishlistProducts: Product[];
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product, quantity: number) => void;
  onOpenOrders: (tab: 'orders' | 'quotes') => void;
  onOpenOwner?: () => void;
  currentUser: User | null;
  authChecking?: boolean;
  customerProfile: CustomerProfile | null;
  accountSyncReady: boolean;
  passwordRecoveryMode: boolean;
  onPasswordRecoveryComplete: () => void;
  onSaveProfile: (patch: {
    fullName: string;
    phone: string;
    address: string;
  }) => Promise<{ ok: boolean; errorMessage?: string }>;
  onSignOut: () => Promise<void>;
}

type AuthTab = 'signin' | 'signup' | 'forgot';

function formatAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'Email or password is incorrect. Please try again.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Please open the confirmation link sent to your email before signing in.';
  }
  if (lower.includes('user already registered')) {
    return 'An account with this email already exists. Switch to Sign In.';
  }
  if (lower.includes('rate limit')) {
    return 'Too many attempts. Please wait a minute and try again.';
  }
  return message || 'Authentication failed. Please try again.';
}

export const AccountModal: React.FC<AccountModalProps> = ({
  isOpen,
  onClose,
  location,
  onOpenLocation,
  orders,
  quotes,
  wishlistProducts,
  onToggleWishlist,
  onAddToCart,
  onOpenOrders,
  onOpenOwner,
  currentUser,
  authChecking = false,
  customerProfile,
  accountSyncReady,
  passwordRecoveryMode,
  onPasswordRecoveryComplete,
  onSaveProfile,
  onSignOut
}) => {
  const [authTab, setAuthTab] = useState<AuthTab>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [signupName, setSignupName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');

  // Recovery state
  const [newPassword, setNewPassword] = useState('');
  const [newPasswordConfirm, setNewPasswordConfirm] = useState('');

  // Editable profile details when signed in
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileName, setProfileName] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [profileAddress, setProfileAddress] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const [profileError, setProfileError] = useState('');

  useEffect(() => {
    if (customerProfile) {
      setProfileName(customerProfile.fullName || '');
      setProfilePhone(customerProfile.phone || '');
      setProfileAddress(customerProfile.address || '');
    } else if (currentUser) {
      const metaName =
        typeof currentUser.user_metadata?.full_name === 'string'
          ? currentUser.user_metadata.full_name
          : typeof currentUser.user_metadata?.name === 'string'
          ? currentUser.user_metadata.name
          : '';
      setProfileName(metaName);
      setProfilePhone('');
      setProfileAddress('');
    }
  }, [customerProfile, currentUser]);

  useEffect(() => {
    if (!isOpen) {
      setAuthError('');
      setAuthSuccess('');
      setProfileMsg('');
      setProfileError('');
      setEditingProfile(false);
      setPassword('');
      setConfirmPassword('');
      setNewPassword('');
      setNewPasswordConfirm('');
      setGoogleLoading(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const isOwner = isOwnerEmail(currentUser?.email);
  const displayName =
    customerProfile?.fullName?.trim() ||
    (typeof currentUser?.user_metadata?.full_name === 'string'
      ? currentUser.user_metadata.full_name.trim()
      : '') ||
    (typeof currentUser?.user_metadata?.name === 'string'
      ? currentUser.user_metadata.name.trim()
      : '') ||
    currentUser?.email?.split('@')[0] ||
    'Customer';
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setAuthError('');
    setAuthSuccess('');
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      setAuthError('Enter your email address and password.');
      return;
    }
    setAuthLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (error) {
        setAuthError(formatAuthError(error.message));
      } else {
        setPassword('');
        setAuthSuccess('Signed in successfully.');
      }
    } catch {
      setAuthError('Could not connect right now. Please check your internet and retry.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (!supabase) return;
    setAuthError('');
    setAuthSuccess('');
    setGoogleLoading(true);
    saveAuthReturnPath();
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin,
          queryParams: {
            prompt: 'select_account',
          },
        },
      });
      if (error) {
        const lower = error.message.toLowerCase();
        if (lower.includes('provider is not enabled') || lower.includes('unsupported provider')) {
          setAuthError(
            'Google Sign-In is not turned on in Supabase yet. Use Email & Password for now, or enable Google under Supabase → Authentication → Providers.'
          );
        } else {
          setAuthError(formatAuthError(error.message));
        }
        setGoogleLoading(false);
      }
    } catch {
      setAuthError('Could not start Google Sign-In right now. Please try Email & Password.');
      setGoogleLoading(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setAuthError('');
    setAuthSuccess('');
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = signupName.trim();
    if (!cleanName) {
      setAuthError('Please enter your name.');
      return;
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setAuthError('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setAuthError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }
    setAuthLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          emailRedirectTo: window.location.origin,
          data: {
            full_name: cleanName,
          },
        },
      });
      if (error) {
        setAuthError(formatAuthError(error.message));
      } else if (data.session) {
        setPassword('');
        setConfirmPassword('');
        setAuthSuccess('Account created and signed in!');
      } else {
        setPassword('');
        setConfirmPassword('');
        setAuthTab('signin');
        setAuthSuccess(
          'Account created! Please check your email inbox and click the confirmation link to sign in.'
        );
      }
    } catch {
      setAuthError('Could not create your account right now. Please retry.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setAuthError('');
    setAuthSuccess('');
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setAuthError('Enter the email address for your account.');
      return;
    }
    setAuthLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: window.location.origin,
      });
      if (error) {
        setAuthError(formatAuthError(error.message));
      } else {
        setAuthSuccess('Password reset link sent! Check your email inbox.');
      }
    } catch {
      setAuthError('Could not send reset email right now. Please retry.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleUpdateRecoveredPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setAuthError('');
    setAuthSuccess('');
    if (newPassword.length < 8) {
      setAuthError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== newPasswordConfirm) {
      setAuthError('Passwords do not match.');
      return;
    }
    setAuthLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) {
        setAuthError(formatAuthError(error.message));
      } else {
        setNewPassword('');
        setNewPasswordConfirm('');
        setAuthSuccess('Your password has been updated.');
        onPasswordRecoveryComplete();
      }
    } catch {
      setAuthError('Could not update password. Please request a fresh reset link.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg('');
    setProfileError('');
    setProfileSaving(true);
    const res = await onSaveProfile({
      fullName: profileName,
      phone: profilePhone,
      address: profileAddress,
    });
    setProfileSaving(false);
    if (res.ok) {
      setProfileMsg('Saved to your account.');
      setEditingProfile(false);
    } else {
      setProfileError(res.errorMessage || 'Could not save details right now.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-stone-950/65 p-0 sm:p-4">
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl shadow-2xl border border-stone-200 overflow-hidden max-h-[90vh] flex flex-col">
        <div className="w-10 h-1 bg-stone-300 rounded-full mx-auto mt-3 sm:hidden" />

        <div className="px-5 py-4 bg-[#06281E] text-white flex items-center justify-between shrink-0">
          <div className="min-w-0">
            <h3 className="font-serif text-lg font-bold text-[#F5E1B5] truncate">
              {passwordRecoveryMode
                ? 'Set New Password'
                : currentUser
                ? 'My Account'
                : 'Sign In or Guest Account'}
            </h3>
            <p className="text-xs text-emerald-100/85 truncate">
              {passwordRecoveryMode
                ? 'Choose a new password for your Aziz&co. account'
                : currentUser
                ? accountSyncReady
                  ? 'Orders, quotes & saved items synced to your account'
                  : 'Signed in with your Aziz&co. account'
                : 'Sync orders & saved items across devices, or continue as guest'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-emerald-100 hover:text-white rounded-lg hover:bg-white/10 cursor-pointer shrink-0"
            aria-label="Close account panel"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {/* PASSWORD RECOVERY FLOW */}
          {passwordRecoveryMode && isSupabaseConfigured ? (
            <form onSubmit={handleUpdateRecoveredPassword} className="space-y-3.5">
              <div className="p-3 rounded-xl bg-[#EBF3EE] border border-emerald-900/15 text-xs text-[#06281E] flex items-center gap-2">
                <KeyRound className="w-4 h-4 shrink-0" />
                <span>Enter your new password below (minimum 8 characters).</span>
              </div>

              {authError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                  {authError}
                </div>
              )}

              <div className="space-y-2.5">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    New Password
                  </label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className="w-full px-3.5 py-3 rounded-xl border-2 border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#06281E]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    value={newPasswordConfirm}
                    onChange={(e) => setNewPasswordConfirm(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full px-3.5 py-3 rounded-xl border-2 border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#06281E]"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-2.5 rounded-xl bg-[#06281E] hover:bg-[#0b3e2f] disabled:opacity-60 text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                {authLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Update Password</span>
              </button>
            </form>
          ) : (
            <>
              {/* AUTH SECTION: SIGNED IN vs SIGNED OUT */}
              {isSupabaseConfigured && currentUser ? (
                <div className="space-y-3">
                  <div className="p-3.5 rounded-2xl bg-[#FAF9F5] border border-stone-200 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-[#06281E] text-[#EBC986] font-serif font-bold text-sm flex items-center justify-center shrink-0">
                        {initials || <UserIcon className="w-4 h-4" />}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-stone-900 truncate">
                          {displayName}
                        </div>
                        <div className="text-xs text-stone-500 truncate">
                          {currentUser.email}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onSignOut();
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 text-stone-700 text-xs font-semibold shrink-0 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>

                  {authSuccess && (
                    <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 shrink-0" />
                      <span>{authSuccess}</span>
                    </div>
                  )}

                  {/* Editable Contact Details */}
                  <div className="p-3.5 rounded-xl border border-stone-200 bg-white space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-stone-600">
                        Saved Contact Details
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProfile((prev) => !prev);
                          setProfileMsg('');
                          setProfileError('');
                        }}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#06281E] hover:underline cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>{editingProfile ? 'Cancel' : 'Edit'}</span>
                      </button>
                    </div>

                    {editingProfile ? (
                      <form onSubmit={handleProfileSave} className="space-y-2.5 pt-1">
                        <input
                          type="text"
                          value={profileName}
                          onChange={(e) => setProfileName(e.target.value)}
                          placeholder="Full name"
                          className="w-full px-3.5 py-2.5 rounded-xl border-2 border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#06281E]"
                        />
                        <input
                          type="tel"
                          value={profilePhone}
                          onChange={(e) => setProfilePhone(e.target.value)}
                          placeholder="Mobile number (10 digits)"
                          className="w-full px-3.5 py-2.5 rounded-xl border-2 border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#06281E]"
                        />
                        <textarea
                          value={profileAddress}
                          onChange={(e) => setProfileAddress(e.target.value)}
                          placeholder="Default delivery address / landmark"
                          rows={2}
                          className="w-full px-3.5 py-2.5 rounded-xl border-2 border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#06281E] resize-none"
                        />
                        {profileError && (
                          <p className="text-xs text-red-600 font-semibold">{profileError}</p>
                        )}
                        <button
                          type="submit"
                          disabled={profileSaving}
                          className="w-full py-2.5 rounded-xl bg-[#06281E] hover:bg-[#0b3e2f] disabled:opacity-60 text-white text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          {profileSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                          <span>Save Details</span>
                        </button>
                      </form>
                    ) : (
                      <div className="text-sm text-stone-600 space-y-1.5">
                        <div>
                          <span className="text-stone-400">Name:</span>{' '}
                          <span className="font-semibold text-stone-800">
                            {profileName || 'Not added yet'}
                          </span>
                        </div>
                        <div>
                          <span className="text-stone-400">Phone:</span>{' '}
                          <span className="font-mono text-stone-800">
                            {profilePhone || 'Not added yet'}
                          </span>
                        </div>
                        <div>
                          <span className="text-stone-400">Address:</span>{' '}
                          <span className="text-stone-800">
                            {profileAddress || 'Not added yet'}
                          </span>
                        </div>
                        {profileMsg && (
                          <p className="text-xs text-emerald-700 font-semibold pt-1">
                            {profileMsg}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ) : isSupabaseConfigured && authChecking ? (
                <div className="p-6 rounded-2xl border border-stone-200 bg-[#FAF9F5] text-center space-y-2">
                  <Loader2 className="w-6 h-6 animate-spin text-[#06281E] mx-auto" />
                  <p className="text-sm font-bold text-stone-900">Restoring your login…</p>
                  <p className="text-xs text-stone-500">Checking your saved account session on this device.</p>
                </div>
              ) : isSupabaseConfigured ? (
                <div className="p-4 rounded-2xl border border-stone-200 bg-[#FAF9F5] space-y-3.5">
                  {typeof navigator !== 'undefined' &&
                    /WhatsApp|Instagram|FBAN|FBAV|FB_IAB|Line\/|Twitter|Snapchat/i.test(navigator.userAgent || '') && (
                      <p className="text-[11px] leading-snug text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 font-medium">
                        You are inside an app browser (WhatsApp / Instagram), which clears logins when closed. Tap <strong>⋮ → Open in Chrome / Safari</strong> to stay signed in.
                      </p>
                    )}
                  <div className="flex p-1 rounded-xl bg-stone-200/70">
                    <button
                      type="button"
                      onClick={() => {
                        setAuthTab('signin');
                        setAuthError('');
                        setAuthSuccess('');
                      }}
                      className={`flex-1 py-2.5 rounded-lg text-sm font-bold transition-colors cursor-pointer ${
                        authTab === 'signin'
                          ? 'bg-[#06281E] text-[#F5E1B5] shadow-2xs'
                          : 'text-stone-700 hover:text-stone-900'
                      }`}
                    >
                      Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthTab('signup');
                        setAuthError('');
                        setAuthSuccess('');
                      }}
                      className={`flex-1 py-2.5 rounded-lg text-sm font-bold transition-colors cursor-pointer ${
                        authTab === 'signup'
                          ? 'bg-[#06281E] text-[#F5E1B5] shadow-2xs'
                          : 'text-stone-700 hover:text-stone-900'
                      }`}
                    >
                      Create Account
                    </button>
                  </div>

                  {authError && (
                    <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                      {authError}
                    </div>
                  )}

                  {authSuccess && (
                    <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
                      {authSuccess}
                    </div>
                  )}

                  {(authTab === 'signin' || authTab === 'signup') && (
                    <>
                      <button
                        type="button"
                        onClick={handleGoogleSignIn}
                        disabled={googleLoading || authLoading}
                        className="w-full py-2.5 px-3 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 disabled:opacity-60 text-stone-800 text-xs sm:text-sm font-semibold flex items-center justify-center gap-2.5 shadow-2xs transition-colors cursor-pointer"
                      >
                        {googleLoading ? (
                          <Loader2 className="w-4 h-4 animate-spin text-stone-500" />
                        ) : (
                          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                            <path
                              fill="#4285F4"
                              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                            />
                            <path
                              fill="#34A853"
                              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                            />
                            <path
                              fill="#FBBC05"
                              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                            />
                            <path
                              fill="#EA4335"
                              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                            />
                          </svg>
                        )}
                        <span>{googleLoading ? 'Connecting to Google...' : 'Continue with Google'}</span>
                      </button>

                      <div className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-wider text-stone-500">
                        <span className="flex-1 h-px bg-stone-200" />
                        <span>or with email</span>
                        <span className="flex-1 h-px bg-stone-200" />
                      </div>
                    </>
                  )}

                  {authTab === 'signin' && (
                    <form onSubmit={handleSignIn} className="space-y-2.5">
                      <div className="relative">
                        <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="email"
                          autoComplete="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="Email address"
                          className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-stone-300 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#06281E]"
                          required
                        />
                      </div>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="current-password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Password"
                          className="w-full pl-9 pr-9 py-2.5 rounded-xl border border-stone-300 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#06281E]"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="p-1 text-stone-400 hover:text-stone-700 absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            setAuthTab('forgot');
                            setAuthError('');
                            setAuthSuccess('');
                          }}
                          className="text-xs font-bold text-[#06281E] hover:underline cursor-pointer"
                        >
                          Forgot password?
                        </button>
                      </div>

                      <button
                        type="submit"
                        disabled={authLoading}
                        className="w-full py-3 rounded-xl bg-[#06281E] hover:bg-[#0b3e2f] disabled:opacity-60 text-[#F5E1B5] text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
                      >
                        {authLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                        <span>Sign In</span>
                      </button>
                    </form>
                  )}

                  {authTab === 'signup' && (
                    <form onSubmit={handleSignUp} className="space-y-2.5">
                      <div className="relative">
                        <UserIcon className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          autoComplete="name"
                          value={signupName}
                          onChange={(e) => setSignupName(e.target.value)}
                          placeholder="Full name"
                          className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-stone-300 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#06281E]"
                          required
                        />
                      </div>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="email"
                          autoComplete="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="Email address"
                          className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-stone-300 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#06281E]"
                          required
                        />
                      </div>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Password (min 8 characters)"
                          className="w-full pl-9 pr-9 py-2.5 rounded-xl border border-stone-300 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#06281E]"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="p-1 text-stone-400 hover:text-stone-700 absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Confirm password"
                          className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-stone-300 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#06281E]"
                          required
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={authLoading}
                        className="w-full py-3 rounded-xl bg-[#06281E] hover:bg-[#0b3e2f] disabled:opacity-60 text-[#F5E1B5] text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
                      >
                        {authLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                        <span>Create Free Account</span>
                      </button>
                      <p className="text-xs text-center text-stone-600">
                        You can also continue ordering without an account.
                      </p>
                    </form>
                  )}

                  {authTab === 'forgot' && (
                    <form onSubmit={handleForgotPassword} className="space-y-2.5">
                      <p className="text-xs text-stone-600">
                        Enter your email and we will send a secure link to reset your password.
                      </p>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="email"
                          autoComplete="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="Email address"
                          className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-stone-300 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#06281E]"
                          required
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={authLoading}
                        className="w-full py-3 rounded-xl bg-[#06281E] hover:bg-[#0b3e2f] disabled:opacity-60 text-[#F5E1B5] text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
                      >
                        {authLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                        <span>Send Reset Link</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAuthTab('signin');
                          setAuthError('');
                          setAuthSuccess('');
                        }}
                        className="w-full text-center text-xs font-bold text-stone-700 hover:text-stone-900 cursor-pointer py-1"
                      >
                        ← Back to Sign In
                      </button>
                    </form>
                  )}
                </div>
              ) : null}

              {/* Quick Summary Cards */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenOrders('orders');
                  }}
                  className="p-4 rounded-2xl bg-stone-50 border-2 border-stone-200 hover:border-[#06281E] text-left transition-colors cursor-pointer"
                >
                  <PackageCheck className="w-5 h-5 text-[#06281E] mb-1.5" />
                  <div className="text-2xl font-bold font-mono text-stone-900 tabular-nums">
                    {orders.length}
                  </div>
                  <div className="text-xs font-semibold text-stone-600">Placed Orders</div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenOrders('quotes');
                  }}
                  className="p-4 rounded-2xl bg-stone-50 border-2 border-stone-200 hover:border-[#06281E] text-left transition-colors cursor-pointer"
                >
                  <FileText className="w-5 h-5 text-[#9E6B24] mb-1.5" />
                  <div className="text-2xl font-bold font-mono text-stone-900 tabular-nums">
                    {quotes.length}
                  </div>
                  <div className="text-xs font-semibold text-stone-600">Wedding Quotes</div>
                </button>
              </div>

              {/* Delivery Location */}
              <div className="p-4 rounded-2xl bg-[#EBF3EE] border border-emerald-900/15 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <MapPin className="w-5 h-5 text-[#06281E] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs text-stone-600">Delivery Location</div>
                    <div className="text-sm font-bold text-[#06281E] truncate">{location}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenLocation();
                  }}
                  className="text-xs font-bold text-[#06281E] underline shrink-0 cursor-pointer"
                >
                  Change
                </button>
              </div>

              {/* Wishlist Section */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-stone-700 flex items-center gap-1.5">
                    <Heart className="w-4 h-4 text-rose-600 fill-rose-600" />
                    <span>Saved Items ({wishlistProducts.length})</span>
                  </h4>
                </div>

                {wishlistProducts.length === 0 ? (
                  <p className="text-sm text-stone-600 bg-stone-50 border border-dashed border-stone-200 rounded-xl p-4 text-center">
                    Tap the heart icon on any product to save it here for quick reordering.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {wishlistProducts.map((item) => (
                      <div
                        key={item.id}
                        className="p-3 rounded-xl border border-stone-200 flex items-center gap-3 bg-white"
                      >
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-14 h-14 rounded-lg object-cover bg-stone-50 shrink-0"
                          referrerPolicy="no-referrer"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-bold text-stone-900 truncate">
                            {item.shortName || item.name}
                          </div>
                          <div className="text-xs text-stone-600">
                            {item.packageSize} ·{' '}
                            <span className="font-mono font-bold text-rose-700">
                              ₹{item.price.toLocaleString('en-IN')}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onAddToCart(item, 1)}
                            className="px-3 py-2 rounded-xl bg-[#06281E] text-[#F5E1B5] text-xs font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <ShoppingBag className="w-3.5 h-3.5" />
                            <span>Add</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleWishlist(item.id)}
                            className="p-1.5 text-stone-400 hover:text-rose-600 cursor-pointer"
                            aria-label="Remove from saved"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {onOpenOwner && (!currentUser || isOwner) && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenOwner();
                  }}
                  className="w-full p-3.5 rounded-xl border border-stone-200 bg-stone-50 hover:bg-[#EBF3EE] hover:border-[#06281E]/30 flex items-center justify-between text-sm font-bold text-stone-800 transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-[#06281E]" />
                    <span>Store Owner Dashboard</span>
                  </span>
                  <span className="text-xs font-bold text-[#06281E]">
                    {isOwner ? 'Open Dashboard →' : 'Owner Login →'}
                  </span>
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
