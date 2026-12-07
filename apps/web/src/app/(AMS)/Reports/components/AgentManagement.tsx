"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import type {
  AgentManagementLevel,
  AgentManagementStatus,
  AgentManagementParams,
  AgentManagementResponse,
} from "@repo/shared";

import { Printer } from "lucide-react";

import { useAgentManagement } from "@/hooks/reports/userReports";

import { getAgentManagementService } from "@/services/reports/reports.service";

import { useBodDashboardFilterOptions } from "@/hooks/bodDashboard/useBodDashboard";

// ================================================
// TYPES
// ================================================

type AgentRow =
  AgentManagementResponse["data"][number];

type AgentFilters = {
  month: number;
  year: number;
  level: AgentManagementLevel;
  status: AgentManagementStatus;
  branch: string;
};

type PrintReport = {
  agents: AgentRow[];
  filters: AgentFilters;
  generatedDate: string;
};

// ================================================
// CONSTANTS
// ================================================

const PAGE_SIZE = 10;

const PRINT_BATCH_SIZE = 100;

// ================================================
// PHILIPPINE CURRENT DATE
// ================================================

const getCurrentPhilippinePeriod = () => {
  const now = new Date(
    Date.now() + 8 * 60 * 60 * 1000
  );

  return {
    month: now.getUTCMonth() + 1,
    year: now.getUTCFullYear(),
  };
};

// ================================================
// DEFAULT FILTERS
// ================================================

const getDefaultFilters = (): AgentFilters => {
  const { month, year } =
    getCurrentPhilippinePeriod();

  return {
    month,
    year,
    level: "ALL",
    status: "ALL",
    branch: "ALL",
  };
};

const MONTH_OPTIONS = [
  { label: "January", value: 1 },
  { label: "February", value: 2 },
  { label: "March", value: 3 },
  { label: "April", value: 4 },
  { label: "May", value: 5 },
  { label: "June", value: 6 },
  { label: "July", value: 7 },
  { label: "August", value: 8 },
  { label: "September", value: 9 },
  { label: "October", value: 10 },
  { label: "November", value: 11 },
  { label: "December", value: 12 },
];

const getYearOptions = () => {
  const { year } =
    getCurrentPhilippinePeriod();

  return Array.from(
    {
      length: year - 2000 + 1,
    },
    (_, index) => year - index
  );
};

const BASE_QUERY_PARAMS = {
  period: "MONTHLY",
  company: "ALL",
} satisfies Pick<
  AgentManagementParams,
  "period" | "company"
>;

const LEVEL_OPTIONS: {
  label: string;
  value: AgentManagementLevel;
}[] = [
  { label: "All Levels", value: "ALL" },
  { label: "Level 1", value: "L1" },
  { label: "Level 2", value: "L2" },
  { label: "Level 3", value: "L3" },
];

const STATUS_OPTIONS: {
  label: string;
  value: AgentManagementStatus;
}[] = [
  { label: "All Status", value: "ALL" },
  { label: "Active", value: "ACTIVE" },
  { label: "Expired", value: "EXPIRED" },
  { label: "Suspended", value: "SUSPENDED" },
  { label: "Dropped", value: "DROPPED" },
  { label: "Removed", value: "REMOVE" },
];

// ================================================
// HELPERS
// ================================================

const formatMoney = (value: number) => {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
};

const getStatusClass = (status: string) => {
  switch (status) {
    case "ACTIVE":
      return "bg-green-100 text-green-700";

    case "EXPIRED":
      return "bg-orange-100 text-orange-700";

    case "SUSPENDED":
      return "bg-red-100 text-red-700";

    case "DROPPED":
      return "bg-gray-200 text-gray-700";

    case "REMOVE":
      return "bg-slate-200 text-slate-700";

    default:
      return "bg-neutralLight text-neutralPrimary";
  }
};

