import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  currentPage: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}

export const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalItems,
  pageSize,
  onPageChange,
}) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems === 0) return null;

  const start = (currentPage - 1) * pageSize + 1;
  const end = Math.min(totalItems, currentPage * pageSize);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-[#1A1A2E]/10 dark:border-white/10 text-xs text-[#5A5B75] dark:text-[#A9ABC4]">
      <span className="tabular-nums">
        Affichage {start}–{end} sur {totalItems}
      </span>
      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          className="p-1.5 rounded-[4px] border border-[#1A1A2E]/12 dark:border-white/12 disabled:opacity-40 hover:bg-[#F0F0FA] dark:hover:bg-white/10 transition-colors"
          aria-label="Page précédente"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>
        {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
          <button
            key={page}
            type="button"
            onClick={() => onPageChange(page)}
            className={`min-w-[28px] h-7 px-2 rounded-[4px] text-xs font-medium tabular-nums transition-colors ${
              page === currentPage
                ? 'bg-[#5B5BD6] dark:bg-[#8989FF] text-white dark:text-[#19192D]'
                : 'border border-[#1A1A2E]/12 dark:border-white/12 hover:bg-[#F0F0FA] dark:hover:bg-white/10 text-[#1A1A2E] dark:text-[#F0F0FA]'
            }`}
          >
            {page}
          </button>
        ))}
        <button
          type="button"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          className="p-1.5 rounded-[4px] border border-[#1A1A2E]/12 dark:border-white/12 disabled:opacity-40 hover:bg-[#F0F0FA] dark:hover:bg-white/10 transition-colors"
          aria-label="Page suivante"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
