"use client";

import ModuleHeader from "@/components/ui/commonUi/page.header";
import DateRangePicker from "@/components/DateRangePicker";

import { useReleasedCredits } from
  "@/hooks/creditReleasing/useCreditReleasing";

import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  FileImage,
  Search,
  X,
} from "lucide-react";

import {
  Fragment,
  useMemo,
  useState,
} from "react";

import ReceiptPreviewModal from "./CreditReceiptModal";
import ReleasedCreditLedgerTable from "./ReleasedCreditLedger";

// ==========================================
// DATE FORMATTERS
// ==========================================

function formatInputDate(date: Date) {
  const year = date.getFullYear();

  const month = String(
    date.getMonth() + 1
  ).padStart(2, "0");

  const day = String(
    date.getDate()
  ).padStart(2, "0");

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

// ==========================================
// API DATE RANGE
// ==========================================

function createAPIDateRange(
  startDate: string,
  endDate: string
) {
  const start = startDate
    ? new Date(`${startDate}T00:00:00+08:00`)
    : undefined;

  let endExclusive: Date | undefined;

  if (endDate) {
    const end = new Date(
      `${endDate}T00:00:00+08:00`
    );

    endExclusive = new Date(
      end.getTime() + 24 * 60 * 60 * 1000
    );
  }

  return {
    startDate: start?.toISOString(),
    endDate: endExclusive?.toISOString(),
  };
}

// ==========================================
// DISPLAY FORMATTERS
// ==========================================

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

// ==========================================
// COMPONENT
// ==========================================

export default function ReleasedCreditsPage() {
  // ==========================================
  // DEFAULT DATES
  // ==========================================

  const defaultDates = useMemo(
    () => getDefaultDates(),
    []
  );

  // ==========================================
  // RECEIPT PREVIEW STATE
  // ==========================================

  const [selectedReceipt, setSelectedReceipt] =
    useState<{
      url: string;
      agentName: string;
    } | null>(null);

  // ==========================================
  // EXPANDED LEDGER STATE
  // ==========================================

  const [
    expandedReleaseId,
    setExpandedReleaseId,
  ] = useState<string | null>(null);

  // ==========================================
  // INPUT STATES
  // ==========================================

  const [searchInput, setSearchInput] =
    useState("");

  const [startDateInput, setStartDateInput] =
    useState(defaultDates.startDate);

  const [endDateInput, setEndDateInput] =
    useState(defaultDates.endDate);

  // ==========================================
  // DATE RANGE PICKER VALUE
  // ==========================================

  const dateRangeValue = useMemo<Date[]>(() => {
    if (!startDateInput || !endDateInput) {
      return [];
    }

    return [
      new Date(`${startDateInput}T00:00:00`),
      new Date(`${endDateInput}T00:00:00`),
    ];
  }, [startDateInput, endDateInput]);

  // ==========================================
  // APPLIED FILTERS
  // ==========================================

  const [appliedFilters, setAppliedFilters] =
    useState({
      search: "",
      startDate: defaultDates.startDate,
      endDate: defaultDates.endDate,
    });

  // ==========================================
  // PAGINATION STATES
  // ==========================================

  const [page, setPage] = useState(1);

  const [pageSize, setPageSize] = useState(10);

  const [filterError, setFilterError] =
    useState("");

  // ==========================================
  // API DATE RANGE
  // ==========================================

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

  // ==========================================
  // QUERY
  // ==========================================

  const releasedCreditsQuery =
    useReleasedCredits({
      page,
      pageSize,

      search:
        appliedFilters.search || undefined,

      startDate: apiDateRange.startDate,

      endDate: apiDateRange.endDate,
    });

  const response = releasedCreditsQuery.data;

  const releasedCredits =
    response?.data ?? [];

  const pagination = response?.pagination;

  const totalReleasedCredit =
    response?.summary?.totalReleasedCredit ?? 0;

  const totalPages = Math.max(
    pagination?.totalPages ?? 1,
    1
  );

  const currentPage =
    pagination?.page ?? page;

  // ==========================================
  // DATE RANGE CHANGE
  // ==========================================

  function handleDateRangeChange(range: {
    startDate: string;
    endDate: string;
  }) {
    setStartDateInput(range.startDate || "");
    setEndDateInput(range.endDate || "");

    setFilterError("");
  }

  // ==========================================
  // TOGGLE RELEASE LEDGER
  // ==========================================

  function toggleReleaseLedger(
    releaseId: string
  ) {
    setExpandedReleaseId((previous) =>
      previous === releaseId
        ? null
        : releaseId
    );
  }

  // ==========================================
  // APPLY FILTER
  // ==========================================

  function applyFilters() {
    if (
      Boolean(startDateInput) !==
      Boolean(endDateInput)
    ) {
      setFilterError(
        "Please select a complete date range."
      );

      return;
    }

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

    setExpandedReleaseId(null);

    setAppliedFilters({
      search: searchInput.trim(),
      startDate: startDateInput,
      endDate: endDateInput,
    });
  }

  // ==========================================
  // RESET FILTER
  // ==========================================

  function resetFilters() {
    const dates = getDefaultDates();

    setSearchInput("");

    setStartDateInput(dates.startDate);

    setEndDateInput(dates.endDate);

    setFilterError("");

    setPage(1);

    setExpandedReleaseId(null);

    setAppliedFilters({
      search: "",
      startDate: dates.startDate,
      endDate: dates.endDate,
    });
  }

  // ==========================================
  // SEARCH KEYDOWN
  // ==========================================

  function handleSearchKeyDown(
    event: React.KeyboardEvent<HTMLInputElement>
  ) {
    if (event.key === "Enter") {
      applyFilters();
    }
  }

  // ==========================================
  // PAGE CHANGE
  // ==========================================

  function handlePageChange(
    nextPage: number
  ) {
    setExpandedReleaseId(null);

    setPage(
      Math.min(
        Math.max(nextPage, 1),
        totalPages
      )
    );
  }

  // ==========================================
  // PAGE SIZE CHANGE
  // ==========================================

  function handlePageSizeChange(
    nextPageSize: number
  ) {
    setPageSize(nextPageSize);

    setPage(1);

    setExpandedReleaseId(null);
  }

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div
      className="
        flex
        w-full
        min-w-0
        flex-col
        gap-y-custom-24
      "
    >
      {/* ======================================
          HEADER
      ====================================== */}

      <div
        className="
          flex
          flex-col
          justify-between
          gap-custom-16
          md:flex-row
          md:items-center
        "
      >
        <ModuleHeader
          title="Released"
          subtitle="Agent Credits"
        />
      </div>

      {/* ======================================
          FILTERS
      ====================================== */}

          
      <div
        className="
          relative
          z-20
          overflow-visible
          rounded-xl
          border
          border-neutralMed
          bg-white
          px-6
          py-5
          shadow-sm
        "
      >
        <div
          className="
            grid
            grid-cols-1
            items-center
            gap-4
            md:grid-cols-2
            xl:grid-cols-[minmax(220px,1fr)_minmax(300px,1.5fr)_auto]
          "
        >
          {/* SEARCH AGENT */}
          <div className="min-w-0">
            <div className="relative">
              <Search
                className="
                  absolute
                  left-3
                  top-1/2
                  h-4
                  w-4
                  -translate-y-1/2
                  text-neutralPrimary
                "
              />

              <input
                id="search-agent"
                type="text"
                value={searchInput}
                onChange={(event) =>
                  setSearchInput(event.target.value)
                }
                onKeyDown={handleSearchKeyDown}
                placeholder="Agent name"
                className="
                  h-12
                  w-full
                  rounded-lg
                  border
                  border-neutralMed
                  bg-white
                  pl-10
                  pr-9
                  text-sm
                  text-mainPrimary
                  outline-none
                  transition
                  placeholder:text-neutralPrimary
                  focus:border-mainPrimary
                  focus:ring-2
                  focus:ring-blue-100
                "
              />

              {searchInput && (
                <button
                  type="button"
                  aria-label="Clear search input"
                  onClick={() => setSearchInput("")}
                  className="
                    absolute
                    right-3
                    top-1/2
                    -translate-y-1/2
                    cursor-pointer
                    text-neutralPrimary
                    hover:text-mainPrimary
                  "
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* RELEASE DATE RANGE */}
          <div
            className="
              min-w-0
              [&_button]:h-12!
              [&_button]:min-h-12!
            "
          >
            <DateRangePicker
              value={dateRangeValue}
              onChange={handleDateRangeChange}
              placeholder="Select release date range"
            />
          </div>

          {/* FILTER BUTTONS */}
          <div
            className="
              flex
              items-center
              gap-2
              md:col-span-2
              xl:col-span-1
            "
          >
            <button
              type="button"
              onClick={applyFilters}
              className="
                inline-flex
                h-12
                min-w-45
                flex-1
                cursor-pointer
                items-center
                justify-center
                whitespace-nowrap
                rounded-lg
                bg-mainPrimary
                px-5
                text-sm
                font-semibold
                text-white
                transition
                hover:bg-lightPrimary
              "
            >
              Apply Filter
            </button>

            <button
              type="button"
              onClick={resetFilters}
              className="
                inline-flex
                h-12
                shrink-0
                cursor-pointer
                items-center
                justify-center
                whitespace-nowrap
                rounded-lg
                border
                border-neutralMed
                bg-white
                px-5
                text-sm
                font-semibold
                text-neutralPrimary
                transition
                hover:bg-neutralLight
                hover:text-mainPrimary
              "
            >
              Reset
            </button>
          </div>
        </div>

        {/* FILTER ERROR */}
        {filterError && (
          <p className="mt-3 text-sm text-negative">
            {filterError}
          </p>
        )}
      </div>


      {/* ======================================
          TOTAL RELEASED CREDIT
      ====================================== */}

      <div
        className="
          flex
          flex-col
          gap-1
          rounded-xl
          border
          border-neutralMed
          bg-white
          px-custom-24
          py-custom-16
          shadow-sm
          sm:flex-row
          sm:items-center
          sm:justify-between
        "
      >
        <div>
          <p
            className="
              text-xs
              font-semibold
              uppercase
              tracking-wide
              text-neutralPrimary
            "
          >
            Total Released Credit
          </p>

          <p className="mt-1 text-xs text-neutralPrimary">
            Credit amount of agents for the
            selected period.
          </p>
        </div>

        <p className="text-xl font-bold text-mainPrimary">
          {formatCredit(totalReleasedCredit)}
        </p>
      </div>

      {/* ======================================
          RELEASED CREDITS TABLE
      ====================================== */}

      <div
        className="
          w-full
          min-w-0
          overflow-hidden
          rounded-xl
          border
          border-neutralMed
          bg-white
        "
      >
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-212.5 text-sm">
            {/* ==================================
                TABLE HEADER
            ================================== */}

            <thead className="bg-neutralLight">
              <tr className="text-left">
                {/* EXPAND COLUMN */}

                <th className="w-14 px-4 py-custom-16">
                  <span className="sr-only">
                    Expand commission ledger
                  </span>
                </th>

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

            {/* ==================================
                TABLE BODY
            ================================== */}

            <tbody>
              {releasedCreditsQuery.isLoading ? (
                /* LOADING STATE */

                <tr>
                  <td
                    colSpan={6}
                    className="
                      py-10
                      text-center
                      text-neutralPrimary
                    "
                  >
                    Loading released credits...
                  </td>
                </tr>
              ) : releasedCreditsQuery.isError ? (
                /* ERROR STATE */

                <tr>
                  <td
                    colSpan={6}
                    className="
                      py-10
                      text-center
                      text-negative
                    "
                  >
                    Unable to load released credits.
                  </td>
                </tr>
              ) : releasedCredits.length === 0 ? (
                /* EMPTY STATE */

                <tr>
                  <td
                    colSpan={6}
                    className="
                      py-10
                      text-center
                      text-neutralPrimary
                    "
                  >
                    No released credits found for
                    the selected filters.
                  </td>
                </tr>
              ) : (
                /* RELEASE RECORDS */

                releasedCredits.map((release) => {
                  const isExpanded =
                    expandedReleaseId === release.id;

                  return (
                    <Fragment key={release.id}>
                      {/* ==========================
                          MAIN RELEASE ROW
                      ========================== */}

                      <tr
                        onClick={() =>
                          toggleReleaseLedger(
                            release.id
                          )
                        }
                        className={`
                          cursor-pointer
                          border-t
                          border-neutralMed
                          transition-colors
                          ${
                            isExpanded
                              ? "bg-neutralLight"
                              : "hover:bg-neutralLight/50"
                          }
                        `}
                      >
                        {/* EXPAND BUTTON */}

                        <td className="px-4 py-custom-16">
                          <button
                            type="button"
                            aria-expanded={isExpanded}
                            aria-controls={
                              isExpanded
                                ? `release-ledger-${release.id}`
                                : undefined
                            }
                            aria-label={
                              isExpanded
                                ? `Collapse ledger for ${release.agentName}`
                                : `Expand ledger for ${release.agentName}`
                            }
                            title={
                              isExpanded
                                ? "Collapse ledger"
                                : "View commission ledger"
                            }
                            onClick={(event) => {
                              event.stopPropagation();

                              toggleReleaseLedger(
                                release.id
                              );
                            }}
                            className={`
                              flex
                              h-8
                              w-8
                              cursor-pointer
                              items-center
                              justify-center
                              rounded-lg
                              transition-colors
                              ${
                                isExpanded
                                  ? "bg-mainPrimary text-white"
                                  : "bg-neutralLight text-mainPrimary hover:bg-neutralMed"
                              }
                            `}
                          >
                            <ChevronDown
                              className={`
                                h-4
                                w-4
                                transition-transform
                                duration-200
                                ${
                                  isExpanded
                                    ? "rotate-180"
                                    : ""
                                }
                              `}
                            />
                          </button>
                        </td>

                        {/* DATE RELEASED */}

                        <td
                          className="
                            whitespace-nowrap
                            px-custom-24
                            py-custom-16
                          "
                        >
                          <span className="font-medium text-mainPrimary">
                            {formatReleaseDate(
                              release.createdAt
                            )}
                          </span>
                        </td>

                        {/* AGENT */}

                        <td className="px-custom-24 py-custom-16">
                          <span className="font-semibold text-mainPrimary">
                            {release.agentName}
                          </span>
                        </td>

                        {/* RELEASED CREDIT */}

                        <td
                          className="
                            whitespace-nowrap
                            px-custom-24
                            py-custom-16
                            text-right
                          "
                        >
                          <span className="font-semibold text-mainPrimary">
                            {formatCredit(
                              release.releasedCredit
                            )}
                          </span>
                        </td>

                        {/* PROCESSED BY */}

                        <td className="px-custom-24 py-custom-16">
                          <span className="text-neutralPrimary">
                            {release.processedBy
                              ?.username ?? "-"}
                          </span>
                        </td>

                        {/* RECEIPT */}

                        <td className="px-custom-24 py-custom-16 text-center">
                          {release.receiptImg ? (
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();

                                setSelectedReceipt({
                                  url: release.receiptImg!,
                                  agentName:
                                    release.agentName,
                                });
                              }}
                              className="
                                inline-flex
                                cursor-pointer
                                items-center
                                justify-center
                                gap-2
                                whitespace-nowrap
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
                            <span className="text-neutralPrimary">
                              -
                            </span>
                          )}
                        </td>
                      </tr>

                      {/* ==========================
                          EXPANDED LEDGER ROW
                      ========================== */}

                      {isExpanded && (
                        <tr
                          id={`release-ledger-${release.id}`}
                          className="
                            border-t
                            border-neutralMed
                          "
                        >
                          <td
                            colSpan={6}
                            className="
                              bg-neutralLight/50
                              px-custom-24
                              py-custom-24
                            "
                          >
                            <ReleasedCreditLedgerTable
                              key={release.id}
                              releaseId={release.id}
                            />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* ======================================
            PAGINATION
        ====================================== */}

        {!releasedCreditsQuery.isLoading &&
          !releasedCreditsQuery.isError && (
            <div
              className="
                flex
                flex-col
                justify-between
                gap-custom-16
                border-t
                border-neutralMed
                bg-white
                px-custom-24
                py-4
                sm:flex-row
                sm:items-center
                sm:px-custom-32
              "
            >
              {/* PAGINATION INFORMATION */}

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

              {/* PAGINATION CONTROLS */}

              <div className="flex flex-wrap items-center gap-3">
                {/* PAGE SIZE */}

                <select
                  value={pageSize}
                  onChange={(event) =>
                    handlePageSizeChange(
                      Number(event.target.value)
                    )
                  }
                  aria-label="Records per page"
                  className="
                    rounded-lg
                    border
                    border-neutralMed
                    bg-white
                    px-3
                    py-2
                    text-sm
                    text-mainPrimary
                    outline-none
                    focus:border-mainPrimary
                  "
                >
                  <option value={10}>10</option>

                  <option value={25}>25</option>

                  <option value={50}>50</option>
                </select>

                {/* PREVIOUS BUTTON */}

                <button
                  type="button"
                  disabled={
                    page <= 1 ||
                    releasedCreditsQuery.isFetching
                  }
                  onClick={() =>
                    handlePageChange(page - 1)
                  }
                  className="
                    inline-flex
                    cursor-pointer
                    items-center
                    gap-2
                    rounded-lg
                    border
                    border-neutralMed
                    px-4
                    py-2
                    text-sm
                    transition
                    hover:bg-neutralLight
                    disabled:cursor-not-allowed
                    disabled:opacity-50
                  "
                >
                  <ChevronLeft className="h-4 w-4" />

                  Previous
                </button>

                {/* CURRENT PAGE */}

                <div
                  className="
                    flex
                    min-w-10
                    items-center
                    justify-center
                    rounded-lg
                    bg-mainPrimary
                    px-custom-16
                    py-2
                    font-semibold
                    text-white
                  "
                >
                  {currentPage}
                </div>

                {/* NEXT BUTTON */}

                <button
                  type="button"
                  disabled={
                    page >= totalPages ||
                    releasedCreditsQuery.isFetching
                  }
                  onClick={() =>
                    handlePageChange(page + 1)
                  }
                  className="
                    inline-flex
                    cursor-pointer
                    items-center
                    gap-2
                    rounded-lg
                    border
                    border-neutralMed
                    px-4
                    py-2
                    text-sm
                    transition
                    hover:bg-neutralLight
                    disabled:cursor-not-allowed
                    disabled:opacity-50
                  "
                >
                  Next

                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
      </div>

      {/* ======================================
          RECEIPT PREVIEW MODAL
      ====================================== */}

      <ReceiptPreviewModal
        isOpen={selectedReceipt !== null}
        receiptUrl={selectedReceipt?.url ?? null}
        agentName={selectedReceipt?.agentName}
        onClose={() => setSelectedReceipt(null)}
      />
    </div>
  );
}