"use client";

import { useRef } from "react";

import {
  ReceiptText,
  RefreshCw,
  Printer,
} from "lucide-react";

import { useReactToPrint } from "react-to-print";

import { useReleasedCreditLedger } from
  "@/hooks/creditReleasing/useCreditReleasing";

// ==========================================
// PROPS
// ==========================================

type Props = {
  releaseId: string;
};

// ==========================================
// FORMATTERS
// ==========================================

function formatCredit(value: number) {
  return new Intl.NumberFormat("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

function formatDate(value: string | null) {
  if (!value) return "—";

  return new Intl.DateTimeFormat("en-PH", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function formatDateOnly(value: string | null) {
  if (!value) return "—";

  return new Intl.DateTimeFormat("en-PH", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "short",
    day: "2-digit",
  }).format(new Date(value));
}

// ==========================================
// COMPONENT
// ==========================================

export default function ReleasedCreditLedgerTable({
  releaseId,
}: Props) {
  // ==========================================
  // PRINT REFERENCE
  // ==========================================

  const printRef = useRef<HTMLDivElement>(null);

  // ==========================================
  // QUERY
  // ==========================================

  const {
    data,
    isLoading,
    isError,
    isFetching,
    refetch,
  } = useReleasedCreditLedger(releaseId);

  const ledger = data?.data;

  const transactions = ledger?.transactions ?? [];

  // ==========================================
  // PRINT HANDLER
  // ==========================================

  const handlePrint = useReactToPrint({
  contentRef: printRef,

  documentTitle: `Credit-Ledger-${releaseId}`,

  ignoreGlobalStyles: true,

  pageStyle: `
    @page {
      size: A4 landscape;
      margin: 12mm;
    }

    html,
    body {
      width: 100% !important;
      height: auto !important;
      margin: 0 !important;
      padding: 0 !important;
      overflow: visible !important;
      background: #ffffff !important;
      color: #000000 !important;
      font-family: Arial, sans-serif;
    }

    .ledger-print-content {
      display: block !important;
      visibility: visible !important;
      position: static !important;
      width: 100% !important;
      height: auto !important;
      max-height: none !important;
      overflow: visible !important;
      margin: 0 !important;
      padding: 0 !important;
      font-size: 11px;
    }

    .ledger-print-content * {
      visibility: visible !important;
      box-sizing: border-box;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    .print-only {
      display: block !important;
    }

    .no-print {
      display: none !important;
    }

    .print-scroll {
      display: block !important;
      overflow: visible !important;
      height: auto !important;
      max-height: none !important;
      margin-top: 16px;
    }

    h1 {
      margin: 0;
      font-size: 20px;
      text-align: center;
    }

    h2 {
      margin: 8px 0;
      font-size: 16px;
      text-align: center;
    }

    p {
      margin: 4px 0;
    }

    .print-report-header {
      padding-bottom: 16px;
      border-bottom: 2px solid #000000;
      text-align: center;
    }

    .print-report-info {
      display: grid !important;
      grid-template-columns: repeat(2, 1fr);
      gap: 12px 24px;
      margin: 16px 0;
    }

    .print-summary {
      display: grid !important;
      grid-template-columns: repeat(3, 1fr);
      gap: 12px;
      margin: 16px 0;
    }

    .print-summary > div {
      padding: 12px;
      border: 1px solid #cccccc;
      background: #f5f5f5;
    }

    .print-summary > div > p:last-child {
      font-size: 15px;
      font-weight: bold;
    }

    table {
      width: 100% !important;
      min-width: 0 !important;
      border-collapse: collapse !important;
      table-layout: auto !important;
      font-size: 11px;
    }

    th,
    td {
      padding: 8px;
      border: 1px solid #bdbdbd;
      text-align: left;
      vertical-align: middle;
      white-space: normal !important;
      overflow-wrap: anywhere;
    }

    th {
      background: #eeeeee;
      font-weight: bold;
    }

    thead {
      display: table-header-group !important;
    }

    tfoot {
      display: table-row-group !important;
      font-weight: bold;
      background: #eeeeee;
    }

    tr {
      break-inside: avoid;
      page-break-inside: avoid;
    }

    .text-right {
      text-align: right !important;
    }

    .text-center {
      text-align: center !important;
    }

    .font-bold,
    .font-semibold {
      font-weight: bold;
    }

    .print-avoid-break {
      break-inside: avoid;
      page-break-inside: avoid;
    }

    .print-signatures {
      display: grid !important;
      grid-template-columns: repeat(2, 1fr);
      gap: 80px;
      margin-top: 60px;
      text-align: center;
    }

    .print-signatures > div {
      border-top: 1px solid #000000;
      padding-top: 8px;
    }

    .print-report-footer {
      margin-top: 24px;
      padding-top: 12px;
      border-top: 1px solid #cccccc;
      text-align: center;
      font-size: 10px;
      color: #666666;
    }
  `,
});

  // ==========================================
  // LOADING STATE
  // ==========================================

  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-3 py-8">
        <RefreshCw className="h-4 w-4 animate-spin text-mainPrimary" />

        <p className="text-sm text-neutralPrimary">
          Loading commission transactions...
        </p>
      </div>
    );
  }

  // ==========================================
  // ERROR STATE
  // ==========================================

  if (isError || !ledger) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-8">
        <p className="text-sm text-negative">
          Unable to load credit release ledger.
        </p>

        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          className="
            cursor-pointer
            rounded-lg
            border
            border-neutralMed
            bg-white
            px-4
            py-2
            text-xs
            font-semibold
            text-mainPrimary
            hover:bg-neutralLight
            disabled:opacity-50
          "
        >
          Try Again
        </button>
      </div>
    );
  }

  // ==========================================
  // SUMMARY
  // ==========================================

  const paidTransactionCount =
    transactions.filter(
      (transaction) =>
        transaction.paymentStatus === "PAID"
    ).length;

  // Stored endDate is exclusive.
  // Subtract one millisecond to display the
  // actual last day of the commission period.

  const displayEndDate = ledger.endDate
    ? new Date(
        new Date(ledger.endDate).getTime() - 1
      ).toISOString()
    : null;

  const hasAmountMismatch =
    Math.round(
      ledger.summary.totalCommission * 100
    ) !==
    Math.round(
      ledger.releasedCredit * 100
    );

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div
      className="
        space-y-4
        rounded-xl
        border
        border-neutralMed
        bg-white
        p-custom-24
      "
    >
      {/* ======================================
          SCREEN HEADER
      ====================================== */}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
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
            <ReceiptText className="h-5 w-5 text-mainPrimary" />
          </div>

          <div>
            <h3 className="text-sm font-bold text-mainPrimary">
              Released Commission Ledger
            </h3>

            <p className="mt-1 text-xs text-neutralPrimary">
              Commission transactions included in
              this credit release.
            </p>
          </div>
        </div>

        {/* ==================================
            HEADER ACTIONS
        ================================== */}

        <div className="flex flex-wrap items-center gap-3">
          <span
            className="
              rounded-lg
              bg-neutralLight
              px-3
              py-2
              text-xs
              font-semibold
              text-mainPrimary
            "
          >
            {ledger.summary.transactionCount} transaction(s)
          </span>

          {/* PRINT BUTTON */}

          <button
            type="button"
            onClick={() => handlePrint()}
            disabled={isFetching}
            className="
              inline-flex
              cursor-pointer
              items-center
              justify-center
              gap-2
              rounded-lg
              bg-mainPrimary
              px-custom-16
              py-custom-8
              text-xs
              font-semibold
              text-white
              transition
              hover:bg-lightPrimary
              disabled:cursor-not-allowed
              disabled:opacity-50
            "
          >
            <Printer className="h-4 w-4" />

            Print Ledger
          </button>
        </div>
      </div>

      {/* ======================================
          PRINTABLE CONTENT
      ====================================== */}

      <div
        ref={printRef}
        className="ledger-print-content space-y-4"
      >
        {/* ==================================
            PRINT HEADER
            Only visible when printing
        ================================== */}

        <div className="print-only print-avoid-break hidden">
          <div className="border-b-2 border-black pb-4 text-center">
            <h1 className="text-xl font-bold">
              AGENT MANAGEMENT SYSTEM
            </h1>

            <h2 className="mt-2 text-lg font-semibold">
              Released Commission Ledger
            </h2>

            <p className="mt-1 text-xs">
              Agent Credit Release Report
            </p>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-x-8 gap-y-3 text-xs">
            <div>
              <span className="font-semibold">
                Agent Name:
              </span>{" "}

              {ledger.agentName}
            </div>

            <div>
              <span className="font-semibold">
                Date Released:
              </span>{" "}

              {formatDate(ledger.createdAt)}
            </div>

            <div className="break-all">
              <span className="font-semibold">
                Release Reference:
              </span>{" "}

              {ledger.id}
            </div>

            <div>
              <span className="font-semibold">
                Commission Period:
              </span>{" "}

              {formatDateOnly(ledger.startDate)}
              {" — "}
              {formatDateOnly(displayEndDate)}
            </div>

            <div className="break-all">
              <span className="font-semibold">
                Agent ID:
              </span>{" "}

              {ledger.agentId}
            </div>
          </div>
        </div>

        {/* ==================================
            SUMMARY CARDS
        ================================== */}

        <div className="print-avoid-break grid grid-cols-1 gap-3 sm:grid-cols-3">
          {/* AGENT */}

          <div className="rounded-lg bg-neutralLight p-4">
            <p className="text-xs text-neutralPrimary">
              Agent
            </p>

            <p className="mt-1 text-sm font-bold text-mainPrimary">
              {ledger.agentName}
            </p>
          </div>

          {/* PAID TRANSACTIONS */}

          <div className="rounded-lg bg-neutralLight p-4">
            <p className="text-xs text-neutralPrimary">
              Paid Transactions
            </p>

            <p className="mt-1 text-lg font-bold text-mainPrimary">
              {paidTransactionCount}
            </p>
          </div>

          {/* RELEASED CREDIT */}

          <div className="rounded-lg bg-neutralLight p-4">
            <p className="text-xs text-neutralPrimary">
              Released Credit
            </p>

            <p className="mt-1 text-lg font-bold text-mainPrimary">
              {formatCredit(ledger.releasedCredit)}
            </p>
          </div>
        </div>

        {/* ==================================
            COMMISSION TRANSACTION TABLE
        ================================== */}

        <div className="print-scroll overflow-hidden rounded-lg border border-neutralMed">
          <div className="print-scroll w-full overflow-x-auto">
            <table className="w-full min-w-237.5 text-xs">
              <thead className="bg-neutralLight">
                <tr className="text-left text-neutralPrimary">
                  <th className="whitespace-nowrap px-4 py-3 font-semibold">
                    Transaction Date
                  </th>

                  <th className="px-4 py-3 font-semibold">
                    Source Agent
                  </th>

                  <th className="px-4 py-3 font-semibold">
                    Commission Type
                  </th>

                  <th className="whitespace-nowrap px-4 py-3 text-right font-semibold">
                    Sale Amount
                  </th>

                  <th className="whitespace-nowrap px-4 py-3 text-right font-semibold">
                    Commission
                  </th>

                  <th className="px-4 py-3 text-center font-semibold">
                    Status
                  </th>

                  <th className="whitespace-nowrap px-4 py-3 font-semibold">
                    Paid At
                  </th>
                </tr>
              </thead>

              <tbody>
                {transactions.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="
                        px-4
                        py-10
                        text-center
                        text-neutralPrimary
                      "
                    >
                      No commission transactions are
                      linked to this credit release.
                    </td>
                  </tr>
                ) : (
                  transactions.map((transaction) => (
                    <tr
                      key={transaction.id}
                      className="
                        border-t
                        border-neutralMed
                        transition
                        hover:bg-neutralLight/50
                      "
                    >
                      {/* TRANSACTION DATE */}

                      <td className="whitespace-nowrap px-4 py-3 text-mainPrimary">
                        {formatDate(
                          transaction.createdAt
                        )}
                      </td>

                      {/* SOURCE AGENT */}

                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-1">
                          <span className="font-semibold text-mainPrimary">
                            {
                              transaction.sourceAgent
                                .fullName
                            }
                          </span>

                          <span className="text-neutralPrimary">
                            {
                              transaction.sourceAgent
                                .agentCode
                            }
                          </span>
                        </div>
                      </td>

                      {/* COMMISSION TYPE */}

                      <td className="px-4 py-3">
                        <span
                          className="
                            inline-flex
                            rounded-md
                            bg-neutralLight
                            px-2
                            py-1
                            font-medium
                            text-mainPrimary
                          "
                        >
                          {transaction.commissionType}
                        </span>
                      </td>

                      {/* SALE AMOUNT */}

                      <td className="whitespace-nowrap px-4 py-3 text-right text-mainPrimary">
                        {formatCredit(
                          transaction.saleAmount
                        )}
                      </td>

                      {/* COMMISSION AMOUNT */}

                      <td className="whitespace-nowrap px-4 py-3 text-right font-bold text-mainPrimary">
                        {formatCredit(
                          transaction.commissionAmount
                        )}
                      </td>

                      {/* PAYMENT STATUS */}

                      <td className="px-4 py-3 text-center">
                        <span
                          className={`
                            inline-flex
                            rounded-md
                            px-3
                            py-1
                            font-semibold
                            ${
                              transaction.paymentStatus === "PAID"
                                ? "bg-green-50 text-green-700"
                                : "bg-red-50 text-red-700"
                            }
                          `}
                        >
                          {transaction.paymentStatus}
                        </span>
                      </td>

                      {/* PAID AT */}

                      <td className="whitespace-nowrap px-4 py-3 text-neutralPrimary">
                        {formatDate(transaction.paidAt)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>

              {/* ==================================
                  TOTAL COMMISSION
              ================================== */}

              <tfoot className="border-t border-neutralMed bg-neutralLight">
                <tr>
                  <td
                    colSpan={4}
                    className="px-4 py-4 text-right font-bold text-mainPrimary"
                  >
                    Total Commission
                  </td>

                  <td className="whitespace-nowrap px-4 py-4 text-right text-sm font-bold text-mainPrimary">
                    {formatCredit(
                      ledger.summary.totalCommission
                    )}
                  </td>

                  <td colSpan={2} />
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* ==================================
            RECONCILIATION WARNING
        ================================== */}

        {hasAmountMismatch && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
            <p className="text-xs font-medium text-amber-700">
              {transactions.length === 0
                ? "No linked commission transactions are available to verify this release."
                : "The total linked commission amount does not match the recorded released credit. Please verify this release."}
            </p>
          </div>
        )}

        {/* ==================================
            PRINT SIGNATURES
            Only visible when printing
        ================================== */}

        <div className="print-signatures print-avoid-break hidden">
          <div className="text-center">
            <div className="border-t border-black pt-2">
              <p className="text-sm font-semibold">
                Prepared By
              </p>

              <p className="mt-1 text-xs">
                Signature over Printed Name
              </p>
            </div>
          </div>

          <div className="text-center">
            <div className="border-t border-black pt-2">
              <p className="text-sm font-semibold">
                Received By
              </p>

              <p className="mt-1 text-xs">
                Signature over Printed Name
              </p>
            </div>
          </div>
        </div>

        {/* ==================================
            PRINT FOOTER
        ================================== */}

        <div className="print-only hidden border-t border-gray-300 pt-3 text-center">
          <p className="text-xs text-gray-500">
            This is a system-generated credit release
            report.
          </p>
        </div>
      </div>
    </div>
  );
}