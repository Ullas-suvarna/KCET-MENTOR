import React, { useState } from 'react';
import { Power, AlertTriangle, Lock, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useAdminData } from '../../context/AdminDataContext';

interface SystemShutdownScreenProps {
  onBackToAdmin?: () => void;
}

export const SystemShutdownScreen: React.FC<SystemShutdownScreenProps> = ({ onBackToAdmin }) => {
  const { verifySystemSecurityKey, loginAdminDirectFromShutdown, notifySuccess, notifyError } = useAdminData();
  const [showKeyDialog, setShowKeyDialog] = useState(false);
  const [enteredKey, setEnteredKey] = useState('');
  const [keyVisible, setKeyVisible] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [keyError, setKeyError] = useState<string | null>(null);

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
    <div className="relative min-h-screen w-full flex items-center justify-center p-4 bg-gradient-to-b from-[#0F172A] via-[#1E1B4B] to-[#0F172A] text-white overflow-hidden">
      {/* Background glow effects */}
      <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-red-600/10 blur-[120px] pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-indigo-600/10 blur-[120px] pointer-events-none" />

      {/* Emergency Admin Access '!' Button */}
      <button
        onClick={() => {
          setEnteredKey('');
          setKeyError(null);
          setKeyVisible(false);
          setShowKeyDialog(true);
        }}
        data-testid="shutdown_admin_access_button"
        title="Admin emergency access"
        className="absolute top-6 right-6 w-12 h-12 rounded-full bg-[#F59E0B] hover:bg-[#D97706] active:scale-95 text-[#111827] font-black text-2xl flex items-center justify-center shadow-lg transition-transform cursor-pointer z-20"
      >
        !
      </button>

      {/* Center Maintenance / Service Unavailable Card */}
      <div
        data-testid="system_shutdown_card"
        className="relative z-10 w-full max-w-md bg-[#1E293B] border border-red-500/40 rounded-3xl p-8 sm:p-10 shadow-2xl flex flex-col items-center text-center backdrop-blur-md"
      >
        {/* Power Icon */}
        <div className="w-20 h-20 rounded-full bg-red-500/15 border border-red-500/30 flex items-center justify-center mb-5 shadow-inner">
          <Power className="w-10 h-10 text-red-400 stroke-[2.5]" />
        </div>

        {/* SYSTEM OFFLINE Pill */}
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-red-500/20 border border-red-500/40 text-red-200 text-xs font-black tracking-wider uppercase mb-4">
          <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
          <span>SYSTEM OFFLINE</span>
        </div>

        {/* Title */}
        <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mb-2.5">
          Service Not Available
        </h2>

        {/* Description */}
        <p className="text-slate-300 text-sm leading-relaxed mb-6 font-medium">
          KCET Gen Z Student and Mentor portals are currently shut down for maintenance. Please try again later.
        </p>

        {/* Portal Status Box */}
        <div className="w-full bg-[#0F172A] border border-slate-700/60 rounded-xl p-4 text-left space-y-1.5 shadow-sm">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            Portal Status
          </div>
          <div className="text-sm font-semibold text-red-300 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            Student Portal: Not Available
          </div>
          <div className="text-sm font-semibold text-red-300 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            Mentor Portal: Not Available
          </div>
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
          data-testid="shutdown_security_key_dialog"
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
                  Enter the Admin security key to directly sign in to the Admin Portal.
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
                  data-testid="shutdown_security_key_input"
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-slate-800 border border-slate-700 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all font-mono"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setKeyVisible(!keyVisible)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors"
                >
                  {keyVisible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {keyError && (
                <div 
                  data-testid="shutdown_security_key_error"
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
                  data-testid="shutdown_security_key_submit"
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
