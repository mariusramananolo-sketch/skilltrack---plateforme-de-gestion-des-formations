import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { Modal } from '@/src/components/ui/Modal';

interface ConfirmModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirmer',
  cancelLabel = 'Annuler',
  danger = true,
}) => {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="md"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 text-xs font-medium rounded-[6px] border border-[#1A1A2E]/15 dark:border-white/15 text-[#1A1A2E] dark:text-[#F0F0FA] hover:bg-[#F0F0FA] dark:hover:bg-white/10 transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`px-3.5 py-2 text-xs font-medium rounded-[6px] text-white transition-colors ${
              danger
                ? 'bg-[#B85E65] hover:bg-[#A34C53]'
                : 'bg-[#5B5BD6] dark:bg-[#8989FF] dark:text-[#19192D] hover:bg-[#4A4AC2]'
            }`}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <div className="flex items-start gap-3">
        <div
          className={`p-2 rounded-[6px] shrink-0 ${
            danger
              ? 'bg-[#B85E65]/12 text-[#B85E65]'
              : 'bg-[#5B5BD6]/12 text-[#5B5BD6] dark:text-[#8989FF]'
          }`}
        >
          <AlertTriangle className="w-5 h-5" />
        </div>
        <p className="text-sm text-[#1A1A2E] dark:text-[#F0F0FA] leading-relaxed">
          {message}
        </p>
      </div>
    </Modal>
  );
};
