
"use client";

import ModuleHeader from "@/components/ui/commonUi/page.header";
import { useReleasedCredits } from "@/hooks/creditReleasing/useCreditReleasing";
import {
  ChevronLeft,
  ChevronRight,
  FileImage,
  Search,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";

import ReceiptPreviewModal from "./CreditReceiptModal";

function formatInputDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getDefaultDates() {
  const today = new Date();
  const firstDay = new Date(
    today.getFullYear(),
    today.getMonth(),
    1
  );

  return {
    startDate: formatInputDate(firstDay),
    endDate: formatInputDate(today),
  };
}

// Convert selected calendar dates to an inclusive
// Asia/Manila date range.
//
// The backend currently uses:
// createdAt >= startDate AND createdAt < endDate
//
// Therefore, endDate must be the start of the NEXT day.
function createAPIDateRange(
  startDate: string,
  endDate: string
) {
  const start = startDate
    ? new Date(`${startDate}T00:00:00+08:00`)
    : undefined;

  let endExclusive: Date | undefined;

  if (endDate) {
    const end = new Date(`${endDate}T00:00:00+08:00`);

    endExclusive = new Date(
      end.getTime() + 24 * 60 * 60 * 1000
    );
  }

  return {
    startDate: start?.toISOString(),
    endDate: endExclusive?.toISOString(),
  };
}

function formatReleaseDate(value: string) {
  return new Intl.DateTimeFormat("en-PH", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function formatCredit(value: number) {
  return new Intl.NumberFormat("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export default function ReleasedCreditsPage() {
  const defaultDates = useMemo(
    () => getDefaultDates(),
    []
  );
  const [selectedReceipt, setSelectedReceipt] = useState<{
    url: string;
    agentName: string;
    } | null>(null);
  // INPUT STATES
  const [searchInput, setSearchInput] = useState("");
  const [startDateInput, setStartDateInput] = useState(
    defaultDates.startDate
  );
  const [endDateInput, setEndDateInput] = useState(
    defaultDates.endDate
  );

  // Only applied filters are sent to the API.
  const [appliedFilters, setAppliedFilters] = useState({
    search: "",
    startDate: defaultDates.startDate,
    endDate: defaultDates.endDate,
  });

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [filterError, setFilterError] = useState("");

  const apiDateRange = useMemo(
    () =>
      createAPIDateRange(
        appliedFilters.startDate,
        appliedFilters.endDate
      ),
    [
      appliedFilters.startDate,
      appliedFilters.endDate,
    ]
  );

  // QUERY
  const releasedCreditsQuery = useReleasedCredits({
    page,
    pageSize,
    search: appliedFilters.search || undefined,
    startDate: apiDateRange.startDate,
    endDate: apiDateRange.endDate,
  });

  const response = releasedCreditsQuery.data;

  const releasedCredits = response?.data ?? [];
  const pagination = response?.pagination;

  const totalReleasedCredit =
    response?.summary?.totalReleasedCredit ?? 0;

  const totalPages = Math.max(
    pagination?.totalPages ?? 1,
    1
  );

  const currentPage = pagination?.page ?? page;

  // APPLY FILTER
  function applyFilters() {
    if (
      startDateInput &&
      endDateInput &&
      startDateInput > endDateInput
    ) {
      setFilterError(
        "Start date cannot be after the end date."
      );
      return;
    }

    setFilterError("");
    setPage(1);

    setAppliedFilters({
      search: searchInput.trim(),
      startDate: startDateInput,
      endDate: endDateInput,
    });
  }

  // RESET FILTER
  function resetFilters() {
    const dates = getDefaultDates();

    setSearchInput("");
    setStartDateInput(dates.startDate);
    setEndDateInput(dates.endDate);
    setFilterError("");
    setPage(1);

    setAppliedFilters({
      search: "",
      startDate: dates.startDate,
      endDate: dates.endDate,
    });
  }

  function handleSearchKeyDown(
    event: React.KeyboardEvent<HTMLInputElement>
  ) {
    if (event.key === "Enter") {
      applyFilters();
    }
  }

  function handlePageChange(nextPage: number) {
    setPage(
      Math.min(Math.max(nextPage, 1), totalPages)
    );
  }

  return (
    <div className="flex w-full min-w-0 flex-col gap-y-custom-24">
      {/* HEADER */}
      <div className="flex flex-col justify-between gap-custom-16 md:flex-row md:items-center">
        <ModuleHeader
          title="Released"
          subtitle="Agent Credits"
        />
      </div>

      {/* FILTERS */}
      <div className="rounded-xl border border-neutralMed bg-white px-custom-24 py-custom-24 shadow-sm">
        <div className="grid gap-4 md:grid-cols-4">
          {/* SEARCH */}
          <div>
            <label
              htmlFor="search-agent"
              className="mb-2 block text-sm font-medium text-neutralPrimary"
            >
              Search Agent
            </label>

            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutralPrimary" />

              <input
                id="search-agent"
                type="text"
                value={searchInput}
                onChange={(event) =>
                  setSearchInput(event.target.value)
                }
                onKeyDown={handleSearchKeyDown}
                placeholder="Agent name"
                className="w-full rounded-lg border border-neutralMed bg-white py-2 pl-10 pr-9 text-sm text-mainPrimary outline-none transition placeholder:text-neutralPrimary focus:border-mainPrimary"
              />

              {searchInput && (
                <button
                  type="button"
                  aria-label="Clear search input"
                  onClick={() => setSearchInput("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-neutralPrimary hover:text-mainPrimary"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* START DATE */}
          <div>
            <label
              htmlFor="start-date"
              className="mb-2 block text-sm font-medium text-neutralPrimary"
            >
              Start Date
            </label>

            <input
              id="start-date"
              type="date"
              value={startDateInput}
              onChange={(event) =>
                setStartDateInput(event.target.value)
              }
              className="w-full rounded-lg border border-neutralMed bg-white px-3 py-2 text-sm text-mainPrimary outline-none focus:border-mainPrimary"
            />
          </div>

          {/* END DATE */}
          <div>
            <label
              htmlFor="end-date"
              className="mb-2 block text-sm font-medium text-neutralPrimary"
            >
              End Date
            </label>

            <input
              id="end-date"
              type="date"
              value={endDateInput}
              onChange={(event) =>
                setEndDateInput(event.target.value)
              }
              className="w-full rounded-lg border border-neutralMed bg-white px-3 py-2 text-sm text-mainPrimary outline-none focus:border-mainPrimary"
            />
          </div>

          {/* BUTTONS */}
          <div className="flex items-end gap-2">
            <button
              type="button"
              onClick={applyFilters}
              className="flex-1 cursor-pointer rounded-lg bg-mainPrimary px-4 py-2 text-sm font-semibold text-white transition hover:bg-lightPrimary"
            >
              Apply Filter
            </button>

            <button
              type="button"
              onClick={resetFilters}
              className="cursor-pointer rounded-lg border border-neutralMed px-4 py-2 text-sm font-semibold text-neutralPrimary transition hover:bg-neutralLight"
            >
              Reset
            </button>
          </div>
        </div>

        {filterError && (
          <p className="mt-3 text-sm text-red-600">
            {filterError}
          </p>
        )}
      </div>

      {/* TOTAL RELEASED CREDIT */}
      <div className="flex flex-col gap-1 rounded-xl border border-neutralMed bg-white px-custom-24 py-custom-16 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-neutralPrimary">
            Total Released Credit
          </p>

          <p className="mt-1 text-xs text-neutralPrimary">
            Credit amount of agents for the selected period.
          </p>
        </div>

        <p className="text-xl font-bold text-mainPrimary">
          {formatCredit(totalReleasedCredit)}
        </p>
      </div>

      {/* TABLE */}
      <div className="w-full min-w-0 overflow-hidden rounded-xl border border-neutralMed bg-white">
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-212.5 text-sm">
            <thead className="bg-neutralLight">
              <tr className="text-left">
                <th className="px-custom-24 py-custom-16">
                  Date Released
                </th>

                <th className="px-custom-24 py-custom-16">
                  Agent
                </th>

                <th className="px-custom-24 py-custom-16 text-right">
                  Released Credit
                </th>

                <th className="px-custom-24 py-custom-16">
                  Processed By
                </th>

                <th className="px-custom-24 py-custom-16 text-center">
                  Receipt
                </th>
              </tr>
            </thead>

            <tbody>
              {releasedCreditsQuery.isLoading ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-10 text-center text-neutralPrimary"
                  >
                    Loading released credits...
                  </td>
                </tr>
              ) : releasedCreditsQuery.isError ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-10 text-center text-negative"
                  >
                    Unable to load released credits.
                  </td>
                </tr>
              ) : releasedCredits.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-10 text-center text-neutralPrimary"
                  >
                    No released credits found for the selected filters.
                  </td>
                </tr>
              ) : (
                releasedCredits.map((release) => (
                  <tr
                    key={release.id}
                    className="border-t border-neutralMed transition hover:bg-neutralLight/50"
                  >
                    {/* DATE */}
                    <td className="whitespace-nowrap px-custom-24 py-custom-16">
                      <span className="font-medium text-mainPrimary">
                        {formatReleaseDate(release.createdAt)}
                      </span>
                    </td>

                    {/* AGENT */}
                    <td className="px-custom-24 py-custom-16">
                      <span className="font-semibold text-mainPrimary">
                        {release.agentName}
                      </span>
                    </td>

                    {/* CREDIT */}
                    <td className="px-custom-24 py-custom-16 text-right">
                      <span className="font-semibold text-mainPrimary">
                        {formatCredit(release.releasedCredit)}
                      </span>
                    </td>

                    {/* PROCESSED BY */}
                    <td className="px-custom-24 py-custom-16">
                      <span className="text-neutralPrimary">
                        {release.processedBy?.username ?? "-"}
                      </span>
                    </td>

                    {/* RECEIPT */}
                    <td className="px-custom-24 py-custom-16 text-center">
                    {release.receiptImg ? (
                        <button
                        type="button"
                        onClick={() =>
                            setSelectedReceipt({
                            url: release.receiptImg!,
                            agentName: release.agentName,
                            })
                        }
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
                        "
                        >
                        <FileImage className="h-4 w-4" />
                        View Receipt
                        </button>
                    ) : (
                        <span className="text-neutralPrimary">-</span>
                    )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* PAGINATION */}
        {!releasedCreditsQuery.isLoading &&
          !releasedCreditsQuery.isError && (
            <div className="flex flex-col justify-between gap-custom-16 border-t border-neutralMed bg-white px-custom-24 py-4 sm:flex-row sm:items-center sm:px-custom-32">
              <div className="text-sm text-neutralPrimary">
                Showing page{" "}
                <span className="font-semibold">
                  {currentPage}
                </span>{" "}
                of{" "}
                <span className="font-semibold">
                  {totalPages}
                </span>

                <span className="ml-2 text-xs">
                  ({pagination?.total ?? 0} records)
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {/* PAGE SIZE */}
                <select
                  value={pageSize}
                  onChange={(event) => {
                    setPageSize(Number(event.target.value));
                    setPage(1);
                  }}
                  aria-label="Records per page"
                  className="rounded-lg border border-neutralMed bg-white px-3 py-2 text-sm text-mainPrimary outline-none focus:border-mainPrimary"
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                </select>

                {/* PREVIOUS */}
                <button
                  type="button"
                  disabled={
                    page <= 1 ||
                    releasedCreditsQuery.isFetching
                  }
                  onClick={() =>
                    handlePageChange(page - 1)
                  }
                  className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-neutralMed px-4 py-2 text-sm transition hover:bg-neutralLight disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </button>

                {/* CURRENT PAGE */}
                <div className="flex min-w-10 items-center justify-center rounded-lg bg-mainPrimary px-custom-16 py-2 font-semibold text-white">
                  {currentPage}
                </div>

                {/* NEXT */}
                <button
                  type="button"
                  disabled={
                    page >= totalPages ||
                    releasedCreditsQuery.isFetching
                  }
                  onClick={() =>
                    handlePageChange(page + 1)
                  }
                  className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-neutralMed px-4 py-2 text-sm transition hover:bg-neutralLight disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
       </div>

      {/* RECEIPT PREVIEW MODAL */}
        <ReceiptPreviewModal
        isOpen={selectedReceipt !== null}
        receiptUrl={selectedReceipt?.url ?? null}
        agentName={selectedReceipt?.agentName}
        onClose={() => setSelectedReceipt(null)}
        />
    </div>
  );

}
