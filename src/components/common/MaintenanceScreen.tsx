import React, { useState, useEffect } from 'react';
import { Wrench, Settings, Clock, Heart, Lock, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useAdminData } from '../../context/AdminDataContext';
import { formatCountdownParts, formatExpectedBackText } from '../../utils/maintenanceConfig';

interface MaintenanceScreenProps {
  onBackToAdmin?: () => void;
}

export const MaintenanceScreen: React.FC<MaintenanceScreenProps> = ({ onBackToAdmin }) => {
  const { 
    maintenanceConfig, 
    maintenanceRemainingMillis, 
    verifySystemSecurityKey, 
    loginAdminDirectFromShutdown, 
    notifySuccess, 
    notifyError 
  } = useAdminData();

  const [remaining, setRemaining] = useState(maintenanceRemainingMillis);
  const [showKeyDialog, setShowKeyDialog] = useState(false);
  const [enteredKey, setEnteredKey] = useState('');
  const [keyVisible, setKeyVisible] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [keyError, setKeyError] = useState<string | null>(null);

  // 1Hz local clock ticker
  useEffect(() => {
    setRemaining(maintenanceRemainingMillis);
    const interval = setInterval(() => {
      setRemaining(prev => Math.max(0, prev - 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [maintenanceRemainingMillis]);

  const countdown = formatCountdownParts(remaining);
  const expectedBack = formatExpectedBackText(maintenanceConfig.maintenanceEndTime);

  const handleSubmitKey = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const candidate = enteredKey.trim();
    if (!candidate) {
      setKeyError('Please enter the security key.');
      return;
    }
    if (isVerifying) return;

    setIsVerifying(true);
    setKeyError(null);

    try {
      const isMatch = await verifySystemSecurityKey(candidate);
      if (isMatch) {
        setShowKeyDialog(false);
        setEnteredKey('');
        setKeyError(null);
        await loginAdminDirectFromShutdown(candidate);
        notifySuccess('Admin access verified. Welcome to Admin Portal.', 'Access Granted');
        if (onBackToAdmin) {
          onBackToAdmin();
        }
      } else {
        setKeyError('Incorrect security key. Access denied.');
        notifyError('Incorrect security key. Access denied.');
      }
    } catch (err: any) {
      setKeyError(err?.message || 'Verification error occurred.');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center p-4 bg-gradient-to-b from-[#0B0F19] via-[#1E1B4B] to-[#0B0F19] text-white overflow-hidden select-none">
      {/* Background Ambient Glows */}
      <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-indigo-600/15 blur-[120px] pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-blue-600/15 blur-[120px] pointer-events-none" />

      {/* Emergency Admin Access '!' Button */}
      <button
        onClick={() => {
          setEnteredKey('');
          setKeyError(null);
          setKeyVisible(false);
          setShowKeyDialog(true);
        }}
        data-testid="maintenance_admin_access_button"
        title="Admin emergency access"
        className="absolute top-6 right-6 w-12 h-12 rounded-full bg-[#F59E0B] hover:bg-[#D97706] active:scale-95 text-[#111827] font-black text-2xl flex items-center justify-center shadow-lg transition-transform cursor-pointer z-20"
      >
        !
      </button>

      {/* Center Maintenance Card */}
      <div className="relative z-10 w-full max-w-lg bg-[#111827]/90 border border-indigo-500/30 rounded-3xl p-8 sm:p-10 shadow-2xl flex flex-col items-center text-center backdrop-blur-md">
        {/* Animated Gears Illustration */}
        <div className="relative w-24 h-24 mb-6 flex items-center justify-center">
          <div className="w-20 h-20 rounded-2xl bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center shadow-inner">
            <Settings className="w-10 h-10 text-indigo-400 animate-[spin_10s_linear_infinite]" />
          </div>
          <div className="absolute -bottom-1 -right-1 w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center">
            <Wrench className="w-5 h-5 text-amber-400" />
          </div>
        </div>

        {/* Maintenance In Progress Pill */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-500/20 border border-indigo-500/40 text-indigo-300 text-xs font-black tracking-wider uppercase mb-3">
          <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
          <span>Maintenance in progress</span>
        </div>

        {/* Headline & Description */}
        <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mb-2">
          We&apos;ll Be Back Soon!
        </h2>
        <p className="text-slate-300 text-xs sm:text-sm leading-relaxed mb-6 font-medium max-w-md">
          KCET Gen Z is undergoing scheduled maintenance to upgrade performance and bring new features.
        </p>

        {/* Live Countdown Digit Boxes (HH : MM : SS) */}
        <div className="w-full bg-[#0F172A] border border-slate-700/80 rounded-2xl p-5 mb-5 shadow-inner">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-3 flex items-center justify-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-indigo-400" />
            <span>Time Remaining</span>
          </div>

          <div className="flex items-center justify-center gap-2 sm:gap-3">
            {/* Hours */}
            <div className="flex flex-col items-center">
              <div className="w-16 sm:w-20 h-16 sm:h-20 bg-slate-800/90 border border-indigo-500/30 rounded-xl flex items-center justify-center shadow-md">
                <span className="text-2xl sm:text-3xl font-black text-amber-400 font-mono tracking-wider">
                  {countdown.hours}
                </span>
              </div>
              <span className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase mt-1.5">Hours</span>
            </div>

            <span className="text-2xl sm:text-3xl font-black text-indigo-400 font-mono -mt-5">:</span>

            {/* Minutes */}
            <div className="flex flex-col items-center">
              <div className="w-16 sm:w-20 h-16 sm:h-20 bg-slate-800/90 border border-indigo-500/30 rounded-xl flex items-center justify-center shadow-md">
                <span className="text-2xl sm:text-3xl font-black text-white font-mono tracking-wider">
                  {countdown.minutes}
                </span>
              </div>
              <span className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase mt-1.5">Minutes</span>
            </div>

            <span className="text-2xl sm:text-3xl font-black text-indigo-400 font-mono -mt-5">:</span>

            {/* Seconds */}
            <div className="flex flex-col items-center">
              <div className="w-16 sm:w-20 h-16 sm:h-20 bg-slate-800/90 border border-indigo-500/30 rounded-xl flex items-center justify-center shadow-md">
                <span className="text-2xl sm:text-3xl font-black text-emerald-400 font-mono tracking-wider">
                  {countdown.seconds}
                </span>
              </div>
              <span className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase mt-1.5">Seconds</span>
            </div>
          </div>
        </div>

        {/* Expected Back Notice */}
        <div className="text-xs font-semibold text-indigo-200/90 bg-indigo-950/40 border border-indigo-800/50 rounded-xl px-4 py-2 mb-4 w-full">
          {expectedBack}
        </div>

        {/* Footer Friendly Message */}
        <div className="flex items-center gap-1.5 text-xs text-slate-400 font-medium">
          <span>Thank you for your patience</span>
          <Heart className="w-3.5 h-3.5 text-red-400 fill-red-400 inline" />
        </div>

        {onBackToAdmin && (
          <button
            onClick={onBackToAdmin}
            className="mt-6 text-xs text-indigo-400 hover:text-indigo-300 font-bold underline transition-colors cursor-pointer"
          >
            ← Back to Admin Console
          </button>
        )}
      </div>

      {/* Emergency Unlock Dialog */}
      {showKeyDialog && (
        <div 
          data-testid="maintenance_security_key_dialog"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn"
        >
          <div className="w-full max-w-sm bg-slate-900 border border-slate-700 rounded-2xl p-6 shadow-2xl text-left space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Enter Security Key</h3>
                <p className="text-xs text-slate-400">
                  Enter the Admin security key to sign in to the Admin Portal.
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmitKey} className="space-y-4">
              <div className="relative">
                <input
                  type={keyVisible ? 'text' : 'password'}
                  value={enteredKey}
                  onChange={(e) => {
                    setEnteredKey(e.target.value);
                    setKeyError(null);
                  }}
                  placeholder="Security Key"
                  data-testid="maintenance_security_key_input"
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
                  data-testid="maintenance_security_key_error"
                  className="text-xs font-semibold text-red-400 bg-red-950/40 border border-red-800/50 rounded-lg p-2.5"
                >
                  {keyError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!isVerifying) setShowKeyDialog(false);
                  }}
                  disabled={isVerifying}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isVerifying}
                  data-testid="maintenance_security_key_submit"
                  className="px-4 py-2 rounded-xl text-xs font-extrabold bg-indigo-600 hover:bg-indigo-500 text-white shadow flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                >
                  {isVerifying && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Unlock Admin Portal</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
