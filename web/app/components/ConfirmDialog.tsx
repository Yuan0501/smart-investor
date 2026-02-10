import React from "react";

import Button from "./Button";

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({
  isOpen,
  title,
  message,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50 pointer-events-none">
      <div
        className="bg-white rounded-[12px] border-2 border-[#d1d5db] shadow-[0_20px_60px_rgba(0,0,0,0.25)] p-6 max-w-md w-full mx-4 pointer-events-auto"
        style={{ fontFamily: "'Geist','SF Pro Display',system-ui,sans-serif" }}
      >
        <h3 className="text-[18px] font-semibold text-[#1e3a5f] mb-3">
          {title}
        </h3>
        <p className="text-[#6b7a8d] text-[14px] mb-6">{message}</p>
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="primary" onClick={onConfirm}>
            OK
          </Button>
        </div>
      </div>
    </div>
  );
}