const getLevelLabel = (
  level: AgentManagementLevel
) => {
  return (
    LEVEL_OPTIONS.find(
      (option) => option.value === level
    )?.label ?? level
  );
};

const getStatusLabel = (
  status: AgentManagementStatus
) => {
  return (
    STATUS_OPTIONS.find(
      (option) => option.value === status
    )?.label ?? status
  );
};

const getMonthYearLabel = (
  month: number,
  year: number
) => {
  const monthLabel =
    MONTH_OPTIONS.find(
      (option) => option.value === month
    )?.label ?? "";

  return `${monthLabel} ${year}`;
};

const getGeneratedDate = () => {
  return new Date().toLocaleString("en-PH", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Manila",
  });
};

// ================================================
// REUSABLE AGENT TABLE
// ================================================

function AgentTable({
  agents,
}: {
  agents: AgentRow[];
}) {
  return (
    <table
      className="
        agent-report-table
        w-full
        min-w-275
        border-collapse
        print:min-w-0
      "
    >
      <thead className="bg-neutralLight">
        <tr>
          {[
            "Name",
            "Level",
            "Upline",
            "Branch",
            "Status",
            "Sales",
            "Commission",
          ].map((heading) => (
            <th
              key={heading}
              className="
                px-custom-16
                py-custom-16
                text-left
                text-sm
                font-semibold
                text-mainPrimary
                whitespace-nowrap
              "
            >
              {heading}
            </th>
          ))}
        </tr>
      </thead>

      <tbody>
        {agents.length === 0 ? (
          <tr>
            <td
              colSpan={7}
              className="
                py-custom-32
                text-center
                text-sm
                text-neutralPrimary
              "
            >
              No agents found.
            </td>
          </tr>
        ) : (
          agents.map((agent) => (
            <tr
              key={agent.id}
              className="
                border-b
                border-neutralMed
                hover:bg-neutralLight
                print:break-inside-avoid
              "
            >
              {/* NAME */}

              <td className="px-custom-16 py-custom-16 text-sm font-semibold">
                {agent.name}
              </td>

              {/* LEVEL */}

              <td className="px-custom-16 py-custom-16 text-sm">
                {agent.level}
              </td>

              {/* UPLINE */}

              <td className="px-custom-16 py-custom-16 text-sm">
                {agent.upline?.name ?? "-"}
              </td>

              {/* BRANCH */}

              <td className="px-custom-16 py-custom-16 text-sm">
                {agent.branch?.branchName ?? "-"}
              </td>

              {/* STATUS */}

              <td className="px-custom-16 py-custom-16">
                <span
                  className={`
                    status-print
                    inline-flex
                    rounded-full
                    px-custom-16
                    py-1
                    text-xs
                    font-semibold
                    whitespace-nowrap
                    ${getStatusClass(agent.status)}
                  `}
                >
                  {agent.status}
                </span>
              </td>

              {/* SALES */}

              <td className="px-custom-16 py-custom-16 text-sm whitespace-nowrap">
                {formatMoney(agent.sales)}
              </td>

              {/* COMMISSION */}

              <td className="px-custom-16 py-custom-16 text-sm font-semibold whitespace-nowrap">
                {formatMoney(agent.commission)}
              </td>
            </tr>
          ))
        )}
      </tbody>
    </table>
  );
}

// ================================================
// PRINT REPORT
// ================================================

