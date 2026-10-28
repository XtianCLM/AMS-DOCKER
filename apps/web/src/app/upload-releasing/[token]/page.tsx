
"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Image from "next/image";
import axios from "axios";

import {
  CheckCircle2,
  ImagePlus,
  Loader2,
  AlertCircle,
} from "lucide-react";

import SweetAlert from "@/components/modal/Swal";

import {
  useCreditReleaseToken,
  useUploadCreditReleaseReceipt,
} from "@/hooks/creditReleasing/useCreditReleasing";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_FILE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

export default function UploadCreditReceiptPage() {
  // ==========================================
  // ROUTE TOKEN
  // ==========================================

  const params = useParams<{ token: string }>();
  const token = params.token;

  // ==========================================
  // REFS AND STATES
  // ==========================================

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [receipt, setReceipt] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploaded, setUploaded] = useState(false);
  const [completedAmount, setCompletedAmount] = useState<number | null>(
    null
  );

  // ==========================================
  // GET AUTHORIZED RELEASE INFORMATION
  // ==========================================

  const {
    data: releaseInfo,
    isLoading: loadingRelease,
    isError: releaseError,
  } = useCreditReleaseToken(token);

  const agentName = releaseInfo?.data.agentName ?? "";

  const releasedCredit =
    releaseInfo?.data.releasedCredit ?? 0;

  const isValidAmount =
    Number.isSafeInteger(releasedCredit) &&
    releasedCredit > 0;

  // ==========================================
  // UPLOAD HOOK
  // ==========================================

  const {
    mutateAsync: uploadReceipt,
    isPending: uploading,
  } = useUploadCreditReleaseReceipt();

  // ==========================================
  // CLEANUP PREVIEW
  // ==========================================

  useEffect(() => {
    return () => {
      if (preview) {
        URL.revokeObjectURL(preview);
      }
    };
  }, [preview]);

  // ==========================================
  // HANDLE FILE SELECTION
  // ==========================================

  const handleFileChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];

    if (!file || uploading || uploaded) return;

    if (!ALLOWED_FILE_TYPES.includes(file.type)) {
      SweetAlert.errorAlert(
        "Invalid File",
        "Only JPG, PNG, and WEBP images are allowed."
      );

      event.target.value = "";
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      SweetAlert.errorAlert(
        "File Too Large",
        "Maximum image size is 5MB."
      );

      event.target.value = "";
      return;
    }

    setReceipt(file);
    setPreview(URL.createObjectURL(file));
  };

  // ==========================================
  // REMOVE RECEIPT
  // ==========================================

  const handleRemoveReceipt = () => {
    if (uploading || uploaded) return;

    setReceipt(null);
    setPreview(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // ==========================================
  // UPLOAD RECEIPT
  // ==========================================

  const handleUpload = async () => {
    if (
      !receipt ||
      !token ||
      !isValidAmount ||
      loadingRelease ||
      releaseError ||
      uploading ||
      uploaded
    ) {
      return;
    }

    try {
      const response = await uploadReceipt({
        token,
        receipt,
      });

      if (!response.success) {
        throw new Error(
          response.message || "Receipt upload failed."
        );
      }

      // Store the confirmed amount from the backend.
      setCompletedAmount(response.data.releasedCredit);

      setUploaded(true);
      setReceipt(null);
      setPreview(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      SweetAlert.successAlert(
        "Release Successful",
        `${response.data.releasedCredit.toLocaleString(
          "en-PH"
        )} credits released successfully. Remaining balance: ${response.data.remainingCredit.toLocaleString(
          "en-PH"
        )}.`
      );
    } catch (error) {
      console.error(
        "Credit receipt upload failed:",
        error
      );

      let message =
        "Failed to upload credit release receipt.";

      if (axios.isAxiosError(error)) {
        message =
          error.response?.data?.message ||
          error.message ||
          message;
      } else if (error instanceof Error) {
        message = error.message;
      }

      SweetAlert.errorAlert(
        "Upload Failed",
        message
      );
    }
  };

  // ==========================================
  // LOADING STATE
  // ==========================================

  if (loadingRelease) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-neutralLight p-4">
        <div className="flex w-full max-w-md flex-col items-center gap-4 rounded-2xl bg-white p-8 shadow">
          <Loader2 className="h-10 w-10 animate-spin text-mainPrimary" />

          <p className="text-sm text-neutralPrimary">
            Verifying credit release QR code...
          </p>
        </div>
      </div>
    );
  }

  // ==========================================
  // INVALID OR EXPIRED TOKEN
  // ==========================================

  if (!uploaded && (releaseError || !releaseInfo || !isValidAmount)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-neutralLight p-4">
        <div className="flex w-full max-w-md flex-col items-center gap-4 rounded-2xl bg-white p-8 text-center shadow">
          <AlertCircle className="h-14 w-14 text-red-600" />

          <h1 className="text-xl font-bold text-mainPrimary">
            Invalid or Expired QR Code
          </h1>

          <p className="text-sm text-neutralPrimary">
            This credit release QR code is invalid,
            expired, or has already been used.
            Please request a new QR code from the admin.
          </p>
        </div>
      </div>
    );
  }

  // ==========================================
  // MAIN PAGE
  // ==========================================

  return (
    <div className="flex min-h-screen items-center justify-center bg-neutralLight p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow">
        {/* HEADER */}
        <h1 className="text-xl font-bold text-mainPrimary">
          Upload Credit Release Receipt
        </h1>

        <p className="mt-1 text-sm text-neutralPrimary">
          Upload the transaction receipt for this
          agent&apos;s credit release.
        </p>

        {/* AGENT INFORMATION */}
        <div className="mt-6 rounded-xl bg-neutralLight p-4">
          <p className="text-xs text-neutralPrimary">
            Agent Name
          </p>

          <p className="font-semibold text-mainPrimary">
            {agentName}
          </p>
        </div>

        {/* RELEASE AMOUNT */}
        <div className="mt-4 rounded-xl bg-neutralLight p-4">
          <p className="text-xs text-neutralPrimary">
            Credits to Release
          </p>

          <p className="mt-1 text-2xl font-bold text-mainPrimary">
            {(
              completedAmount ?? releasedCredit
            ).toLocaleString("en-PH")}
          </p>
        </div>

        {uploaded ? (
          /* SUCCESS STATE */
          <div className="mt-6 flex flex-col items-center gap-4 rounded-xl border border-green-200 bg-green-50 p-6 text-center">
            <CheckCircle2 className="h-14 w-14 text-green-600" />

            <h2 className="text-lg font-bold text-green-700">
              Receipt Uploaded Successfully
            </h2>

            <p className="text-sm text-green-700">
              Your credit release receipt has been
              submitted successfully.
              You may now close this page.
            </p>

            <div className="w-full rounded-xl bg-white p-4">
              <p className="text-xs text-neutralPrimary">
                Released Credits
              </p>

              <p className="text-xl font-bold text-mainPrimary">
                {(
                  completedAmount ?? releasedCredit
                ).toLocaleString("en-PH")}
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* FILE INPUT */}
            <label
              className={`mt-6 flex min-h-36 flex-col items-center justify-center rounded-xl border-2 border-dashed border-neutralMed p-6 text-center transition ${
                uploading
                  ? "cursor-not-allowed opacity-60"
                  : "cursor-pointer hover:bg-neutralLight"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                capture="environment"
                className="hidden"
                onChange={handleFileChange}
                disabled={uploading}
              />

              <ImagePlus className="mb-3 h-9 w-9 text-mainPrimary" />

              <span className="text-sm font-semibold text-mainPrimary">
                Take or select receipt photo
              </span>

              <span className="mt-2 text-xs text-neutralPrimary">
                JPG, PNG, or WEBP. Maximum 5MB.
              </span>
            </label>

            {/* IMAGE PREVIEW */}
            {preview && (
              <div className="mt-4 overflow-hidden rounded-xl border border-neutralMed bg-neutralLight p-3">
                <Image
                  src={preview}
                  alt="Credit release receipt preview"
                  width={900}
                  height={1200}
                  unoptimized
                  className="h-auto max-h-80 w-full rounded-lg object-contain"
                />

                <div className="mt-3 flex items-center justify-between gap-3">
                  <p className="min-w-0 truncate text-xs text-neutralPrimary">
                    {receipt?.name}
                  </p>

                  <button
                    type="button"
                    onClick={handleRemoveReceipt}
                    disabled={uploading}
                    className="shrink-0 cursor-pointer text-sm font-semibold text-red-600 hover:underline disabled:opacity-50"
                  >
                    Remove
                  </button>
                </div>
              </div>
            )}

            {/* UPLOAD BUTTON */}
            <button
              type="button"
              disabled={!receipt || uploading}
              onClick={handleUpload}
              className="mt-6 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-mainPrimary py-4 font-bold text-white transition hover:bg-lightPrimary disabled:cursor-not-allowed disabled:opacity-50"
            >
              {uploading ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Uploading...
                </>
              ) : (
                "Upload Credit Receipt"
              )}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
