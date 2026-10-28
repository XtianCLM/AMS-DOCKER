
"use client";

import { useState } from "react";
import type { AgentCredit } from "@repo/shared";
import { X, Coins, ArrowLeft } from "lucide-react";
import QRCode from "react-qr-code";
import { useCreateCreditReleaseToken } from
  "@/hooks/creditReleasing/useCreditReleasing";
import SweetAlert from "@/components/modal/Swal";

type Props = {
  agent: AgentCredit | null;
  onClose: () => void;
};

type ReleaseMode = "MAX" | "CUSTOM";

export default function ReleaseCreditModal({
  agent,
  onClose,
}: Props) {
  const [showQR, setShowQR] = useState(false);
  const [releaseMode, setReleaseMode] =
    useState<ReleaseMode>("MAX");
  const [customAmount, setCustomAmount] = useState("");

  const [releaseToken, setReleaseToken] = useState("");

  const {
    mutateAsync: createReleaseToken,
    isPending: creatingToken,
  } = useCreateCreditReleaseToken();

  if (!agent) return null;

  const availableCredit = agent.creditScore;

  const releaseAmount =
    releaseMode === "MAX"
      ? availableCredit
      : Number(customAmount);

  const isValidAmount =
    Number.isFinite(releaseAmount) &&
    Number.isInteger(releaseAmount) &&
    releaseAmount > 0 &&
    releaseAmount <= availableCredit &&
    (releaseMode === "MAX" || customAmount.trim() !== "");

  const remainingCredit = isValidAmount
    ? availableCredit - releaseAmount
    : availableCredit;



  const appUrl = (
    window.location.origin
  ).replace(/\/$/, "");

  const uploadUrl = releaseToken
    ? `${appUrl}/upload-releasing/${encodeURIComponent(releaseToken)}`
    : "";

  const handleConfirmRelease = async () => {
    if (!agent || !isValidAmount || creatingToken) return;

    try {
      const response = await createReleaseToken({
        agentId: agent.id,
        releasedCredit: releaseAmount,
      });

      setReleaseToken(response.data.token);
      setShowQR(true);
    } catch (error) {
      console.error(error);

      SweetAlert.errorAlert(
        "QR Generation Failed",
        "Unable to create credit release QR code."
      );
    }
  };
    

  const handleClose = () => {
    setShowQR(false);
    setReleaseMode("MAX");
    setCustomAmount("");
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={handleClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="release-credit-title"
        onClick={(event) => event.stopPropagation()}
        className="relative flex max-h-[80vh] w-full max-w-200 flex-col overflow-hidden rounded-xl bg-white shadow-xl"
      >
        {/* HEADER */}
        <div className="relative z-10 shrink-0 border-b border-neutralMed bg-white px-custom-24 py-custom-16 sm:px-custom-32">
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close modal"
            className="absolute right-6 top-5 cursor-pointer text-neutralPrimary hover:text-mainPrimary"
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
                : "Select how many credits to release."}
            </p>
          </div>
        </div>

        {/* SCROLLABLE BODY */}
        <div className="min-h-0 flex-1 overflow-y-auto px-custom-24 py-custom-24 sm:px-custom-32">
          {/* AGENT INFORMATION */}
          <div className="grid grid-cols-1 gap-custom-16 sm:grid-cols-2">
            <div className="rounded-xl bg-neutralLight p-custom-16">
              <p className="text-xs text-neutralPrimary">
                Agent
              </p>
              <p className="text-sm font-bold text-mainPrimary">
                {agent.fullName}
              </p>
            </div>

            <div className="rounded-xl bg-neutralLight p-custom-16">
              <p className="text-xs text-neutralPrimary">
                Status
              </p>
              <p className="text-sm font-bold text-mainPrimary">
                {agent.status}
              </p>
            </div>
          </div>

          {!showQR ? (
            <>
              {/* AVAILABLE CREDIT */}
              <div className="flex flex-col items-center justify-center gap-custom-16 py-custom-24">
                <div className="flex h-56 w-64 max-w-full flex-col items-center justify-center gap-4 rounded-xl border border-neutralMed bg-white p-custom-24 shadow-sm">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-neutralLight">
                    <Coins className="h-8 w-8 text-mainPrimary" />
                  </div>

                  <p className="text-sm font-semibold text-neutralPrimary">
                    Available Credit Score
                  </p>

                  <p className="text-4xl font-bold text-mainPrimary">
                    {availableCredit.toLocaleString("en-PH")}
                  </p>
                </div>
              </div>

              {/* RELEASE OPTIONS */}
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-mainPrimary">
                  Release Amount
                </h3>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setReleaseMode("MAX")}
                    className={`cursor-pointer rounded-xl border-2 p-4 text-left transition ${
                      releaseMode === "MAX"
                        ? "border-mainPrimary bg-neutralLight"
                        : "border-neutralMed hover:bg-neutralLight"
                    }`}
                  >
                    <p className="text-sm font-bold text-mainPrimary">
                      Maximum Credit
                    </p>

                    <p className="mt-1 text-xs text-neutralPrimary">
                      Release all available credits
                    </p>

                    <p className="mt-2 text-lg font-bold text-mainPrimary">
                      {availableCredit.toLocaleString("en-PH")}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setReleaseMode("CUSTOM")}
                    className={`cursor-pointer rounded-xl border-2 p-4 text-left transition ${
                      releaseMode === "CUSTOM"
                        ? "border-mainPrimary bg-neutralLight"
                        : "border-neutralMed hover:bg-neutralLight"
                    }`}
                  >
                    <p className="text-sm font-bold text-mainPrimary">
                      Custom Amount
                    </p>

                    <p className="mt-1 text-xs text-neutralPrimary">
                      Enter a specific credit amount
                    </p>
                  </button>
                </div>

                {/* CUSTOM AMOUNT INPUT */}
                {releaseMode === "CUSTOM" && (
                  <div>
                    <label
                      htmlFor="releaseAmount"
                      className="mb-2 block text-sm font-semibold text-mainPrimary"
                    >
                      Credits to Release
                    </label>

                    <input
                      id="releaseAmount"
                      type="number"
                      min={1}
                      max={availableCredit}
                      step={1}
                      value={customAmount}
                      onChange={(event) =>
                        setCustomAmount(event.target.value)
                      }
                      placeholder="Enter credit amount"
                      className="w-full rounded-xl border border-neutralMed px-4 py-3 text-sm text-mainPrimary outline-none focus:border-mainPrimary"
                    />

                    {customAmount.trim() !== "" &&
                      !isValidAmount && (
                        <p className="mt-2 text-xs text-red-600">
                          Enter a whole number between 1 and{" "}
                          {availableCredit.toLocaleString("en-PH")}.
                        </p>
                      )}
                  </div>
                )}

                {/* RELEASE SUMMARY */}
                <div className="space-y-3 rounded-xl bg-neutralLight p-4">
                  <h3 className="text-sm font-bold text-mainPrimary">
                    Release Summary
                  </h3>

                  <div className="flex justify-between text-sm">
                    <span className="text-neutralPrimary">
                      Available Credit
                    </span>

                    <span className="font-semibold text-mainPrimary">
                      {availableCredit.toLocaleString("en-PH")}
                    </span>
                  </div>

                  <div className="flex justify-between text-sm">
                    <span className="text-neutralPrimary">
                      Credits to Release
                    </span>

                    <span className="font-bold text-mainPrimary">
                      {isValidAmount
                        ? releaseAmount.toLocaleString("en-PH")
                        : "—"}
                    </span>
                  </div>

                  <div className="border-t border-neutralMed pt-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-neutralPrimary">
                        Remaining Credit
                      </span>

                      <span className="font-bold text-mainPrimary">
                        {remainingCredit.toLocaleString("en-PH")}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* CONFIRM BUTTON */}
              <div className="mt-6 flex flex-col gap-custom-8">
                <button
                  type="button"
                  onClick={handleConfirmRelease}
                  disabled={!isValidAmount}
                  className="w-full cursor-pointer rounded-xl bg-mainPrimary px-custom-16 py-custom-16 text-sm font-semibold text-white transition hover:bg-lightPrimary disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Confirm Release
                </button>

                <button
                  type="button"
                  onClick={handleClose}
                  className="w-full cursor-pointer rounded-xl bg-neutralMed px-custom-16 py-custom-16 text-sm font-semibold text-neutralPrimary hover:opacity-80"
                >
                  Close
                </button>
              </div>
            </>
          ) : (
            <>
              {/* QR CODE */}
              <div className="flex flex-col items-center justify-center gap-custom-16 py-custom-24">
                <div className="flex w-full max-w-75 items-center justify-center rounded-xl border border-neutralMed bg-white p-custom-24 shadow-sm">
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
                </div>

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
                    Agent ID
                  </p>

                  <p className="break-all text-xs font-semibold text-neutralPrimary">
                    {agent.id}
                  </p>
                </div>

                <a
                  href={uploadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-semibold text-mainPrimary underline"
                >
                  Open Upload Page
                </a>
              </div>

              {/* BACK AND CLOSE */}
              <div className="flex flex-col gap-custom-8">
                <button
                  type="button"
                  onClick={() => setShowQR(false)}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-mainPrimary px-custom-16 py-custom-16 text-sm font-semibold text-white hover:bg-lightPrimary"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </button>

                <button
                  type="button"
                  onClick={handleClose}
                  className="w-full cursor-pointer rounded-xl bg-neutralMed px-custom-16 py-custom-16 text-sm font-semibold text-neutralPrimary hover:opacity-80"
                >
                  Close
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