function AgentPrintReport({
  report,
}: {
  report: PrintReport;
}) {
  const totals = report.agents.reduce(
    (result, agent) => ({
      sales: result.sales + agent.sales,
      commission:
        result.commission + agent.commission,
    }),
    {
      sales: 0,
      commission: 0,
    }
  );

  return (
    <div className="hidden print:block print:w-full">

      {/* ========================================= */}
      {/* REPORT HEADER */}
      {/* ========================================= */}

      <div className="mb-6">

        <div className="text-center">

          <h1 className="text-xl font-bold">
            AGENT MANAGEMENT SYSTEM
          </h1>

          <h2 className="mt-2 text-base font-bold">
            AGENT MANAGEMENT REPORT
          </h2>

        </div>

        <div className="mt-6 grid grid-cols-2 gap-x-10 gap-y-2 text-xs">

          <div>
            <strong>Period:</strong>{" "}

            {getMonthYearLabel(
              report.filters.month,
              report.filters.year
            )}
          </div>

          <div>
            <strong>Company:</strong> All Companies
          </div>

          <div>
            <strong>Branch:</strong>{" "}

            {report.filters.branch === "ALL"
              ? "All Branches"
              : report.filters.branch}
          </div>

          <div>
            <strong>Level:</strong>{" "}

            {getLevelLabel(report.filters.level)}
          </div>

          <div>
            <strong>Status:</strong>{" "}

            {getStatusLabel(report.filters.status)}
          </div>

          <div>
            <strong>Generated:</strong>{" "}

            {report.generatedDate}
          </div>

        </div>

        <div className="mt-4 border-b border-black" />

      </div>

      {/* ========================================= */}
      {/* REPORT TABLE */}
      {/* ========================================= */}

      <div className="w-full print:overflow-visible">

        <AgentTable agents={report.agents} />

      </div>

      {/* ========================================= */}
      {/* REPORT TOTALS */}
      {/* ========================================= */}

      <div
        className="
          mt-5
          border-t
          border-black
          pt-3
          text-xs
          print:break-inside-avoid
        "
      >
        <div className="grid grid-cols-2 gap-2">

          <p>
            <strong>Records Printed:</strong>{" "}
            {report.agents.length}
          </p>

          <p>
            <strong>Total Matching Agents:</strong>{" "}
            {report.agents.length}
          </p>

          <p>
            <strong>Total Sales:</strong>{" "}
            {formatMoney(totals.sales)}
          </p>

          <p>
            <strong>Total Commission:</strong>{" "}
            {formatMoney(totals.commission)}
          </p>

        </div>
      </div>

    </div>
  );
}

// ================================================
// MAIN COMPONENT
// ================================================

