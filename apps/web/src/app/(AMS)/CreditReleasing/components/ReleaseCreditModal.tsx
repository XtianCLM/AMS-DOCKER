"use client";

import { useState } from "react";

import type { AgentCredit } from "@repo/shared";

import {
  X,
  Coins,
  ArrowLeft,
  CalendarDays,
  ReceiptText,
} from "lucide-react";

import QRCode from "react-qr-code";

import { useCreateCreditReleaseToken } from
  "@/hooks/creditReleasing/useCreditReleasing";

import SweetAlert from "@/components/modal/Swal";
import MainModal from "@/components/modal/mainModal";


// ==========================================
// PROPS
// ==========================================

type Props = {
  agent: AgentCredit;
  startDate: string;
  endDate: string;
  onClose: () => void;
};

// ==========================================
// DATE FORMATTER
// ==========================================

const formatDate = (value: string) => {
  return new Date(
    `${value}T00:00:00+08:00`
  ).toLocaleDateString("en-PH", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "Asia/Manila",
  });
};

// ==========================================
// COMPONENT
// ==========================================

export default function ReleaseCreditModal({
  agent,
  startDate,
  endDate,
  onClose,
}: Props) {
  // ==========================================
  // STATES
  // ==========================================

  const [showQR, setShowQR] = useState(false);

  const [releaseToken, setReleaseToken] =
    useState("");

  // ==========================================
  // MUTATION
  // ==========================================

  const {
    mutateAsync: createReleaseToken,
    isPending: creatingToken,
  } = useCreateCreditReleaseToken();

  // ==========================================
  // CREDIT CALCULATION
  // ==========================================

  const availableCredit = Number(agent.creditScore);

  const releaseAmount = Number(
    agent.releasableCredit
  );

  const transactionCount = agent.transactionCount;

  const isValidDateRange =
    Boolean(startDate) &&
    Boolean(endDate) &&
    startDate <= endDate;

  const isValidAmount =
    Number.isFinite(availableCredit) &&
    Number.isFinite(releaseAmount) &&
    releaseAmount > 0 &&
    releaseAmount <= availableCredit &&
    transactionCount > 0 &&
    isValidDateRange;

  const remainingCredit = isValidAmount
    ? Number(
        (availableCredit - releaseAmount).toFixed(2)
      )
    : availableCredit;

  // ==========================================
  // QR UPLOAD URL
  // ==========================================

  const appUrl =
    typeof window !== "undefined"
      ? window.location.origin.replace(/\/$/, "")
      : "";

  const uploadUrl =
    releaseToken && appUrl
      ? `${appUrl}/upload-releasing/${encodeURIComponent(
          releaseToken
        )}`
      : "";

  // ==========================================
  // CONFIRM RELEASE
  // ==========================================

  const handleConfirmRelease = async () => {
    if (!isValidAmount || creatingToken) {
      return;
    }

    try {
      const response = await createReleaseToken({
        agentId: agent.id,
        releasedCredit: releaseAmount,
        startDate,
        endDate,
      });

      setReleaseToken(response.data.token);
      setShowQR(true);
    } catch (error) {
      console.error(
        "Credit release token creation failed:",
        error
      );

      SweetAlert.errorAlert(
        "QR Generation Failed",
        "Unable to create credit release QR code."
      );
    }
  };

  // ==========================================
  // CLOSE MODAL
  // ==========================================

  const handleClose = () => {
    if (creatingToken) return;

    setShowQR(false);
    setReleaseToken("");

    onClose();
  };

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <MainModal
      size="lg"
      onClose={handleClose}
      disableEscClose={creatingToken}
      showCloseButton={false}
    >
      {/* ======================================
          HEADER
      ====================================== */}

      <div
        className="
          sticky
          top-0
          z-10
          shrink-0
          rounded-t-xl
          border-b
          border-neutralMed
          bg-white
          px-custom-24
          py-custom-16
          sm:px-custom-32
        "
      >
        <button
          type="button"
          onClick={handleClose}
          disabled={creatingToken}
          aria-label="Close modal"
          className="
            absolute
            right-6
            top-5
            cursor-pointer
            text-neutralPrimary
            hover:text-mainPrimary
            disabled:cursor-not-allowed
            disabled:opacity-50
          "
        >
          <X className="h-6 w-6" />
        </button>

        <div className="px-8 text-center">
          <h2
            id="release-credit-title"
            className="text-mdHeader font-bold text-mainPrimary"
          >
            {showQR
              ? "Upload Credit Release Receipt"
              : "Release Agent Credit"}
          </h2>

          <p className="mt-1 text-sm text-neutralPrimary">
            {showQR
              ? "Scan this QR code using your phone to upload the receipt."
              : "Review the unpaid commissions within the selected period."}
          </p>
        </div>
      </div>

      {/* ======================================
          MODAL CONTENT
          MainModal handles vertical scrolling
      ====================================== */}

      <div
        className="
          px-custom-24
          py-custom-24
          sm:px-custom-32
        "
      >
        {/* ==================================
            AGENT INFORMATION
        ================================== */}

        <div className="grid grid-cols-1 gap-custom-16 sm:grid-cols-2">

          {/* AGENT */}

          <div className="rounded-xl bg-neutralLight p-custom-16">
            <p className="text-xs text-neutralPrimary">
              Agent
            </p>

            <p className="text-sm font-bold text-mainPrimary">
              {agent.fullName}
            </p>

            <p className="mt-1 break-all text-xs text-neutralPrimary">
              {agent.agentCode}
            </p>
          </div>

          {/* STATUS */}

          <div className="rounded-xl bg-neutralLight p-custom-16">
            <p className="text-xs text-neutralPrimary">
              Status
            </p>

            <p className="text-sm font-bold text-mainPrimary">
              {agent.status}
            </p>

            <p className="mt-1 text-xs text-neutralPrimary">
              Level: {agent.level}
            </p>
          </div>
        </div>

        {/* ==================================
            SELECTED DATE RANGE
        ================================== */}

        <div
          className="
            mt-4
            flex
            items-center
            gap-3
            rounded-xl
            border
            border-neutralMed
            p-custom-16
          "
        >
          <div
            className="
              flex
              h-10
              w-10
              shrink-0
              items-center
              justify-center
              rounded-lg
              bg-neutralLight
            "
          >
            <CalendarDays
              className="h-5 w-5 text-mainPrimary"
            />
          </div>

          <div>
            <p className="text-xs text-neutralPrimary">
              Selected Commission Period
            </p>

            <p className="mt-1 text-sm font-semibold text-mainPrimary">
              {formatDate(startDate)} —{" "}
              {formatDate(endDate)}
            </p>
          </div>
        </div>

        {!showQR ? (
          <>
            {/* ==============================
                RELEASABLE CREDIT
            ============================== */}

            <div
              className="
                flex
                flex-col
                items-center
                justify-center
                gap-custom-16
                py-custom-24
              "
            >
              <div
                className="
                  flex
                  w-full
                  max-w-80
                  flex-col
                  items-center
                  justify-center
                  gap-4
                  rounded-xl
                  border
                  border-neutralMed
                  bg-white
                  p-custom-16
                  shadow-sm
                "
              >
                <div
                  className="
                    flex
                    h-8
                    w-8
                    items-center
                    justify-center
                    rounded-full
                    bg-neutralLight
                  "
                >
                  <Coins className="h-8 w-8 text-mainPrimary" />
                </div>

                <p className="text-sm font-semibold text-neutralPrimary">
                  Releasable Credit
                </p>

                <p className="text-4xl font-bold text-mainPrimary">
                  {releaseAmount.toLocaleString("en-PH")}
                </p>

                <div
                  className="
                    flex
                    items-center
                    gap-2
                    rounded-lg
                    bg-neutralLight
                    px-3
                    py-2
                  "
                >
                  <ReceiptText
                    className="h-4 w-4 text-neutralPrimary"
                  />

                  <span className="text-xs text-neutralPrimary">
                    {transactionCount} unpaid transaction(s)
                  </span>
                </div>
              </div>
            </div>

            {/* ==============================
                RELEASE SUMMARY
            ============================== */}

            <div className="space-y-4 rounded-xl bg-neutralLight p-4">
              <h3 className="text-sm font-bold text-mainPrimary">
                Release Summary
              </h3>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

                {/* OVERALL CREDIT */}

                <div className="rounded-lg bg-white p-4 text-center">
                  <p className="text-xs text-neutralPrimary">
                    Overall Credit Balance
                  </p>

                  <p className="mt-2 text-xl font-bold text-mainPrimary">
                    {availableCredit.toLocaleString("en-PH")}
                  </p>
                </div>

                {/* UNPAID TRANSACTIONS */}

                <div className="rounded-lg bg-white p-4 text-center">
                  <p className="text-xs text-neutralPrimary">
                    Unpaid Transactions
                  </p>

                  <p className="mt-2 text-xl font-bold text-mainPrimary">
                    {transactionCount}
                  </p>
                </div>

                {/* CREDITS TO RELEASE */}

                <div className="rounded-lg bg-white p-4 text-center">
                  <p className="text-xs text-neutralPrimary">
                    Credits to Release
                  </p>

                  <p className="mt-2 text-xl font-bold text-mainPrimary">
                    {releaseAmount.toLocaleString("en-PH")}
                  </p>
                </div>
              </div>

              {/* REMAINING CREDIT */}

              <div
                className="
                  flex
                  items-center
                  justify-between
                  gap-4
                  border-t
                  border-neutralMed
                  pt-3
                "
              >
                <span className="text-sm text-neutralPrimary">
                  Remaining Credit After Release
                </span>

                <span className="text-lg font-bold text-mainPrimary">
                  {isValidAmount
                    ? remainingCredit.toLocaleString("en-PH")
                    : "—"}
                </span>
              </div>
            </div>

            {/* ==============================
                RELEASE INFORMATION
            ============================== */}

            <div
              className="
                mt-4
                rounded-lg
                border
                border-neutralMed
                px-4
                py-3
              "
            >
              <p className="text-xs leading-relaxed text-neutralPrimary">
                All unpaid downline commissions within
                the selected date range will be included
                in this release. The release amount
                cannot be modified.
              </p>
            </div>

            {/* ==============================
                INVALID CREDIT WARNING
            ============================== */}

            {!isValidAmount && (
              <div className="mt-4 rounded-lg bg-red-50 p-3">
                <p className="text-xs font-medium text-negative">
                  The selected commissions cannot be
                  released. Please verify the available
                  credit balance and transaction details.
                </p>
              </div>
            )}

            {/* ==============================
                CONFIRM AND CLOSE BUTTONS
            ============================== */}

            <div className="mt-6 flex flex-col gap-custom-8">
              <button
                type="button"
                onClick={handleConfirmRelease}
                disabled={!isValidAmount || creatingToken}
                className="
                  w-full
                  cursor-pointer
                  rounded-xl
                  bg-mainPrimary
                  px-custom-16
                  py-custom-16
                  text-sm
                  font-semibold
                  text-white
                  transition
                  hover:bg-lightPrimary
                  disabled:cursor-not-allowed
                  disabled:opacity-50
                "
              >
                {creatingToken
                  ? "Generating QR Code..."
                  : "Confirm Release"}
              </button>

              <button
                type="button"
                onClick={handleClose}
                disabled={creatingToken}
                className="
                  w-full
                  cursor-pointer
                  rounded-xl
                  bg-neutralMed
                  px-custom-16
                  py-custom-16
                  text-sm
                  font-semibold
                  text-neutralPrimary
                  hover:opacity-80
                  disabled:cursor-not-allowed
                  disabled:opacity-50
                "
              >
                Close
              </button>
            </div>
          </>
        ) : (
          <>
            {/* ==============================
                QR CODE
            ============================== */}

            <div
              className="
                flex
                flex-col
                items-center
                justify-center
                gap-custom-16
                py-custom-24
              "
            >
              <div
                className="
                  flex
                  w-full
                  max-w-75
                  items-center
                  justify-center
                  rounded-xl
                  border
                  border-neutralMed
                  bg-white
                  p-custom-24
                  shadow-sm
                "
              >
                {uploadUrl && (
                  <QRCode
                    value={uploadUrl}
                    size={250}
                    level="M"
                    bgColor="#FFFFFF"
                    fgColor="#000000"
                    style={{
                      width: "100%",
                      height: "auto",
                      maxWidth: "250px",
                    }}
                  />
                )}
              </div>

              {/* QR INFORMATION */}

              <div className="text-center">
                <p className="text-sm font-bold text-mainPrimary">
                  Scan to upload credit release receipt
                </p>

                <p className="mt-2 text-sm text-neutralPrimary">
                  Credits to Release
                </p>

                <p className="text-2xl font-bold text-mainPrimary">
                  {releaseAmount.toLocaleString("en-PH")}
                </p>

                <p className="mt-2 text-xs text-neutralPrimary">
                  {transactionCount} commission transaction(s)
                </p>

                <p className="mt-2 text-xs text-neutralPrimary">
                  Agent ID
                </p>

                <p className="break-all text-xs font-semibold text-neutralPrimary">
                  {agent.id}
                </p>
              </div>

              {/* OPEN UPLOAD PAGE */}

              {uploadUrl && (
                <a
                  href={uploadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="
                    text-sm
                    font-semibold
                    text-mainPrimary
                    underline
                  "
                >
                  Open Upload Page
                </a>
              )}
            </div>

            {/* ==============================
                BACK AND CLOSE BUTTONS
            ============================== */}

            <div className="flex flex-col gap-custom-8">
              <button
                type="button"
                onClick={() => setShowQR(false)}
                className="
                  flex
                  w-full
                  cursor-pointer
                  items-center
                  justify-center
                  gap-2
                  rounded-xl
                  bg-mainPrimary
                  px-custom-16
                  py-custom-16
                  text-sm
                  font-semibold
                  text-white
                  hover:bg-lightPrimary
                "
              >
                <ArrowLeft className="h-4 w-4" />

                Back
              </button>

              <button
                type="button"
                onClick={handleClose}
                className="
                  w-full
                  cursor-pointer
                  rounded-xl
                  bg-neutralMed
                  px-custom-16
                  py-custom-16
                  text-sm
                  font-semibold
                  text-neutralPrimary
                  hover:opacity-80
                "
              >
                Close
              </button>
            </div>
          </>
        )}
      </div>
    </MainModal>
  );
}