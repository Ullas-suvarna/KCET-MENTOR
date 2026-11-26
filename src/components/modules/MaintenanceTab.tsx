import React, { useState, useEffect } from 'react';
import { 
  Wrench, 
  Clock, 
  RotateCcw, 
  AlertTriangle, 
  CheckCircle2, 
  Plus, 
  Power, 
  Loader2,
  Calendar,
  ShieldCheck,
  ShieldAlert,
  Mail,
  ExternalLink,
  Eye
} from 'lucide-react';
import { useAdminData } from '../../context/AdminDataContext';
import { 
  START_PRESETS, 
  EXTEND_PRESETS, 
  validateDurationValues, 
  formatCountdownParts, 
  formatExpectedBackText 
} from '../../utils/maintenanceConfig';

export const MaintenanceTab: React.FC = () => {
  const {
    maintenanceConfig,
    isMaintenanceActive,
    maintenanceRemainingMillis,
    isUpdatingMaintenance,
    activateMaintenance,
    extendMaintenance,
    disableMaintenance,
    isSystemShutdown,
    isResettingLeaderboard,
    resetAllLeaderboardXp,
    verifySystemSecurityKey,
    setSystemShutdown,
    requestSystemShutdown,
    latestShutdownRequest,
    notifySuccess,
    notifyError
  } = useAdminData();

  // Local ticker for 1Hz display
  const [remaining, setRemaining] = useState(maintenanceRemainingMillis);
  useEffect(() => {
    setRemaining(maintenanceRemainingMillis);
    const interval = setInterval(() => {
      setRemaining(prev => Math.max(0, prev - 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [maintenanceRemainingMillis]);

  // Draft Duration Configuration (when maintenance is OFF)
  const [isConfiguring, setIsConfiguring] = useState(false);
  const [hoursInput, setHoursInput] = useState('1');
  const [minutesInput, setMinutesInput] = useState('0');
  const [durationError, setDurationError] = useState<string | null>(null);

  // Extend Maintenance Modal
  const [showExtendDialog, setShowExtendDialog] = useState(false);
  const [extendHours, setExtendHours] = useState('0');
  const [extendMinutes, setExtendMinutes] = useState('30');
  const [extendReplaceFromNow, setExtendReplaceFromNow] = useState(false);
  const [extendError, setExtendError] = useState<string | null>(null);

  // Turn OFF Confirmation Modal
  const [showDisableConfirm, setShowDisableConfirm] = useState(false);

  // System Controls Modal States (Leaderboard Reset & Shutdown)
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showShutdownConfirm, setShowShutdownConfirm] = useState(false);
  const [showSecurityKeyDialog, setShowSecurityKeyDialog] = useState(false);
  const [pendingShutdownState, setPendingShutdownState] = useState(false);
  const [isRequestingShutdown, setIsRequestingShutdown] = useState(false);
  const [securityKeyInput, setSecurityKeyInput] = useState('');
  const [keyError, setKeyError] = useState<string | null>(null);
  const [isVerifyingKey, setIsVerifyingKey] = useState(false);

  // Live estimated end time calculation
  const parsedHours = parseInt(hoursInput, 10) || 0;
  const parsedMinutes = parseInt(minutesInput, 10) || 0;
  const estimatedEndMillis = Date.now() + (parsedHours * 60 + parsedMinutes) * 60 * 1000;
  const estimatedEndText = formatExpectedBackText(estimatedEndMillis);

  // Handle Switch Toggle
  const handleToggleMaintenanceSwitch = () => {
    if (isMaintenanceActive) {
      setShowDisableConfirm(true);
    } else {
      setIsConfiguring(!isConfiguring);
      setDurationError(null);
    }
  };

  // Preset Selection
  const handleSelectPreset = (hours: number, minutes: number) => {
    setHoursInput(hours.toString());
    setMinutesInput(minutes.toString());
    setDurationError(null);
  };

  // Submit Start Maintenance
  const handleStartMaintenance = async () => {
    const val = validateDurationValues(parseInt(hoursInput, 10) || 0, parseInt(minutesInput, 10) || 0);
    if (!val.isValid) {
      setDurationError(val.errorMessage || 'Invalid duration');
      return;
    }

    try {
      const ok = await activateMaintenance(val.hours, val.minutes);
      if (ok) {
        setIsConfiguring(false);
        notifySuccess('App Maintenance Mode activated successfully.', 'Maintenance Active');
      } else {
        notifyError('Failed to activate Maintenance Mode.');
      }
    } catch (e: any) {
      notifyError(e?.message || 'Error activating maintenance');
    }
  };

  // Submit Extend Maintenance
  const handleConfirmExtend = async () => {
    const val = validateDurationValues(parseInt(extendHours, 10) || 0, parseInt(extendMinutes, 10) || 0);
    if (!val.isValid) {
      setExtendError(val.errorMessage || 'Invalid duration');
      return;
    }

    try {
      const ok = await extendMaintenance(val.hours, val.minutes, extendReplaceFromNow);
      if (ok) {
        setShowExtendDialog(false);
        notifySuccess('Maintenance duration extended successfully.', 'Timer Updated');
      } else {
        notifyError('Failed to extend maintenance duration.');
      }
    } catch (e: any) {
      setExtendError(e?.message || 'Error extending maintenance');
    }
  };

  // Submit Turn OFF Maintenance
  const handleConfirmDisable = async () => {
    setShowDisableConfirm(false);
    try {
      const ok = await disableMaintenance();
      if (ok) {
        notifySuccess('Maintenance Mode disabled. All portals restored.', 'System Live');
      } else {
        notifyError('Failed to disable maintenance.');
      }
    } catch (e: any) {
      notifyError(e?.message || 'Error disabling maintenance');
    }
  };

  // Handle Leaderboard Reset
  const handleConfirmResetLeaderboard = async () => {
    setShowResetConfirm(false);
    try {
      const ok = await resetAllLeaderboardXp();
      if (ok) {
        notifySuccess('All student leaderboard XP has been reset to 0 in Firestore & RTDB.', 'Leaderboard Reset');
      } else {
        notifyError('Failed to reset leaderboard XP.');
      }
    } catch (e: any) {
      notifyError(e?.message || 'Error resetting leaderboard');
    }
  };

  // Handle Shutdown Toggle
  const handleToggleShutdownClick = () => {
    setPendingShutdownState(!isSystemShutdown);
    setShowShutdownConfirm(true);
  };

  const handleProceedToShutdownKey = async () => {
    if (pendingShutdownState) {
      // Admin requests shutdown -> sends request to backend -> owner approval email
      setIsRequestingShutdown(true);
      try {
        const res = await requestSystemShutdown('Requested via Web Admin Panel Maintenance Tab');
        setShowShutdownConfirm(false);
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
      // Restoring -> proceed to security key verification
      setShowShutdownConfirm(false);
      setSecurityKeyInput('');
      setKeyError(null);
      setShowSecurityKeyDialog(true);
    }
  };

  const handleVerifyShutdownKey = async (e?: React.FormEvent) => {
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
        await setSystemShutdown(pendingShutdownState);
        if (pendingShutdownState) {
          notifySuccess('System shutdown activated. Student & Mentor portals are offline.', 'Shutdown Active');
        } else {
          notifySuccess('System restored online. Student & Mentor portals are active.', 'System Restored');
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

  const countdown = formatCountdownParts(remaining);

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6 py-4 animate-fadeIn">
      {/* ============================================================ */}
      {/* CARD 1: APP MAINTENANCE / MAINTENANCE MODE */}
      {/* ============================================================ */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-md p-6 sm:p-8 transition-all">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shadow-sm shrink-0">
              <Wrench className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
                App Maintenance / Maintenance Mode
              </h2>
              <p className="text-xs sm:text-sm font-semibold text-slate-500 mt-0.5">
                {isMaintenanceActive ? (
                  <span className="text-amber-600 flex items-center gap-1.5 font-bold">
                    <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                    ON • Maintenance countdown active for all users
                  </span>
                ) : isConfiguring ? (
                  <span className="text-indigo-600 font-bold">
                    ⚙️ Configure Maintenance Duration below
                  </span>
                ) : (
                  <span>OFF • KCET Gen Z is live for all users</span>
                )}
              </p>
            </div>
          </div>

          {/* Toggle Switch */}
          <div className="flex flex-col items-end">
            <button
              type="button"
              role="switch"
              aria-checked={isMaintenanceActive || isConfiguring}
              onClick={handleToggleMaintenanceSwitch}
              data-testid="admin_maintenance_mode_switch"
              className={`relative inline-flex h-8 w-14 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 ${
                isMaintenanceActive
                  ? 'bg-amber-500'
                  : isConfiguring
                  ? 'bg-indigo-600'
                  : 'bg-slate-300'
              }`}
            >
              <span className="sr-only">Maintenance Mode</span>
              <span
                className={`pointer-events-none inline-block h-7 w-7 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                  isMaintenanceActive || isConfiguring ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
            <span className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-wider">
              Maintenance Mode
            </span>
          </div>
        </div>

        {/* ACTIVE MAINTENANCE STATUS & LIVE COUNTDOWN */}
        {isMaintenanceActive && (
          <div className="mt-6 pt-6 border-t border-slate-100 space-y-6">
            <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-6 sm:p-8 shadow-inner border border-indigo-900/60 flex flex-col items-center text-center">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-black tracking-wider uppercase mb-4">
                <Clock className="w-3.5 h-3.5" />
                <span>Live Countdown</span>
              </div>

              {/* Countdown Digits */}
              <div className="flex items-center justify-center gap-3 sm:gap-4 my-2">
                <div className="flex flex-col items-center">
                  <div className="w-16 sm:w-20 h-16 sm:h-20 bg-slate-800/90 border border-amber-500/40 rounded-xl flex items-center justify-center shadow-lg">
                    <span className="text-3xl sm:text-4xl font-black text-amber-400 font-mono tracking-wider">
                      {countdown.hours}
                    </span>
                  </div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase mt-1.5">Hours</span>
                </div>

                <span className="text-3xl sm:text-4xl font-black text-indigo-400 font-mono -mt-5">:</span>

                <div className="flex flex-col items-center">
                  <div className="w-16 sm:w-20 h-16 sm:h-20 bg-slate-800/90 border border-slate-700 rounded-xl flex items-center justify-center shadow-lg">
                    <span className="text-3xl sm:text-4xl font-black text-white font-mono tracking-wider">
                      {countdown.minutes}
                    </span>
                  </div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase mt-1.5">Minutes</span>
                </div>

                <span className="text-3xl sm:text-4xl font-black text-indigo-400 font-mono -mt-5">:</span>

                <div className="flex flex-col items-center">
                  <div className="w-16 sm:w-20 h-16 sm:h-20 bg-slate-800/90 border border-emerald-500/40 rounded-xl flex items-center justify-center shadow-lg">
                    <span className="text-3xl sm:text-4xl font-black text-emerald-400 font-mono tracking-wider">
                      {countdown.seconds}
                    </span>
                  </div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase mt-1.5">Seconds</span>
                </div>
              </div>

              <div className="mt-4 text-xs sm:text-sm font-semibold text-indigo-200">
                {formatExpectedBackText(maintenanceConfig.maintenanceEndTime)}
              </div>
            </div>

            {/* Action Buttons: Extend / Turn OFF */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                onClick={() => {
                  setExtendHours('0');
                  setExtendMinutes('30');
                  setExtendReplaceFromNow(false);
                  setExtendError(null);
                  setShowExtendDialog(true);
                }}
                disabled={isUpdatingMaintenance}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white text-xs sm:text-sm font-extrabold shadow transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Extend Maintenance / Update Timer</span>
              </button>

              <button
                onClick={() => setShowDisableConfirm(true)}
                disabled={isUpdatingMaintenance}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 active:scale-95 text-white text-xs sm:text-sm font-extrabold shadow transition-all cursor-pointer"
              >
                <Power className="w-4 h-4" />
                <span>Turn OFF Maintenance</span>
              </button>
            </div>
          </div>
        )}

        {/* DURATION CONFIGURATION CARD (when toggled on while inactive) */}
        {!isMaintenanceActive && isConfiguring && (
          <div className="mt-6 pt-6 border-t border-slate-100 space-y-5 animate-fadeIn">
            <div>
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-2">
                Quick Preset Durations
              </label>
              <div className="flex flex-wrap gap-2">
                {START_PRESETS.map((preset) => {
                  const isSelected = parsedHours === preset.hours && parsedMinutes === preset.minutes;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => handleSelectPreset(preset.hours, preset.minutes)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-indigo-600 text-white shadow-sm scale-105'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Hours & Minutes Inputs */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1.5">
                  Hours
                </label>
                <input
                  type="number"
                  min="0"
                  max="720"
                  value={hoursInput}
                  onChange={(e) => {
                    setHoursInput(e.target.value);
                    setDurationError(null);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono text-sm font-bold text-slate-900 focus:outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 shadow-sm"
                  placeholder="0"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1.5">
                  Minutes
                </label>
                <input
                  type="number"
                  min="0"
                  max="59"
                  value={minutesInput}
                  onChange={(e) => {
                    setMinutesInput(e.target.value);
                    setDurationError(null);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono text-sm font-bold text-slate-900 focus:outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 shadow-sm"
                  placeholder="30"
                />
              </div>
            </div>

            {/* Estimated End Time Banner */}
            <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-900 text-xs font-semibold flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-indigo-600" />
                <span>Estimated End Time:</span>
              </span>
              <span className="font-bold font-mono">{estimatedEndText}</span>
            </div>

            {durationError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-semibold">
                {durationError}
              </div>
            )}

            {/* Confirm / Cancel Buttons */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsConfiguring(false)}
                className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleStartMaintenance}
                disabled={isUpdatingMaintenance}
                className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-extrabold shadow flex items-center gap-2 transition-all active:scale-95 cursor-pointer disabled:opacity-50"
              >
                {isUpdatingMaintenance && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Start Maintenance</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ============================================================ */}
      {/* CARD 2: SYSTEM & LEADERBOARD CONTROLS (Identical to Mobile Screen) */}
      {/* ============================================================ */}
      <div className="bg-[#111827] rounded-3xl border border-slate-800 shadow-xl p-6 sm:p-8 text-white transition-all">
        <h3 className="text-base sm:text-lg font-extrabold text-white tracking-tight mb-5">
          System &amp; Leaderboard Controls
        </h3>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          {/* Reset Leaderboard Button */}
          <button
            onClick={() => setShowResetConfirm(true)}
            disabled={isResettingLeaderboard}
            data-testid="admin_reset_leaderboard_button"
            className="flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white text-sm font-extrabold shadow-md transition-all active:scale-95 cursor-pointer disabled:opacity-60"
          >
            <RotateCcw className={`w-4 h-4 ${isResettingLeaderboard ? 'animate-spin' : ''}`} />
            <span>{isResettingLeaderboard ? 'Resetting XP...' : 'Reset Leaderboard'}</span>
          </button>

          {/* System Online / Shutdown Switch Card */}
          <div className="flex items-center justify-between sm:justify-end gap-4 bg-slate-900/80 border border-slate-800 rounded-2xl px-5 py-3 shadow-inner">
            <div className="text-right">
              <div 
                className={`text-xs font-black ${
                  isSystemShutdown ? 'text-[#FCA5A5]' : 'text-[#6EE7B7]'
                }`}
              >
                {isSystemShutdown ? 'Shutdown ON' : 'System Online'}
              </div>
              <div className="text-[10px] text-slate-400 font-medium">
                {isSystemShutdown ? 'Portals Locked' : 'Request Shutdown'}
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={isSystemShutdown}
              onClick={handleToggleShutdownClick}
              data-testid="admin_system_shutdown_toggle"
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-indigo-400 ${
                isSystemShutdown ? 'bg-[#EF4444]' : 'bg-[#10B981]'
              }`}
            >
              <span className="sr-only">System Shutdown</span>
              <span
                className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                  isSystemShutdown ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>

        {isSystemShutdown && (
          <div className="mt-4 pt-3 border-t border-slate-800/80 text-xs font-semibold text-red-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
            <span>Student &amp; Mentor portals are currently shut down. Admin Portal remains active.</span>
          </div>
        )}
      </div>

      {/* ============================================================ */}
      {/* EXTEND MAINTENANCE DIALOG */}
      {/* ============================================================ */}
      {showExtendDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-3xl p-6 sm:p-8 text-white space-y-5 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Extend Maintenance</h3>
                <p className="text-xs text-slate-400">Add extra time or set a new duration</p>
              </div>
            </div>

            {/* Quick Extension Presets */}
            <div>
              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                Quick Extend Presets
              </label>
              <div className="flex flex-wrap gap-2">
                {EXTEND_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setExtendHours(preset.hours.toString());
                      setExtendMinutes(preset.minutes.toString());
                      setExtendError(null);
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 transition-colors cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom inputs */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">Hours</label>
                <input
                  type="number"
                  min="0"
                  value={extendHours}
                  onChange={(e) => setExtendHours(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white font-mono text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">Minutes</label>
                <input
                  type="number"
                  min="0"
                  value={extendMinutes}
                  onChange={(e) => setExtendMinutes(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white font-mono text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            {/* Mode: Add to current end time vs Replace from now */}
            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="replaceFromNow"
                checked={extendReplaceFromNow}
                onChange={(e) => setExtendReplaceFromNow(e.target.checked)}
                className="rounded border-slate-700 text-indigo-600 focus:ring-indigo-500"
              />
              <label htmlFor="replaceFromNow" className="text-xs text-slate-300 cursor-pointer">
                Set duration starting from now (instead of adding to end time)
              </label>
            </div>

            {extendError && (
              <div className="p-2.5 rounded-xl bg-red-950/40 border border-red-800/50 text-red-300 text-xs font-semibold">
                {extendError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowExtendDialog(false)}
                className="px-4 py-2 text-xs font-bold text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmExtend}
                disabled={isUpdatingMaintenance}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold shadow flex items-center gap-2 transition-all cursor-pointer"
              >
                {isUpdatingMaintenance && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Apply Extension</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TURN OFF MAINTENANCE CONFIRMATION */}
      {/* ============================================================ */}
      {showDisableConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-700 rounded-2xl p-6 text-white space-y-4 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-500/20 text-red-400 flex items-center justify-center shrink-0">
                <Power className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Turn OFF Maintenance</h3>
                <p className="text-xs text-slate-400">Restore portals for all users</p>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Are you sure you want to turn OFF Maintenance Mode? The app will become immediately available to all students.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowDisableConfirm(false)}
                className="px-4 py-2 text-xs font-bold text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDisable}
                disabled={isUpdatingMaintenance}
                className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-extrabold shadow flex items-center gap-2 transition-all cursor-pointer"
              >
                {isUpdatingMaintenance && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Turn OFF</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* RESET LEADERBOARD CONFIRM DIALOG */}
      {/* ============================================================ */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-700 rounded-2xl p-6 text-white space-y-4 shadow-2xl">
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
              ⚠️ All student leaderboard XP and points across Firebase Firestore &amp; Realtime Database will be reset to 0.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white transition-colors cursor-pointer"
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

      {/* ============================================================ */}
      {/* SYSTEM SHUTDOWN CONFIRM DIALOG */}
      {/* ============================================================ */}
      {showShutdownConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl p-6 text-white space-y-4 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                pendingShutdownState ? 'bg-amber-500/20 text-amber-400' : 'bg-emerald-500/20 text-emerald-400'
              }`}>
                {pendingShutdownState ? <ShieldAlert className="w-5 h-5" /> : <Power className="w-5 h-5" />}
              </div>
              <div>
                <h3 className="text-base font-bold text-white">
                  {pendingShutdownState ? 'Action Restricted: Owner Approval Required' : 'Action Restricted: Owner Authorization Required'}
                </h3>
                <p className="text-xs text-slate-400">
                  {pendingShutdownState ? 'Administrators cannot activate shutdown directly' : 'Administrators cannot restore portals directly'}
                </p>
              </div>
            </div>

            {pendingShutdownState ? (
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
                onClick={() => setShowShutdownConfirm(false)}
                disabled={isRequestingShutdown}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
              >
                {pendingShutdownState ? 'Cancel' : 'Close'}
              </button>
              {pendingShutdownState && (
                <button
                  type="button"
                  onClick={handleProceedToShutdownKey}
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

      {/* ============================================================ */}
      {/* SECURITY KEY DIALOG */}
      {/* ============================================================ */}
      {showSecurityKeyDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-700 rounded-2xl p-6 text-white space-y-4 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Enter Security Key</h3>
                <p className="text-xs text-slate-400">
                  {pendingShutdownState ? 'Authorization to shut down' : 'Authorization to restore'}
                </p>
              </div>
            </div>

            <form onSubmit={handleVerifyShutdownKey} className="space-y-4">
              <input
                type="password"
                value={securityKeyInput}
                onChange={(e) => {
                  setSecurityKeyInput(e.target.value);
                  setKeyError(null);
                }}
                placeholder="Security Key"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-indigo-500 font-mono"
                autoFocus
              />

              {keyError && (
                <div className="text-xs font-semibold text-red-400 bg-red-950/40 border border-red-800/50 rounded-lg p-2.5">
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
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isVerifyingKey}
                  className="px-4 py-2 rounded-xl text-xs font-extrabold bg-indigo-600 hover:bg-indigo-500 text-white shadow flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                >
                  {isVerifyingKey && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{pendingShutdownState ? 'Confirm Shutdown' : 'Confirm Restore'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