export default function AgentManagement() {

  // ==============================================
  // PAGINATION
  // ==============================================

  const [page, setPage] = useState(1);

  // ==============================================
  // FILTER STATES
  // ==============================================

  const [selectedFilters, setSelectedFilters] =
    useState<AgentFilters>(getDefaultFilters);

  const [appliedFilters, setAppliedFilters] =
    useState<AgentFilters>(getDefaultFilters);

  const yearOptions = getYearOptions();

  // ==============================================
  // BRANCH OPTIONS
  //
  // React hooks must be inside the component.
  // ==============================================

  const {
    data: filterOptions,
    isLoading: isBranchLoading,
    isError: isBranchError,
  } = useBodDashboardFilterOptions();

  const branches =
    filterOptions?.branches ?? [];

  // ==============================================
  // PRINT STATES
  // ==============================================

  const [isPreparingPrint, setIsPreparingPrint] =
    useState(false);

  const [printReport, setPrintReport] =
    useState<PrintReport | null>(null);

  const [printError, setPrintError] =
    useState<string | null>(null);

  const printRequestRef = useRef(0);

  // ==============================================
  // FETCH AGENTS
  // ==============================================

  const {
    data,
    isLoading,
    isFetching,
    isError,
  } = useAgentManagement({
    ...BASE_QUERY_PARAMS,
    ...appliedFilters,
    page,
    pageSize: PAGE_SIZE,
  });

  const agents = data?.data ?? [];

  const totalPages = data?.totalPages ?? 0;

  const totalAgents = data?.total ?? 0;

  // ==============================================
  // APPLY FILTERS
  // ==============================================

  const handleApplyFilters = () => {
    setPage(1);

    setAppliedFilters({
      ...selectedFilters,
    });
  };

  // ==============================================
  // PREPARE PRINT REPORT
  // ==============================================

  const handlePrint = async () => {
    if (
      isPreparingPrint ||
      isFetching ||
      isError ||
      !data
    ) {
      return;
    }

    const requestId = ++printRequestRef.current;

    setIsPreparingPrint(true);
    setPrintError(null);
    setPrintReport(null);

    // Capture applied filters to keep the
    // report consistent throughout the request.

    const filters: AgentFilters = {
      ...appliedFilters,
    };

    try {

      // ==========================================
      // FETCH FIRST PAGE
      // ==========================================

      const firstResponse =
        await getAgentManagementService({
          ...BASE_QUERY_PARAMS,
          ...filters,
          page: 1,
          pageSize: PRINT_BATCH_SIZE,
        });

      if (
        requestId !== printRequestRef.current
      ) {
        return;
      }

      if (
        firstResponse.total > 0 &&
        firstResponse.data.length === 0
      ) {
        throw new Error(
          "The API returned no records for the report."
        );
      }

      const allAgents: AgentRow[] = [
        ...firstResponse.data,
      ];

      const reportTotalPages =
        firstResponse.totalPages;

      // ==========================================
      // FETCH REMAINING PAGES
      // ==========================================

      for (
        let currentPage = 2;
        currentPage <= reportTotalPages;
        currentPage++
      ) {
        const response =
          await getAgentManagementService({
            ...BASE_QUERY_PARAMS,
            ...filters,
            page: currentPage,
            pageSize: PRINT_BATCH_SIZE,
          });

        if (
          requestId !== printRequestRef.current
        ) {
          return;
        }

        if (response.data.length === 0) {
          throw new Error(
            `Missing report data on page ${currentPage}.`
          );
        }

        allAgents.push(...response.data);
      }

      // ==========================================
      // REMOVE DUPLICATES
      // ==========================================

      const uniqueAgents = Array.from(
        new Map(
          allAgents.map((agent) => [
            agent.id,
            agent,
          ])
        ).values()
      );

      // ==========================================
      // VALIDATE REPORT COMPLETENESS
      // ==========================================

      if (
        uniqueAgents.length !== firstResponse.total
      ) {
        throw new Error(
          `Incomplete report: loaded ${uniqueAgents.length} of ${firstResponse.total} agents.`
        );
      }

      if (
        requestId !== printRequestRef.current
      ) {
        return;
      }

      // ==========================================
      // SAVE REPORT
      // ==========================================

      setPrintReport({
        agents: uniqueAgents,
        filters,
        generatedDate: getGeneratedDate(),
      });

    } catch (error) {

      if (
        requestId !== printRequestRef.current
      ) {
        return;
      }

      console.error(
        "Failed to prepare agent report:",
        error
      );

      setPrintError(
        error instanceof Error
          ? error.message
          : "Unable to prepare the report."
      );

      setIsPreparingPrint(false);
    }
  };

  // ==============================================
  // INVALIDATE REQUEST ON UNMOUNT
  // ==============================================

  useEffect(() => {
    return () => {
      printRequestRef.current += 1;
    };
  }, []);

  // ==============================================
  // PRINT AFTER REPORT RENDERS
  // ==============================================

  useEffect(() => {
    if (!isPreparingPrint || !printReport) {
      return;
    }

    let secondFrame: number | undefined;

    const firstFrame =
      requestAnimationFrame(() => {
        secondFrame =
          requestAnimationFrame(() => {
            window.print();
          });
      });

    return () => {
      cancelAnimationFrame(firstFrame);

      if (secondFrame !== undefined) {
        cancelAnimationFrame(secondFrame);
      }
    };
  }, [
    isPreparingPrint,
    printReport,
  ]);

  // ==============================================
  // RESET STATE AFTER PRINTING
  // ==============================================

  useEffect(() => {
    const handleAfterPrint = () => {
      setIsPreparingPrint(false);
      setPrintReport(null);
    };

    window.addEventListener(
      "afterprint",
      handleAfterPrint
    );

    return () => {
      window.removeEventListener(
        "afterprint",
        handleAfterPrint
      );
    };
  }, []);

  // ==============================================
  // RENDER
  // ==============================================

  return (
    <section
      id="agent-management-print"
      data-print-ready={printReport !== null}
      className="
        mt-custom-32
        overflow-hidden
        rounded-2xl
        border
        border-neutralMed
        bg-white
        shadow-sm

        print:m-0
        print:p-0
        print:w-full
        print:overflow-visible
        print:rounded-none
        print:border-0
        print:shadow-none
      "
    >

      {/* ========================================= */}
      {/* SCREEN HEADER */}
      {/* ========================================= */}

      <div
        className="
          print:hidden
          my-custom-16
          mx-custom-24
          flex
          flex-col
          gap-custom-16
          sm:flex-row
          sm:items-center
          sm:justify-between
        "
      >
        <div>

          <h2 className="text-base font-bold text-mainPrimary">
            Agent Management
          </h2>

          <p className="mt-1 text-xs text-neutralPrimary">
            Manage agents filtered by month, year,
            level, status and branch.
          </p>

          <p className="mt-2 text-xs text-neutralPrimary">

            Sales and commissions for{" "}

            <span className="font-semibold text-mainPrimary">
              {getMonthYearLabel(
                appliedFilters.month,
                appliedFilters.year
              )}
            </span>

            {" · "}

            <span className="font-semibold text-mainPrimary">
              {appliedFilters.branch === "ALL"
                ? "All Branches"
                : appliedFilters.branch}
            </span>

          </p>

        </div>

        {/* PRINT BUTTON */}

        <button
          type="button"
          onClick={handlePrint}
          disabled={
            isLoading ||
            isFetching ||
            isError ||
            isPreparingPrint ||
            !data
          }
          className="
            flex
            items-center
            justify-center
            gap-custom-8
            rounded-lg
            bg-mainPrimary
            px-custom-16
            py-custom-8
            text-sm
            font-semibold
            text-white
            cursor-pointer
            hover:bg-lightPrimary
            disabled:cursor-not-allowed
            disabled:opacity-50
          "
        >
          <Printer size={16} />

          {isPreparingPrint
            ? "Preparing Report..."
            : "Print Report"}
        </button>

      </div>

      {/* ========================================= */}
      {/* PRINT ERROR */}
      {/* ========================================= */}

      {printError && (
        <div
          className="
            print:hidden
            mx-custom-24
            mb-4
            rounded-lg
            border
            border-red-200
            bg-red-50
            p-3
            text-sm
            text-red-700
          "
        >
          {printError}
        </div>
      )}

      {/* ========================================= */}
      {/* FILTERS */}
      {/* ========================================= */}

      <div
        className="
          print:hidden
          flex
          flex-wrap
          items-end
          gap-custom-16
          border-b
          border-neutralMed
          bg-neutralLight
          p-custom-24
        "
      >

        {/* ========================================= */}
        {/* LEVEL */}
        {/* ========================================= */}

        <div className="flex min-w-44 flex-col gap-custom-8">

          <label
            htmlFor="agent-management-level"
            className="text-xs text-neutralPrimary"
          >
            Level
          </label>

          <select
            id="agent-management-level"
            value={selectedFilters.level}
            disabled={isPreparingPrint}
            onChange={(event) =>
              setSelectedFilters((previous) => ({
                ...previous,
                level: event.target
                  .value as AgentManagementLevel,
              }))
            }
            className="
              rounded-lg
              border
              border-neutralMed
              bg-white
              px-custom-16
              py-custom-8
              text-sm
              cursor-pointer
              disabled:opacity-50
            "
          >
            {LEVEL_OPTIONS.map((option) => (
              <option
                key={option.value}
                value={option.value}
              >
                {option.label}
              </option>
            ))}
          </select>

        </div>

        {/* ========================================= */}
        {/* STATUS */}
        {/* ========================================= */}

        <div className="flex min-w-44 flex-col gap-custom-8">

          <label
            htmlFor="agent-management-status"
            className="text-xs text-neutralPrimary"
          >
            Status
          </label>

          <select
            id="agent-management-status"
            value={selectedFilters.status}
            disabled={isPreparingPrint}
            onChange={(event) =>
              setSelectedFilters((previous) => ({
                ...previous,
                status: event.target
                  .value as AgentManagementStatus,
              }))
            }
            className="
              rounded-lg
              border
              border-neutralMed
              bg-white
              px-custom-16
              py-custom-8
              text-sm
              cursor-pointer
              disabled:opacity-50
            "
          >
            {STATUS_OPTIONS.map((option) => (
              <option
                key={option.value}
                value={option.value}
              >
                {option.label}
              </option>
            ))}
          </select>

        </div>

        {/* ========================================= */}
        {/* MONTH */}
        {/* ========================================= */}

        <div className="flex min-w-44 flex-col gap-custom-8">

          <label
            htmlFor="agent-management-month"
            className="text-xs text-neutralPrimary"
          >
            Month
          </label>

          <select
            id="agent-management-month"
            value={selectedFilters.month}
            disabled={isPreparingPrint}
            onChange={(event) =>
              setSelectedFilters((previous) => ({
                ...previous,
                month: Number(event.target.value),
              }))
            }
            className="
              rounded-lg
              border
              border-neutralMed
              bg-white
              px-custom-16
              py-custom-8
              text-sm
              cursor-pointer
              disabled:opacity-50
            "
          >
            {MONTH_OPTIONS.map((option) => (
              <option
                key={option.value}
                value={option.value}
              >
                {option.label}
              </option>
            ))}
          </select>

        </div>

        {/* ========================================= */}
        {/* YEAR */}
        {/* ========================================= */}

        <div className="flex min-w-44 flex-col gap-custom-8">

          <label
            htmlFor="agent-management-year"
            className="text-xs text-neutralPrimary"
          >
            Year
          </label>

          <select
            id="agent-management-year"
            value={selectedFilters.year}
            disabled={isPreparingPrint}
            onChange={(event) =>
              setSelectedFilters((previous) => ({
                ...previous,
                year: Number(event.target.value),
              }))
            }
            className="
              rounded-lg
              border
              border-neutralMed
              bg-white
              px-custom-16
              py-custom-8
              text-sm
              cursor-pointer
              disabled:opacity-50
            "
          >
            {yearOptions.map((year) => (
              <option
                key={year}
                value={year}
              >
                {year}
              </option>
            ))}
          </select>

        </div>

        {/* ========================================= */}
        {/* BRANCH */}
        {/* ========================================= */}

        <div className="flex min-w-44 flex-col gap-custom-8">

          <label
            htmlFor="agent-management-branch"
            className="text-xs text-neutralPrimary"
          >
            Branch
          </label>

          <select
            id="agent-management-branch"
            value={selectedFilters.branch}
            disabled={
              isPreparingPrint ||
              isBranchLoading ||
              isBranchError
            }
            onChange={(event) =>
              setSelectedFilters((previous) => ({
                ...previous,
                branch: event.target.value,
              }))
            }
            className="
              rounded-lg
              border
              border-neutralMed
              bg-white
              px-custom-16
              py-custom-8
              text-sm
              cursor-pointer
              disabled:opacity-50
              disabled:cursor-not-allowed
            "
          >
            <option value="ALL">

              {isBranchLoading
                ? "Loading branches..."
                : isBranchError
                  ? "Unable to load branches"
                  : "All Branches"}

            </option>

            {branches.map((branch) => (
              <option
                key={branch.branchCode}
                value={branch.branchCode}
              >
                {branch.branchCode}
              </option>
            ))}

          </select>

        </div>

        {/* ========================================= */}
        {/* APPLY FILTERS */}
        {/* ========================================= */}

        <button
          type="button"
          onClick={handleApplyFilters}
          disabled={
            isFetching ||
            isPreparingPrint
          }
          className="
            min-w-40
            rounded-lg
            bg-mainPrimary
            px-custom-24
            py-custom-8
            text-sm
            font-semibold
            text-white
            cursor-pointer
            hover:bg-lightPrimary
            disabled:opacity-50
            disabled:cursor-not-allowed
          "
        >
          {isFetching
            ? "Applying..."
            : "Apply Filters"}
        </button>

      </div>

      {/* ========================================= */}
      {/* SCREEN TABLE */}
      {/* ========================================= */}

      <div className="print:hidden w-full overflow-x-auto">

        {isLoading ? (

          <div className="py-10 text-center text-sm text-neutralPrimary">
            Loading agents...
          </div>

        ) : isError ? (

          <div className="py-10 text-center text-sm text-red-600">
            Failed to load agents.
          </div>

        ) : (

          <AgentTable agents={agents} />

        )}

      </div>

      {/* ========================================= */}
      {/* PRINT REPORT */}
      {/* ========================================= */}

      {printReport && (
        <AgentPrintReport report={printReport} />
      )}

      {/* ========================================= */}
      {/* PAGINATION */}
      {/* ========================================= */}

      <div
        className="
          print:hidden
          flex
          flex-col
          gap-custom-16
          border-t
          border-neutralMed
          p-custom-24
          sm:flex-row
          sm:items-center
          sm:justify-between
        "
      >

        <p className="text-sm text-neutralPrimary">

          Page {data?.page ?? page} of{" "}
          {Math.max(totalPages, 1)}

          {" · "}

          {totalAgents} agents

        </p>

        <div className="flex flex-wrap items-center gap-custom-8">

          {/* PREVIOUS */}

          <button
            type="button"
            disabled={
              page <= 1 ||
              isFetching ||
              isPreparingPrint
            }
            onClick={() =>
              setPage((previous) =>
                Math.max(previous - 1, 1)
              )
            }
            className="
              rounded-lg
              border
              border-neutralMed
              px-custom-16
              py-custom-8
              text-sm
              cursor-pointer
              disabled:cursor-not-allowed
              disabled:opacity-50
            "
          >
            Previous
          </button>

          {/* PAGE NUMBERS */}

          {Array.from({
            length: totalPages,
          }).map((_, index) => {
            const pageNumber = index + 1;

            return (
              <button
                key={pageNumber}
                type="button"
                disabled={
                  isFetching ||
                  isPreparingPrint
                }
                onClick={() =>
                  setPage(pageNumber)
                }
                className={`
                  h-10
                  w-10
                  rounded-lg
                  text-sm
                  font-semibold
                  cursor-pointer
                  disabled:cursor-not-allowed
                  disabled:opacity-50

                  ${
                    page === pageNumber
                      ? "bg-mainPrimary text-white"
                      : "border border-neutralMed bg-white"
                  }
                `}
              >
                {pageNumber}
              </button>
            );
          })}

          {/* NEXT */}

          <button
            type="button"
            disabled={
              page >= totalPages ||
              isFetching ||
              isPreparingPrint
            }
            onClick={() =>
              setPage((previous) =>
                Math.min(
                  previous + 1,
                  Math.max(totalPages, 1)
                )
              )
            }
            className="
              rounded-lg
              border
              border-neutralMed
              px-custom-16
              py-custom-8
              text-sm
              cursor-pointer
              disabled:cursor-not-allowed
              disabled:opacity-50
            "
          >
            Next
          </button>

        </div>

      </div>

    </section>
  );
}