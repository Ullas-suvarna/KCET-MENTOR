import React, { useState } from 'react';
import { RotateCcw, Power, Lock, Eye, EyeOff, Loader2, AlertTriangle, ShieldAlert, Mail, ExternalLink, CheckCircle2, Clock } from 'lucide-react';
import { useAdminData } from '../../context/AdminDataContext';

export const SystemControlStrip: React.FC = () => {
  const { 
    isSystemShutdown, 
    isResettingLeaderboard, 
    resetAllLeaderboardXp, 
    verifySystemSecurityKey, 
    setSystemShutdown,
    requestSystemShutdown,
    latestShutdownRequest,
    refreshShutdownStatus,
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

            {/* Live Status Pill always visible */}
            {isSystemShutdown ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-950/80 border border-red-500/40 text-[11px] font-bold text-red-300">
                <AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0" />
                <span>Portals Offline (Approved by Owner)</span>
              </span>
            ) : latestShutdownRequest && latestShutdownRequest.status === 'pending' ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-950/80 border border-amber-500/40 text-[11px] font-bold text-amber-300">
                <span className={`w-2 h-2 rounded-full shrink-0 ${latestShutdownRequest.isSeen ? 'bg-sky-400' : 'bg-amber-400'} animate-pulse`} />
                <span>
                  {latestShutdownRequest.isSeen
                    ? 'Request Status: 👁️ Seen by Owner'
                    : 'Request Status: ✉️ Sent to Owner'}
                </span>
              </span>
            ) : null}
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
                {isSystemShutdown 
                  ? 'Portals Locked' 
                  : (latestShutdownRequest && latestShutdownRequest.status === 'pending'
                      ? (latestShutdownRequest.isSeen ? 'Owner Seen 👁️' : 'Request Sent ✉️')
                      : 'Request Shutdown')}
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
          <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl p-6 shadow-2xl text-left space-y-4">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                pendingTargetState ? 'bg-amber-500/20 text-amber-400' : 'bg-emerald-500/20 text-emerald-400'
              }`}>
                {pendingTargetState ? <ShieldAlert className="w-5 h-5" /> : <Power className="w-5 h-5" />}
              </div>
              <div>
                <h3 className="text-base font-bold text-white">
                  {pendingTargetState ? 'Action Restricted: Owner Approval Required' : 'Action Restricted: Owner Authorization Required'}
                </h3>
                <p className="text-xs text-slate-400">
                  {pendingTargetState ? 'Administrators cannot activate shutdown directly' : 'Administrators cannot restore portals directly'}
                </p>
              </div>
            </div>

            {pendingTargetState ? (
              <>
                <div className="p-3 bg-red-950/40 border border-red-500/40 rounded-xl text-xs text-red-200 leading-relaxed space-y-1.5">
                  <div className="font-bold flex items-center gap-1.5 text-red-300">
                    <AlertTriangle className="w-4 h-4 shrink-0 text-red-400" />
                    <span>Admin Restriction Policy</span>
                  </div>
                  <p>
                    Administrators cannot directly turn ON or activate system shutdown. Portal shutdown can ONLY be approved and activated by the application owner (<span className="font-mono text-slate-200">ullassuvarna67@gmail.com</span>).
                  </p>
                </div>

                {/* Real-time Request Lifecycle Status Box */}
                <div className="p-3 bg-slate-800/80 border border-slate-700 rounded-xl text-xs space-y-1.5">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block">
                    Live Request Tracker
                  </span>
                  {latestShutdownRequest && latestShutdownRequest.status === 'pending' ? (
                    <div className="flex items-start gap-2 text-slate-200">
                      {latestShutdownRequest.isSeen ? (
                        <>
                          <Eye className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                          <div>
                            <span className="font-bold text-sky-300">SEEN BY OWNER: </span>
                            <span>The owner opened the approval link in their email. Waiting for security key verification.</span>
                          </div>
                        </>
                      ) : (
                        <>
                          <Clock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                          <div>
                            <span className="font-bold text-amber-300">SENT TO OWNER: </span>
                            <span>Approval request sent to <span className="font-mono text-slate-300">ullassuvarna67@gmail.com</span>. Awaiting owner review.</span>
                          </div>
                        </>
                      )}
                    </div>
                  ) : latestShutdownRequest?.status === 'approved' ? (
                    <div className="flex items-center gap-2 text-emerald-300">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>Approved by owner — Shutdown is active.</span>
                    </div>
                  ) : latestShutdownRequest?.status === 'rejected' ? (
                    <div className="flex items-center gap-2 text-rose-300">
                      <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                      <span>Rejected by owner — Portals remain active.</span>
                    </div>
                  ) : (
                    <div className="text-slate-400 text-[11px]">
                      No active pending request. You can submit an approval request below.
                    </div>
                  )}
                </div>

                {/* Direct Contact Owner Option */}
                <div className="pt-1">
                  <a
                    href="mailto:ullassuvarna67@gmail.com?subject=KCET%20GenZ%20Application%20Shutdown%20Request&body=Hello%20Owner,%0A%0AAn%20administrator%20has%20requested%20shutdown%20for%20KCET%20GenZ%20Student%20and%20Mentor%20portals.%20Please%20review%20and%20approve%20the%20pending%20request%20via%20your%20approval%20email."
                    className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition cursor-pointer"
                  >
                    <Mail className="w-4 h-4 text-sky-400" />
                    <span>Contact Application Owner Directly via Email</span>
                    <ExternalLink className="w-3 h-3 text-slate-400" />
                  </a>
                </div>
              </>
            ) : (
              <div className="space-y-3">
                <div className="p-3.5 bg-amber-950/40 border border-amber-500/40 rounded-xl text-xs text-amber-200 leading-relaxed space-y-2">
                  <div className="font-bold flex items-center gap-1.5 text-amber-300 text-sm">
                    <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
                    <span>Administrators Cannot Restore System Portals</span>
                  </div>
                  <p>
                    Even if the security key is known, administrators are <strong>not permitted</strong> to reactivate system portals directly.
                  </p>
                  <p className="text-slate-300">
                    System restoration must be performed by the application owner (<strong className="text-white">ullassuvarna67@gmail.com</strong>) via the secure Owner Recovery Portal.
                  </p>
                </div>

                <div className="space-y-2 pt-1">
                  <a
                    href="mailto:ullassuvarna67@gmail.com?subject=KCET%20GenZ%20Portal%20Restoration%20Request&body=Hello%20Owner,%0A%0AAn%20administrator%20requests%20that%20you%20restore%20and%20reactivate%20the%20KCET%20GenZ%20Student%20and%20Mentor%20portals%20via%20the%20Owner%20Recovery%20Portal:%0Ahttps://kcet-password-reset.vercel.app/owner/shutdown-recovery"
                    className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition cursor-pointer"
                  >
                    <Mail className="w-4 h-4 text-sky-400" />
                    <span>Contact Owner to Restore Portals</span>
                    <ExternalLink className="w-3 h-3 text-slate-400" />
                  </a>

                  <a
                    href="https://kcet-password-reset.vercel.app/owner/shutdown-recovery"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold bg-indigo-600/30 hover:bg-indigo-600/40 text-indigo-200 border border-indigo-500/40 transition cursor-pointer"
                  >
                    <span>Open Owner Recovery Portal</span>
                    <ExternalLink className="w-3.5 h-3.5 text-indigo-400" />
                  </a>
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setShowShutdownConfirmDialog(false)}
                disabled={isRequestingShutdown}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
              >
                {pendingTargetState ? 'Cancel' : 'Close'}
              </button>
              {pendingTargetState && (
                <button
                  type="button"
                  onClick={handleConfirmShutdownPrompt}
                  disabled={isRequestingShutdown}
                  className="px-4 py-2 rounded-xl text-xs font-extrabold text-white shadow transition-all cursor-pointer flex items-center gap-1.5 bg-red-600 hover:bg-red-500 disabled:opacity-60"
                >
                  {isRequestingShutdown && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>
                    {latestShutdownRequest?.status === 'pending' ? 'Re-send Shutdown Request' : 'Request Owner Approval'}
                  </span>
                </button>
              )}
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
