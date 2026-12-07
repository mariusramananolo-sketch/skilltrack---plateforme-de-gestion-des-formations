import React from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useSkillTrack } from '@/src/context/SkillTrackContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useSkillTrack();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((toast) => {
        const icon =
          toast.variant === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-[#43866C] shrink-0" />
          ) : toast.variant === 'error' ? (
            <AlertCircle className="w-4 h-4 text-[#B85E65] shrink-0" />
          ) : toast.variant === 'warning' ? (
            <AlertCircle className="w-4 h-4 text-[#C28B4D] shrink-0" />
          ) : (
            <Info className="w-4 h-4 text-[#5C83AD] shrink-0" />
          );

        return (
          <div
            key={toast.id}
            className="pointer-events-auto flex items-start gap-2.5 p-3 rounded-[6px] bg-white dark:bg-[#292943] border border-[#1A1A2E]/15 dark:border-white/15 shadow-lg"
          >
            <div className="mt-0.5">{icon}</div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-[#1A1A2E] dark:text-[#F0F0FA]">
                {toast.title}
              </p>
              {toast.description && (
                <p className="text-xs text-[#5A5B75] dark:text-[#A9ABC4] mt-0.5 truncate">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="p-0.5 text-[#5A5B75] dark:text-[#A9ABC4] hover:text-[#1A1A2E] dark:hover:text-white"
              aria-label="Fermer la notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
