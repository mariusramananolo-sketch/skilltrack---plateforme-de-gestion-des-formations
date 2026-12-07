import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  size?: 'md' | 'lg' | 'xl';
  children: React.ReactNode;
  footer?: React.ReactNode;
}

const SIZE_CLASSES: Record<NonNullable<ModalProps['size']>, string> = {
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

export const Modal: React.FC<ModalProps> = ({
  open,
  onClose,
  title,
  subtitle,
  size = 'lg',
  children,
  footer,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#19192D]/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${SIZE_CLASSES[size]} max-h-[90vh] flex flex-col bg-white dark:bg-[#292943] border border-[#1A1A2E]/12 dark:border-white/12 rounded-[8px] shadow-xl`}
      >
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[#1A1A2E]/10 dark:border-white/10">
          <div>
            <h2 className="text-base font-semibold text-[#1A1A2E] dark:text-[#F0F0FA]">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-[#5A5B75] dark:text-[#A9ABC4] mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la fenêtre"
            className="p-1.5 rounded-[4px] text-[#5A5B75] dark:text-[#A9ABC4] hover:bg-[#F0F0FA] dark:hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-4 overflow-y-auto flex-1">{children}</div>

        {footer && (
          <div className="flex items-center justify-end gap-2.5 px-5 py-3.5 border-t border-[#1A1A2E]/10 dark:border-white/10 bg-[#F7F7FC] dark:bg-[#22223A] rounded-b-[8px]">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
