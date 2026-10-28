
"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

import {
  ExternalLink,
  FileImage,
  X,
} from "lucide-react";

import { getAssetUrl } from "@/lib/getAssetUrl";

interface ReceiptPreviewModalProps {
  isOpen: boolean;
  receiptUrl: string | null;
  agentName?: string;
  onClose: () => void;
}

// ==========================================
// RECEIPT IMAGE COMPONENT
// ==========================================

function ReceiptImage({
  receiptImgUrl,
  agentName,
}: {
  receiptImgUrl: string | null;
  agentName?: string;
}) {
  const [imageError, setImageError] = useState(false);

  return (
    <div
      className="
        mt-4
        flex
        min-h-64
        w-full
        items-center
        justify-center
        overflow-hidden
        rounded-lg
        border
        border-neutralMed
        bg-neutralLight
        p-custom-16
      "
    >
      {receiptImgUrl && !imageError ? (
        <Image
          src={receiptImgUrl}
          alt={`Receipt for ${agentName ?? "agent"}`}
          width={900}
          height={600}
          unoptimized
          onError={() => setImageError(true)}
          className="
            h-auto
            max-h-96
            w-auto
            max-w-full
            rounded-lg
            object-contain
          "
        />
      ) : (
        <div className="flex flex-col items-center gap-3 text-center">
          <FileImage className="h-9 w-9 text-neutralPrimary" />

          <p className="text-sm font-medium text-neutralPrimary">
            {imageError
              ? "Unable to load receipt image."
              : "No receipt submitted."}
          </p>
        </div>
      )}
    </div>
  );
}

// ==========================================
// RECEIPT PREVIEW MODAL
// ==========================================
export default function ReceiptPreviewModal({
  isOpen,
  receiptUrl,
  agentName,
  onClose,
}: ReceiptPreviewModalProps) {
  // Convert stored receipt path into a full URL.
  const receiptImgUrl = getAssetUrl(receiptUrl);

  // ==========================================
  // ESCAPE KEY HANDLER
  // ==========================================
  useEffect(() => {
    if (!isOpen) return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener(
        "keydown",
        handleEscape
      );
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="
        fixed
        inset-0
        z-50
        flex
        items-center
        justify-center
        bg-black/50
        p-4
      "
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="receipt-modal-title"
        className="
          relative
          flex
          max-h-[80vh]
          w-full
          max-w-200
          flex-col
          overflow-hidden
          rounded-xl
          bg-white
          shadow-xl
        "
      >
        {/* ======================================
            HEADER
        ====================================== */}
        <div
          className="
            flex
            items-start
            justify-between
            gap-4
            border-b
            border-neutralMed
            px-custom-24
            py-custom-16
          "
        >
          <div>
            <h2
              id="receipt-modal-title"
              className="text-lg font-bold text-mainPrimary"
            >
              Credit Release Receipt
            </h2>

            <p className="mt-1 text-sm text-neutralPrimary">
              View the uploaded transaction receipt.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="
              cursor-pointer
              rounded-lg
              p-2
              text-neutralPrimary
              transition
              hover:bg-neutralLight
              hover:text-mainPrimary
            "
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* ======================================
            CONTENT
        ====================================== */}
        <div
          className="
            min-h-0
            flex-1
            overflow-y-auto
            px-custom-24
            py-custom-24
          "
        >
          {/* AGENT INFORMATION */}
          {agentName && (
            <div className="mb-4">
              <p className="text-xs font-medium text-neutralPrimary">
                Agent Name
              </p>

              <p className="mt-1 text-sm font-semibold text-mainPrimary">
                {agentName}
              </p>
            </div>
          )}

          {/* RECEIPT CONTAINER */}
          <div
            className="
              rounded-xl
              border
              border-neutralMed
              bg-white
              p-4
            "
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-mainPrimary">
                  Receipt
                </h3>

                <p className="mt-1 text-xs text-neutralPrimary">
                  Transaction receipt submitted for this credit release.
                </p>
              </div>

              {/* VIEW FULL IMAGE */}
                {receiptImgUrl && (
                <a
                    href={receiptImgUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg bg-mainPrimary px-custom-16 py-custom-8 text-sm font-semibold text-white hover:bg-lightPrimary"
                >
                    <ExternalLink className="h-4 w-4" />
                    View Full Image
                </a>
                )}
            </div>

            {/* RECEIPT IMAGE */}
            <ReceiptImage
              key={receiptImgUrl ?? "empty"}
              receiptImgUrl={receiptImgUrl}
              agentName={agentName}
            />
          </div>
        </div>

        {/* ======================================
            FOOTER
        ====================================== */}
        <div
          className="
            flex
            items-center
            justify-end
            gap-3
            border-t
            border-neutralMed
            bg-white
            px-custom-24
            py-custom-16
          "
        >
          <button
            type="button"
            onClick={onClose}
            className="
              cursor-pointer
              rounded-lg
              bg-mainPrimary
              px-custom-16
              py-custom-8
              text-sm
              font-semibold
              text-white
              transition
              hover:bg-lightPrimary
            "
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
