
"use client";

import { useState } from "react";
import { useAgentDirectCommissions } from "@/hooks/agents/useAgent";

interface Props {
  agentId: string;
}

const PAGE_SIZE = 10;

// ============================================
// FORMAT AMOUNT
// ============================================

const formatAmount = (
  amount: number | string | null | undefined
) => {
  const value = Number(amount ?? 0);

  return new Intl.NumberFormat("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0);
};

// ============================================
// FORMAT DATE
// ============================================

const formatDate = (
  date: string | null | undefined
) => {
  if (!date) return "-";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return "-";
  }

  return parsed.toLocaleDateString("en-PH", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: "Asia/Manila",
  });
};

// ============================================
// INTERNAL TABLE COMPONENT
// ============================================

function AgentDirectCommissionsTableContent({
  agentId,
}: Props) {
  const [page, setPage] = useState(1);

  const {
    data,
    isLoading,
    isFetching,
    isError,
  } = useAgentDirectCommissions({
    agentId,
    page,
    limit: PAGE_SIZE,
  });

  // ============================================
  // DATA
  // ============================================

  const clients = data?.data ?? [];

  const summary = data?.summary;

  const pagination = data?.pagination;

  const total = pagination?.total ?? 0;

  const totalPages = Math.max(
    1,
    pagination?.totalPages ?? 1
  );

  const currentPage = pagination?.page ?? page;

  const showingFrom =
    total === 0
      ? 0
      : (currentPage - 1) * PAGE_SIZE + 1;

  const showingTo =
    total === 0
      ? 0
      : Math.min(
          currentPage * PAGE_SIZE,
          total
        );

  const canPrevious =
    page > 1 && !isFetching;

  const canNext =
    page < totalPages && !isFetching;

  // ============================================
  // PAGINATION HANDLERS
  // ============================================

  const handlePrevious = () => {
    if (!canPrevious) return;

    setPage((current) =>
      Math.max(1, current - 1)
    );
  };

  const handleNext = () => {
    if (!canNext) return;

    setPage((current) =>
      Math.min(totalPages, current + 1)
    );
  };

  // ============================================
  // RENDER
  // ============================================

  return (
    <section className="mt-8 overflow-hidden rounded-xl border border-neutralMed bg-white shadow-sm">

      {/* =====================================
          HEADER
      ===================================== */}

      <div className="border-b border-neutralMed px-6 py-5">
        <h2 className="text-lg font-semibold text-mainPrimary">
          Direct Commission Clients
        </h2>

        <p className="mt-1 text-sm text-gray-500">
          Clients associated with direct commissions
          earned by this agent.
        </p>
      </div>

      {/* =====================================
          SUMMARY CARDS
      ===================================== */}

      <div className="grid gap-4 border-b border-neutralMed px-6 py-5 sm:grid-cols-3">

        {/* TOTAL TRANSACTIONS */}

        <div className="rounded-lg border border-gray-100 bg-gray-50 p-4">
          <p className="text-sm text-gray-500">
            Total Direct Transactions
          </p>

          <p className="mt-2 text-xl font-bold text-mainPrimary">
            {summary?.totalTransactions ?? 0}
          </p>
        </div>

        {/* TOTAL SALES */}

        <div className="rounded-lg border border-gray-100 bg-gray-50 p-4">
          <p className="text-sm text-gray-500">
            Total Sales
          </p>

          <p className="mt-2 text-xl font-bold text-mainPrimary">
            ₱{" "}
            {formatAmount(
              summary?.totalSaleAmount
            )}
          </p>
        </div>

        {/* TOTAL COMMISSION */}

        <div className="rounded-lg border border-gray-100 bg-gray-50 p-4">
          <p className="text-sm text-gray-500">
            Total Direct Commission
          </p>

          <p className="mt-2 text-xl font-bold text-mainPrimary">
            ₱{" "}
            {formatAmount(
              summary?.totalCommissionAmount
            )}
          </p>
        </div>
      </div>

      {/* =====================================
          CLIENT TABLE
      ===================================== */}

      <div className="overflow-x-auto">
        <table className="w-full min-w-250 border-collapse text-sm">

          {/* TABLE HEADER */}

          <thead>
            <tr className="text-left text-gray-500">

              <th className="px-6 py-5 font-semibold">
                Date
              </th>

              <th className="px-6 py-5 font-semibold">
                Client Name
              </th>

              <th className="px-6 py-5 font-semibold">
                Sale Reference
              </th>

              <th className="px-6 py-5 font-semibold">
                Loan Amount
              </th>

              <th className="px-6 py-5 font-semibold">
                Term
              </th>

              <th className="px-6 py-5 font-semibold">
                Client Status
              </th>

              <th className="px-6 py-5 font-semibold">
                Commission
              </th>

            </tr>
          </thead>

          {/* TABLE BODY */}

          <tbody className="divide-y divide-gray-100">

            {/* LOADING */}

            {isLoading || isFetching ? (
              <tr>
                <td
                  colSpan={7}
                  className="h-32 px-6 text-center text-gray-500"
                >
                  Loading direct commission clients...
                </td>
              </tr>

            ) : isError ? (

              /* ERROR */

              <tr>
                <td
                  colSpan={7}
                  className="h-32 px-6 text-center text-red-600"
                >
                  Failed to load direct commission clients.
                </td>
              </tr>

            ) : clients.length === 0 ? (

              /* EMPTY */

              <tr>
                <td
                  colSpan={7}
                  className="h-32 px-6 text-center text-gray-500"
                >
                  No direct commission clients found.
                </td>
              </tr>

            ) : (

              /* CLIENT RECORDS */

              clients.map((client) => (
                <tr
                  key={client.id}
                  className="transition-colors hover:bg-gray-50"
                >

                  {/* DATE */}

                  <td className="whitespace-nowrap px-6 py-4 text-gray-700">
                    {formatDate(
                      client.clientDate ??
                        client.createdAt
                    )}
                  </td>

                  {/* CLIENT NAME */}

                  <td className="px-6 py-4 font-medium text-neutralPrimary">
                    {client.clientName}
                  </td>

                  {/* SALE REFERENCE */}

                  <td className="px-6 py-4 text-gray-700">
                    {client.saleReference ?? "-"}
                  </td>

                  {/* LOAN AMOUNT */}

                  <td className="whitespace-nowrap px-6 py-4 text-gray-700">
                    {client.loanAmount == null
                      ? "-"
                      : `₱ ${formatAmount(
                          client.loanAmount
                        )}`}
                  </td>

                  {/* TERM */}

                  <td className="px-6 py-4 text-gray-700">
                    {client.term}
                  </td>

                  {/* CLIENT STATUS */}

                  <td className="px-6 py-4">
                    <span className="inline-flex rounded-md bg-mainPrimary text-white px-2.5 py-1 text-xs font-medium ">
                      {client.clientStatus}
                    </span>
                  </td>

                  {/* COMMISSION */}

                  <td className="whitespace-nowrap px-6 py-4 font-semibold text-neutralPrimary">
                    ₱{" "}
                    {formatAmount(
                      client.commissionAmount
                    )}
                  </td>

                </tr>
              ))
            )}

          </tbody>
        </table>
      </div>

      {/* =====================================
          PAGINATION FOOTER
      ===================================== */}

      <div className="flex flex-col gap-4 border-t border-neutralMed px-6 py-4 sm:flex-row sm:items-center sm:justify-between">

        {/* RECORD COUNT */}

        <p className="text-sm text-gray-500">
          Showing{" "}
          <span className="font-semibold">
            {showingFrom}
          </span>
          {" - "}
          <span className="font-semibold">
            {showingTo}
          </span>
          {" of "}
          <span className="font-semibold">
            {total}
          </span>
          {" clients"}
        </p>

        {/* PAGINATION BUTTONS */}

        <div className="flex items-center gap-4">

          <button
            type="button"
            disabled={!canPrevious}
            onClick={handlePrevious}
            className="rounded-md border border-neutralMed px-4 py-2 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:text-gray-300 disabled:hover:bg-white"
          >
            Previous
          </button>

          <span className="whitespace-nowrap text-sm font-medium text-gray-600">
            {currentPage} / {totalPages}
          </span>

          <button
            type="button"
            disabled={!canNext}
            onClick={handleNext}
            className="rounded-md border border-neutralMed px-4 py-2 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:text-gray-300 disabled:hover:bg-white"
          >
            Next
          </button>

        </div>
      </div>
    </section>
  );
}

// ============================================
// EXPORTED COMPONENT
// ============================================

export function AgentDirectCommissionsTable({
  agentId,
}: Props) {
  return (
    <AgentDirectCommissionsTableContent
      key={agentId}
      agentId={agentId}
    />
  );
}
