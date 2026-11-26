import React, { useState } from 'react';
import { RotateCcw, Power, Lock, Eye, EyeOff, Loader2, AlertTriangle, ShieldAlert } from 'lucide-react';
import { useAdminData } from '../../context/AdminDataContext';

export const SystemControlStrip: React.FC = () => {
  const { 
    isSystemShutdown, 
    isResettingLeaderboard, 
    resetAllLeaderboardXp, 
    verifySystemSecurityKey, 
    setSystemShutdown,
    requestSystemShutdown,
    notifySuccess,
    notifyError
  } = useAdminData();

  // Dialog States
  const [showResetConfirmDialog, setShowResetConfirmDialog] = useState(false);
  const [showShutdownConfirmDialog, setShowShutdownConfirmDialog] = useState(false);
  const [showSecurityKeyDialog, setShowSecurityKeyDialog] = useState(false);

  // Security Key & Request States
  const [pendingTargetState, setPendingTargetState] = useState<boolean>(false);
  const [isRequestingShutdown, setIsRequestingShutdown] = useState(false);
  const [securityKeyInput, setSecurityKeyInput] = useState('');
  const [keyVisible, setKeyVisible] = useState(false);
  const [isVerifyingKey, setIsVerifyingKey] = useState(false);
  const [keyError, setKeyError] = useState<string | null>(null);

  // Handle Leaderboard Reset
  const handleConfirmResetLeaderboard = async () => {
    setShowResetConfirmDialog(false);
    try {
      const success = await resetAllLeaderboardXp();
      if (success) {
        notifySuccess('All student leaderboard XP has been reset to 0 in Firestore & RTDB.', 'Leaderboard Reset');
      } else {
        notifyError('Failed to reset leaderboard XP. Please try again.');
      }
    } catch (e: any) {
      notifyError(e?.message || 'Error occurred during leaderboard reset.');
    }
  };

  // Handle System Shutdown Toggle Click
  const handleToggleClick = () => {
    const nextState = !isSystemShutdown;
    setPendingTargetState(nextState);
    setShowShutdownConfirmDialog(true);
  };

  // Handle Shutdown / Request Action
  const handleConfirmShutdownPrompt = async () => {
    if (pendingTargetState) {
      // Admin requests shutdown -> sends request to backend -> owner approval email
      setIsRequestingShutdown(true);
      try {
        const res = await requestSystemShutdown('Requested via Web Admin Panel System Control Strip');
        setShowShutdownConfirmDialog(false);
        if (res.success) {
          notifySuccess(
            'Shutdown request submitted successfully! An approval email has been sent to the application owner (ullassuvarna67@gmail.com). Portals remain active until approved.',
            'Owner Approval Pending'
          );
        } else {
          notifyError(res.message);
        }
      } catch (err: any) {
        notifyError(err?.message || 'Failed to submit shutdown request.');
      } finally {
        setIsRequestingShutdown(false);
      }
    } else {
      // Turning OFF / Restoring -> Proceed to security key verification
      setShowShutdownConfirmDialog(false);
      setSecurityKeyInput('');
      setKeyError(null);
      setKeyVisible(false);
      setShowSecurityKeyDialog(true);
    }
  };

  // Handle Security Key Submission
  const handleVerifyAndApplyShutdown = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const candidate = securityKeyInput.trim();
    if (!candidate) {
      setKeyError('Please enter the security key.');
      return;
    }
    if (isVerifyingKey) return;

    setIsVerifyingKey(true);
    setKeyError(null);

    try {
      const matched = await verifySystemSecurityKey(candidate);
      if (matched) {
        setShowSecurityKeyDialog(false);
        setSecurityKeyInput('');
        setKeyError(null);
        await setSystemShutdown(pendingTargetState);
        if (pendingTargetState) {
          notifySuccess('System shutdown activated. Student & Mentor portals are now offline.', 'System Shutdown');
        } else {
          notifySuccess('System restored online. Student & Mentor portals are now active.', 'System Restored');
        }
      } else {
        setKeyError('Incorrect security key. Access denied.');
        notifyError('Incorrect security key. Access denied.');
      }
    } catch (err: any) {
      setKeyError(err?.message || 'Error verifying security key.');
    } finally {
      setIsVerifyingKey(false);
    }
  };

  return (
    <>
      <div 
        className={`w-full transition-colors border-y ${
          isSystemShutdown 
            ? 'bg-[#450A0A] border-red-500/70 text-red-100' 
            : 'bg-[#1E1B4B] border-indigo-700/60 text-indigo-100'
        } px-4 py-2 shadow-sm`}
      >
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* Left: Reset Leaderboard Button */}
          <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-start">
            <button
              onClick={() => setShowResetConfirmDialog(true)}
              disabled={isResettingLeaderboard}
              data-testid="admin_reset_leaderboard_button"
              className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-bold shadow transition-all active:scale-95 disabled:opacity-60 cursor-pointer"
            >
              <RotateCcw className={`w-4 h-4 ${isResettingLeaderboard ? 'animate-spin' : ''}`} />
              <span>{isResettingLeaderboard ? 'Resetting XP...' : 'Reset Leaderboard'}</span>
            </button>

            {isSystemShutdown && (
              <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-950/80 border border-red-500/40 text-[11px] font-bold text-red-300">
                <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
                <span>Portals Offline (Maintenance)</span>
              </span>
            )}
          </div>

          {/* Right: System Shutdown Toggle */}
          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
            <div className="text-right">
              <div 
                className={`text-xs font-extrabold ${
                  isSystemShutdown ? 'text-[#FCA5A5]' : 'text-[#6EE7B7]'
                }`}
              >
                {isSystemShutdown ? 'Shutdown ON' : 'System Online'}
              </div>
              <div className="text-[10px] text-slate-300">
                {isSystemShutdown ? 'Portals Locked' : 'Request Shutdown'}
              </div>
            </div>

            {/* Custom Toggle Switch */}
            <button
              type="button"
              role="switch"
              aria-checked={isSystemShutdown}
              onClick={handleToggleClick}
              data-testid="admin_system_shutdown_toggle"
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:ring-offset-2 ${
                isSystemShutdown ? 'bg-[#EF4444]' : 'bg-[#10B981]'
              }`}
            >
              <span className="sr-only">Toggle System Shutdown</span>
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                  isSystemShutdown ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Warning Banner when Shutdown is Active */}
        {isSystemShutdown && (
          <div className="max-w-7xl mx-auto pt-1.5 pb-0.5 text-[11px] font-semibold text-red-200 flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 text-red-400 shrink-0" />
            <span>⚠️ Student &amp; Mentor portals are showing Not Available. Admin Portal remains active.</span>
          </div>
        )}
      </div>

      {/* 1. Reset Leaderboard Confirmation Dialog */}
      {showResetConfirmDialog && (
        <div 
          data-testid="admin_reset_leaderboard_confirm_dialog"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn"
        >
          <div className="w-full max-w-sm bg-slate-900 border border-slate-700 rounded-2xl p-6 shadow-2xl text-left space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
                <RotateCcw className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Reset Leaderboard</h3>
                <p className="text-xs text-slate-400">Confirmation Required</p>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Are you sure to reset the leaderboard?
            </p>
            <p className="text-[11px] text-amber-300/90 bg-amber-950/40 border border-amber-800/40 rounded-lg p-2.5">
              ⚠️ This will reset all student leaderboard XP and points to 0 across Firebase Firestore &amp; Realtime Database.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowResetConfirmDialog(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmResetLeaderboard}
                className="px-4 py-2 rounded-xl text-xs font-extrabold bg-amber-600 hover:bg-amber-500 text-white shadow transition-all cursor-pointer"
              >
                Yes, Reset Leaderboard
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. System Shutdown Confirmation Dialog */}
      {showShutdownConfirmDialog && (
        <div 
          data-testid="admin_shutdown_confirm_dialog"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn"
        >
          <div className="w-full max-w-sm bg-slate-900 border border-slate-700 rounded-2xl p-6 shadow-2xl text-left space-y-4">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                pendingTargetState ? 'bg-red-500/20 text-red-400' : 'bg-emerald-500/20 text-emerald-400'
              }`}>
                <Power className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">
                  {pendingTargetState ? 'Request Application Shutdown' : 'Restore System Portals?'}
                </h3>
                <p className="text-xs text-slate-400">
                  {pendingTargetState ? 'Owner Approval Required' : 'Security Authorization Required'}
                </p>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {pendingTargetState 
                ? 'Are you sure you want to request shutdown of the KCET GenZ Student and Mentor Portals? This request requires approval from the application owner.' 
                : 'Are you sure you want to restore student and mentor portals online?'}
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowShutdownConfirmDialog(false)}
                disabled={isRequestingShutdown}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmShutdownPrompt}
                disabled={isRequestingShutdown}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold text-white shadow transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-60 ${
                  pendingTargetState ? 'bg-red-600 hover:bg-red-500' : 'bg-emerald-600 hover:bg-emerald-500'
                }`}
              >
                {isRequestingShutdown && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{pendingTargetState ? 'Request Shutdown' : 'Yes, Proceed'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Security Key Input Dialog */}
      {showSecurityKeyDialog && (
        <div 
          data-testid="admin_shutdown_key_dialog"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn"
        >
          <div className="w-full max-w-sm bg-slate-900 border border-slate-700 rounded-2xl p-6 shadow-2xl text-left space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Enter Security Key</h3>
                <p className="text-xs text-slate-400">
                  {pendingTargetState 
                    ? 'Enter the security key to shut down portals.' 
                    : 'Enter the security key to restore portals.'}
                </p>
              </div>
            </div>

            <form onSubmit={handleVerifyAndApplyShutdown} className="space-y-4">
              <div className="relative">
                <input
                  type={keyVisible ? 'text' : 'password'}
                  value={securityKeyInput}
                  onChange={(e) => {
                    setSecurityKeyInput(e.target.value);
                    setKeyError(null);
                  }}
                  placeholder="Security Key"
                  data-testid="admin_shutdown_security_key_input"
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-slate-800 border border-slate-700 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all font-mono"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setKeyVisible(!keyVisible)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  {keyVisible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {keyError && (
                <div 
                  data-testid="admin_shutdown_security_key_error"
                  className="text-xs font-semibold text-red-400 bg-red-950/40 border border-red-800/50 rounded-lg p-2.5"
                >
                  {keyError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!isVerifyingKey) setShowSecurityKeyDialog(false);
                  }}
                  disabled={isVerifyingKey}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isVerifyingKey}
                  data-testid="admin_shutdown_security_key_submit"
                  className="px-4 py-2 rounded-xl text-xs font-extrabold bg-indigo-600 hover:bg-indigo-500 text-white shadow flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                >
                  {isVerifyingKey && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{pendingTargetState ? 'Confirm Shutdown' : 'Confirm Restore'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
