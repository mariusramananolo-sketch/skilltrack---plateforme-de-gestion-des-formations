import React from 'react';
import { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
}) => {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6 bg-white dark:bg-[#292943] border border-[#1A1A2E]/10 dark:border-white/10 rounded-[6px]">
      <div className="w-10 h-10 rounded-[6px] bg-[#E7E7FA] dark:bg-[#8989FF]/15 text-[#5B5BD6] dark:text-[#8989FF] flex items-center justify-center mb-3">
        <Icon className="w-5 h-5" />
      </div>
      <h3 className="text-sm font-semibold text-[#1A1A2E] dark:text-[#F0F0FA]">
        {title}
      </h3>
      <p className="text-xs text-[#5A5B75] dark:text-[#A9ABC4] max-w-md mt-1 leading-relaxed">
        {description}
      </p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 px-4 py-2 text-xs font-medium rounded-[6px] bg-[#5B5BD6] dark:bg-[#8989FF] text-white dark:text-[#19192D] hover:bg-[#4A4AC2] dark:hover:bg-[#9C9CFF] transition-colors"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
};
