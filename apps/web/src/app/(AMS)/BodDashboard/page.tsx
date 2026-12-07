"use client";

import {
  useMemo,
  useState,
} from "react";

import {
  CircleDollarSign,
  Landmark,
  RefreshCw,
  UserCheck,
  Users,
} from "lucide-react";

import type {
  BodDashboardFilters,
  DashboardPeriod,
  DateRange,
} from "@repo/shared";

import {
  useBodDashboardOverview,
  useCommissionPayoutsTrend,
  useLoanCommissionTrend,
  useBodDashboardFilterOptions,
  useBodDashboardFinancialOverview,
  useBodDashboardLocationPerformance,
  useBodDashboardRecruitmentOverview,
} from "@/hooks/bodDashboard/useBodDashboard";

import DateRangePicker from "@/components/DateRangePicker";

// EXISTING DASHBOARD COMPONENTS

import DashboardMetricCard from "./components/DashboardMetricCard";
import AgentStatusChart from "./components/AgentStatusChart";
import AgentLevelChart from "./components/AgentLevelChart";
// import TopPerformingAgents from "./components/TopPerformingAgent";

import CommissionPayoutsTrend from "./components/CommissionPayoutTrend";
import LoanDisbursementCommissionChart from "./components/LoanDisbursementCommissionChart";

// NEW DASHBOARD COMPONENTS

import CommissionFinancialOverview from "./components/CommissionFinancialOverview";
import LocationPerformance from "./components/LocationPerformance";
import AgentRecruitmentOverview from "./components/AgentRecruitmentOverview";


// =====================================================
// PERIOD BUTTONS
// =====================================================

const periods: {
  label: string;
  value: DashboardPeriod;
}[] = [
  { label: "Daily", value: "DAILY" },
  { label: "Weekly", value: "WEEKLY" },
  { label: "Monthly", value: "MONTHLY" },
  { label: "Annual", value: "ANNUAL" },
  { label: "Select Year", value: "YEARLY" },
  { label: "Date Range", value: "CUSTOM" },
];


// =====================================================
// YEAR OPTIONS
// =====================================================

const currentYear = Number(
  new Intl.DateTimeFormat("en-PH", {
    year: "numeric",
    timeZone: "Asia/Manila",
  }).format(new Date())
);

const yearOptions = Array.from(
  { length: currentYear - 2000 + 1 },
  (_, index) => currentYear - index
);


// =====================================================
// FORMAT DATE
// =====================================================

const formatDate = (date: Date) => {
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "Asia/Manila",
  });
};


// =====================================================
// PARSE LOCAL CALENDAR DATE
//
// Used by DateRangePicker.
// Avoid new Date("YYYY-MM-DD") because that parses
// the string as UTC instead of a local calendar date.
// =====================================================

const parseLocalDate = (value: string): Date => {

  const [year, month, day] =
    value.split("-").map(Number);

  return new Date(
    year,
    month - 1,
    day
  );
};


// =====================================================
// FRONTEND DATE RANGE
//
// Fallback display while waiting for the backend.
// =====================================================

const PH_OFFSET = 8 * 60 * 60 * 1000;

const createPhilippineDate = (
  year: number,
  month: number,
  day: number
) => {

  return new Date(
    Date.UTC(year, month, day) - PH_OFFSET
  );
};


const getPeriodRange = (
  filters: BodDashboardFilters
): {
  start: Date;
  end: Date;
} | null => {

  const now = new Date(
    Date.now() + PH_OFFSET
  );

  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  const day = now.getUTCDate();

  switch (filters.period) {

    // -------------------------------------------------
    // DAILY
    // -------------------------------------------------

    case "DAILY": {

      return {

        start: createPhilippineDate(
          year,
          month,
          day
        ),

        end: new Date(
          createPhilippineDate(
            year,
            month,
            day + 1
          ).getTime() - 1
        ),

      };
    }


    // -------------------------------------------------
    // WEEKLY
    // -------------------------------------------------

    case "WEEKLY": {

      const daysFromMonday =
        (now.getUTCDay() + 6) % 7;

      return {

        start: createPhilippineDate(
          year,
          month,
          day - daysFromMonday
        ),

        end: new Date(
          createPhilippineDate(
            year,
            month,
            day - daysFromMonday + 7
          ).getTime() - 1
        ),

      };
    }


    // -------------------------------------------------
    // MONTHLY
    // -------------------------------------------------

    case "MONTHLY": {

      return {

        start: createPhilippineDate(
          year,
          month,
          1
        ),

        end: new Date(
          createPhilippineDate(
            year,
            month + 1,
            1
          ).getTime() - 1
        ),

      };
    }


    // -------------------------------------------------
    // ANNUAL / SELECTED YEAR
    // -------------------------------------------------

    case "ANNUAL":
    case "YEARLY": {

      const selectedYear =
        filters.period === "YEARLY"
          ? filters.year
          : year;

      if (
        selectedYear === undefined ||
        !Number.isInteger(selectedYear) ||
        selectedYear < 2000 ||
        selectedYear > 2100
      ) {
        return null;
      }

      return {

        start: createPhilippineDate(
          selectedYear,
          0,
          1
        ),

        end: new Date(
          createPhilippineDate(
            selectedYear + 1,
            0,
            1
          ).getTime() - 1
        ),

      };
    }


    // -------------------------------------------------
    // CUSTOM DATE RANGE
    // -------------------------------------------------

    case "CUSTOM": {

      if (
        !filters.startDate ||
        !filters.endDate ||
        filters.startDate > filters.endDate
      ) {
        return null;
      }

      return {

        start: new Date(
          `${filters.startDate}T00:00:00.000+08:00`
        ),

        end: new Date(
          `${filters.endDate}T23:59:59.999+08:00`
        ),

      };
    }

    default:
      return null;
  }
};


// =====================================================
// FORMAT NUMBER
// =====================================================

const formatNumber = (value: number) => {
  return value.toLocaleString("en-PH");
};


// =====================================================
// FORMAT PESO
// =====================================================

const formatPesoCompact = (value: number) => {

  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
};


// =====================================================
// FORMAT PERCENTAGE CHANGE
// =====================================================

const formatChange = (
  value: number | undefined
) => {

  if (value === undefined) {
    return "No comparison";
  }

  if (value === 0) {
    return "0.0%";
  }

  const arrow =
    value > 0 ? "↑" : "↓";

  return `${arrow} ${Math.abs(value).toFixed(1)}%`;
};


// =====================================================
// DASHBOARD
// =====================================================

export default function BodDashboard() {


  // ===================================================
  // FILTER STATE
  // ===================================================

  const [filters, setFilters] =
    useState<BodDashboardFilters>({
      period: "MONTHLY",
      company: "ALL",
      branch: "ALL",
      year: currentYear,
      startDate: undefined,
      endDate: undefined,
    });


  // ===================================================
  // DATE RANGE VALIDATION
  // ===================================================

  const isValidDateRange = Boolean(
    filters.startDate &&
    filters.endDate &&
    filters.startDate <= filters.endDate
  );

  const isValidDashboardFilter =
    filters.period === "CUSTOM"
      ? isValidDateRange
      : filters.period === "YEARLY"
        ? Number.isInteger(filters.year) &&
          Number(filters.year) >= 2000 &&
          Number(filters.year) <= 2100
        : true;


  // ===================================================
  // DATE RANGE PICKER VALUE
  //
  // Memoized to prevent the DateRangePicker useEffect
  // from resetting its internal state on every render.
  // ===================================================

  const datePickerValue = useMemo<Date[]>(() => {

    if (
      !filters.startDate ||
      !filters.endDate
    ) {
      return [];
    }

    return [
      parseLocalDate(filters.startDate),
      parseLocalDate(filters.endDate),
    ];

  }, [
    filters.startDate,
    filters.endDate,
  ]);


  // ===================================================
  // RETRIEVE COMPANY AND BRANCH OPTIONS
  // ===================================================

  const {
    data: filterOptions,
    isLoading: isFilterOptionsLoading,
    isFetching: isFilterOptionsFetching,
    isError: isFilterOptionsError,
    refetch: refetchFilterOptions,
  } = useBodDashboardFilterOptions();


  // ===================================================
  // COMPANY OPTIONS
  // ===================================================

  const companies =
    filterOptions?.companies ?? [];


  // ===================================================
  // FILTER BRANCHES BY SELECTED COMPANY
  // ===================================================

  const branches = useMemo(() => {

    const allBranches =
      filterOptions?.branches ?? [];

    if (
      !filters.company ||
      filters.company === "ALL"
    ) {
      return allBranches;
    }

    return allBranches.filter(
      (branch) =>
        branch.companyId === filters.company
    );

  }, [
    filterOptions,
    filters.company,
  ]);


  // ===================================================
  // BUSINESS OVERVIEW QUERY
  // ===================================================

  const {
    data: dashboard,
    isLoading: isDashboardLoading,
    isFetching: isDashboardFetching,
    isError: isDashboardError,
    refetch: refetchDashboard,
    dataUpdatedAt,
  } = useBodDashboardOverview(filters);


  // ===================================================
  // COMMISSION FINANCIAL OVERVIEW QUERY
  // ===================================================

  const {
    data: financialOverview,
    isLoading: isFinancialOverviewLoading,
    isFetching: isFinancialOverviewFetching,
    isError: isFinancialOverviewError,
    refetch: refetchFinancialOverview,
  } = useBodDashboardFinancialOverview(filters);


  // ===================================================
  // COMPANY AND BRANCH PERFORMANCE QUERY
  // ===================================================

  const {
    data: locationPerformance,
    isLoading: isLocationPerformanceLoading,
    isFetching: isLocationPerformanceFetching,
    isError: isLocationPerformanceError,
    refetch: refetchLocationPerformance,
  } = useBodDashboardLocationPerformance(filters);


  // ===================================================
  // AGENT RECRUITMENT AND GROWTH QUERY
  // ===================================================

  const {
    data: recruitmentOverview,
    isLoading: isRecruitmentOverviewLoading,
    isFetching: isRecruitmentOverviewFetching,
    isError: isRecruitmentOverviewError,
    refetch: refetchRecruitmentOverview,
  } = useBodDashboardRecruitmentOverview(filters);


  // ===================================================
  // DISPLAY DATE RANGE
  // ===================================================

  const dateRange = !isValidDashboardFilter
    ? null
    : dashboard?.range
      ? {
          start: new Date(dashboard.range.start),
          end: new Date(dashboard.range.end),
        }
      : getPeriodRange(filters);


  // ===================================================
  // READABLE PERIOD LABEL
  // ===================================================

  // const performancePeriodLabel =
  //   useMemo(() => {

  //     switch (filters.period) {

  //       case "DAILY":
  //         return "today";

  //       case "WEEKLY":
  //         return "this week";

  //       case "MONTHLY":
  //         return "this month";

  //       case "ANNUAL":
  //         return "this year";

  //       case "YEARLY":
  //         return `the year ${filters.year ?? currentYear}`;

  //       case "CUSTOM":
  //         return "the selected date range";

  //       default:
  //         return "the selected period";
  //     }

  //   }, [
  //     filters.period,
  //     filters.year,
  //   ]);


  // ===================================================
  // ANNUAL TREND YEAR
  //
  // Existing trend endpoints currently accept year only.
  // ===================================================

  const year =
    filters.period === "YEARLY"
      ? filters.year ?? currentYear
      : currentYear;


  // ===================================================
  // COMMISSION PAYOUTS TREND
  // ===================================================

  const {
    data: commissionPayoutData,
    isLoading: isCommissionPayoutLoading,
    isFetching: isCommissionPayoutFetching,
    refetch: refetchCommissionPayout,
  } = useCommissionPayoutsTrend(year);


  // ===================================================
  // LOAN DISBURSEMENTS VS COMMISSION PAYOUTS
  // ===================================================

  const {
    data: loanCommissionData,
    isLoading: isLoanCommissionLoading,
    isFetching: isLoanCommissionFetching,
    refetch: refetchLoanCommission,
  } = useLoanCommissionTrend(year);


  // ===================================================
  // COMBINED DASHBOARD FETCHING STATE
  // ===================================================

  const isAnyDashboardFetching =
    isFilterOptionsFetching ||
    (
      isValidDashboardFilter &&
      (
        isDashboardFetching ||
        isFinancialOverviewFetching ||
        isLocationPerformanceFetching ||
        isRecruitmentOverviewFetching ||
        isCommissionPayoutFetching ||
        isLoanCommissionFetching
      )
    );


  // ===================================================
  // LAST SUCCESSFUL BUSINESS OVERVIEW UPDATE
  // ===================================================

  const lastUpdated =
    dataUpdatedAt
      ? new Date(dataUpdatedAt)
      : null;


  // ===================================================
  // FILTER HANDLERS
  // ===================================================

  const handlePeriodChange = (
    period: DashboardPeriod
  ) => {

    setFilters((prev) => ({
      ...prev,
      period,
    }));
  };


  const handleYearChange = (
    year: number
  ) => {

    setFilters((prev) => ({
      ...prev,
      year,
    }));
  };


  const handleDateRangeChange = (
    range: DateRange
  ) => {

    setFilters((prev) => ({
      ...prev,
      startDate: range.startDate,
      endDate: range.endDate,
    }));
  };


  const handleCompanyChange = (
    company: string
  ) => {

    setFilters((previous) => ({
      ...previous,
      company,
      branch: "ALL",
    }));
  };


  const handleBranchChange = (
    branch: string
  ) => {

    setFilters((previous) => ({
      ...previous,
      branch,
    }));
  };


  // ===================================================
  // MANUAL REFRESH
  // ===================================================

  const handleRefresh = async () => {

    await Promise.all([

      // FILTER OPTIONS

      refetchFilterOptions(),

      ...(isValidDashboardFilter
        ? [

            // BUSINESS OVERVIEW

            refetchDashboard(),

            // COMMISSION FINANCIAL OVERVIEW

            refetchFinancialOverview(),

            // COMPANY AND BRANCH PERFORMANCE

            refetchLocationPerformance(),

            // AGENT RECRUITMENT AND GROWTH

            refetchRecruitmentOverview(),

            // EXISTING ANNUAL TRENDS

            refetchCommissionPayout(),

            refetchLoanCommission(),

          ]
        : []),

    ]);
  };


  // ===================================================
  // RETURN
  // ===================================================

  return (
    <div
      className="
        min-h-screen
        w-full
        px-custom-32
        py-custom-32
      "
    >

      {/* ================================================= */}
      {/* DASHBOARD CONTROLS */}
      {/* ================================================= */}

      <section
        className="
          w-full
          rounded-2xl
          border
          border-neutralMed
          bg-white
          p-custom-32
          shadow-sm
        "
      >

        {/* =============================================== */}
        {/* TOP HEADER */}
        {/* =============================================== */}

        <div
          className="
            flex
            flex-col
            gap-custom-16
            lg:flex-row
            lg:items-start
            lg:justify-between
          "
        >

          {/* LEFT */}

          <div className="flex flex-col gap-custom-8">

            <h1 className="text-mdHeader font-bold text-mainPrimary">
              Dashboard
            </h1>

            <p className="text-sm text-neutralPrimary">

              {dateRange ? (

                <>
                  {formatDate(dateRange.start)}

                  {" – "}

                  {formatDate(dateRange.end)}
                </>

              ) : (

                "Select a date range to view dashboard information."

              )}

            </p>

          </div>


          {/* RIGHT */}

          <div
            className="
              flex
              flex-col
              items-start
              gap-custom-8
              lg:items-end
            "
          >

            <div className="flex items-center gap-custom-8">

              <button
                type="button"
                onClick={handleRefresh}
                disabled={isAnyDashboardFetching}
                className="
                  flex
                  items-center
                  justify-center
                  gap-custom-8
                  rounded-lg
                  border
                  border-neutralMed
                  bg-white
                  px-custom-16
                  py-custom-8
                  text-sm
                  font-semibold
                  text-mainPrimary
                  cursor-pointer
                  transition
                  duration-150
                  hover:bg-neutralLight
                  disabled:cursor-not-allowed
                  disabled:opacity-50
                "
              >

                <RefreshCw
                  size={16}
                  className={
                    isAnyDashboardFetching
                      ? "animate-spin"
                      : ""
                  }
                />

                Refresh

              </button>

            </div>


            <p
              className="text-xs text-neutralPrimary"
              aria-live="polite"
            >

              {isAnyDashboardFetching
                ? "Updating dashboard..."
                : lastUpdated
                  ? (

                    <>
                      Overview updated{" "}

                      {lastUpdated.toLocaleTimeString(
                        "en-US",
                        {
                          hour: "numeric",
                          minute: "2-digit",
                          timeZone: "Asia/Manila",
                        }
                      )}
                    </>

                  )
                  : "Not updated yet"
              }

            </p>

          </div>

        </div>


        {/* =============================================== */}
        {/* TIME PERIOD */}
        {/* =============================================== */}

        <div
          className="
            mt-custom-32
            flex
            flex-col
            gap-custom-8
          "
        >

          <label
            className="
              text-xs
              font-bold
              uppercase
              tracking-wide
              text-neutralPrimary
            "
          >
            Time Period
          </label>

          <div className="flex flex-wrap gap-custom-8">

            {periods.map((period) => {

              const isActive =
                filters.period === period.value;

              return (

                <button
                  key={period.value}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() =>
                    handlePeriodChange(period.value)
                  }
                  className={`
                    min-w-24
                    rounded-lg
                    border
                    px-custom-16
                    py-custom-8
                    text-sm
                    font-semibold
                    cursor-pointer
                    transition
                    duration-150

                    ${
                      isActive
                        ? `
                          border-mainPrimary
                          bg-mainPrimary
                          text-white
                          shadow-sm
                        `
                        : `
                          border-mainPrimary
                          bg-white
                          text-mainPrimary
                          hover:bg-neutralLight
                        `
                    }
                  `}
                >
                  {period.label}
                </button>

              );
            })}

          </div>

        </div>


        {/* =============================================== */}
        {/* ADDITIONAL FILTERS */}
        {/* =============================================== */}

        <div
          className="
            mt-custom-24
            grid
            grid-cols-1
            items-start
            gap-custom-16
            sm:grid-cols-2
            xl:grid-cols-4
          "
        >

          {/* ============================================= */}
          {/* SELECT YEAR */}
          {/* ============================================= */}

          {filters.period === "YEARLY" && (

            <div className="flex min-w-0 flex-col gap-custom-8">

              <label
                htmlFor="dashboardYear"
                className="
                  text-xs
                  font-bold
                  uppercase
                  tracking-wide
                  text-neutralPrimary
                "
              >
                Select Year
              </label>

              <select
                id="dashboardYear"
                value={filters.year ?? currentYear}
                onChange={(event) =>
                  handleYearChange(
                    Number(event.target.value)
                  )
                }
                className="
                  h-custom-48
                  w-full
                  rounded-lg
                  border
                  border-neutralMed
                  bg-white
                  px-custom-16
                  text-sm
                  text-neutralPrimary
                  outline-none
                  cursor-pointer
                  focus:border-mainPrimary
                  focus:ring-1
                  focus:ring-mainPrimary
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

          )}


          {/* ============================================= */}
          {/* CUSTOM DATE RANGE */}
          {/* ============================================= */}

          {filters.period === "CUSTOM" && (

            <div
              className="
                flex
                min-w-0
                flex-col
                gap-custom-8
                sm:col-span-2
              "
            >

              <label
                className="
                  text-xs
                  font-bold
                  uppercase
                  tracking-wide
                  text-neutralPrimary
                "
              >
                Date Range
              </label>

              <DateRangePicker
                value={datePickerValue}
                onChange={handleDateRangeChange}
                placeholder="Select start and end date"
                className="text-sm text-neutralPrimary"
              />

              {!isValidDateRange && (

                <p className="text-xs text-neutralPrimary">
                  Select both dates to apply the filter.
                </p>

              )}

            </div>

          )}


          {/* ============================================= */}
          {/* COMPANY */}
          {/* ============================================= */}

          <div className="flex min-w-0 flex-col gap-custom-8">

            <label
              htmlFor="company"
              className="
                text-xs
                font-bold
                uppercase
                tracking-wide
                text-neutralPrimary
              "
            >
              Company
            </label>

            <select
              id="company"
              value={filters.company ?? "ALL"}
              onChange={(event) =>
                handleCompanyChange(
                  event.target.value
                )
              }
              disabled={
                isFilterOptionsLoading ||
                isFilterOptionsError
              }
              className="
                h-custom-48
                w-full
                rounded-lg
                border
                border-neutralMed
                bg-white
                px-custom-16
                text-sm
                text-neutralPrimary
                outline-none
                cursor-pointer
                focus:border-mainPrimary
                focus:ring-1
                focus:ring-mainPrimary
                disabled:opacity-50
                disabled:cursor-not-allowed
              "
            >

              <option value="ALL">

                {isFilterOptionsLoading
                  ? "Loading companies..."
                  : isFilterOptionsError
                    ? "Unable to load companies"
                    : "All Companies"}

              </option>

              {companies.map((company) => (

                <option
                  key={company.companyCode}
                  value={company.companyCode}
                >
                  {company.companyName ||
                    company.companyCode}
                </option>

              ))}

            </select>

          </div>


          {/* ============================================= */}
          {/* BRANCH */}
          {/* ============================================= */}

          <div className="flex min-w-0 flex-col gap-custom-8">

            <label
              htmlFor="branch"
              className="
                text-xs
                font-bold
                uppercase
                tracking-wide
                text-neutralPrimary
              "
            >
              Branch
            </label>

            <select
              id="branch"
              value={filters.branch ?? "ALL"}
              onChange={(event) =>
                handleBranchChange(
                  event.target.value
                )
              }
              disabled={
                isFilterOptionsLoading ||
                isFilterOptionsError
              }
              className="
                h-custom-48
                w-full
                rounded-lg
                border
                border-neutralMed
                bg-white
                px-custom-16
                text-sm
                text-neutralPrimary
                outline-none
                cursor-pointer
                focus:border-mainPrimary
                focus:ring-1
                focus:ring-mainPrimary
                disabled:opacity-50
                disabled:cursor-not-allowed
              "
            >

              <option value="ALL">

                {isFilterOptionsLoading
                  ? "Loading branches..."
                  : isFilterOptionsError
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

            {!isFilterOptionsLoading &&
              !isFilterOptionsError &&
              branches.length === 0 && (

                <p className="text-xs text-neutralPrimary">
                  No branches found for the selected company.
                </p>

              )}

          </div>

        </div>


        {/* =============================================== */}
        {/* FILTER OPTIONS ERROR */}
        {/* =============================================== */}

        {isFilterOptionsError && (

          <div
            className="
              mt-custom-16
              rounded-lg
              border
              border-negative/20
              bg-negative/5
              px-custom-16
              py-custom-8
              text-xs
              text-negative
            "
          >
            Unable to retrieve company and branch options.
            Click Refresh to try again.
          </div>

        )}

      </section>


      {/* ================================================= */}
      {/* BUSINESS OVERVIEW */}
      {/* ================================================= */}

      <section
        className="
          mt-custom-32
          flex
          flex-col
          gap-custom-16
        "
      >

        {/* SECTION TITLE */}

        <div>

          <h2
            className="
              text-sm
              font-bold
              uppercase
              tracking-wide
              text-mainPrimary
            "
          >
            Business Overview
          </h2>

          <p className="mt-1 text-xs text-neutralPrimary">
            Key performance indicators for the selected period.
          </p>

        </div>


        {/* =============================================== */}
        {/* INCOMPLETE DATE FILTER */}
        {/* =============================================== */}

        {!isValidDashboardFilter && (

          <div
            className="
              flex
              min-h-40
              flex-col
              items-center
              justify-center
              gap-2
              rounded-xl
              border
              border-dashed
              border-neutralMed
              bg-white
              p-custom-24
              text-center
            "
          >

            <p className="text-sm font-semibold text-mainPrimary">
              Select a valid time period
            </p>

            <p className="text-xs text-neutralPrimary">
              Complete your date selection to display dashboard information.
            </p>

          </div>

        )}


        {/* =============================================== */}
        {/* LOADING */}
        {/* =============================================== */}

        {isValidDashboardFilter &&
          isDashboardLoading && (

            <div
              className="
                grid
                grid-cols-1
                gap-custom-16
                md:grid-cols-2
                xl:grid-cols-4
              "
            >

              {Array.from({
                length: 4,
              }).map((_, index) => (

                <div
                  key={index}
                  className="
                    h-48
                    animate-pulse
                    rounded-xl
                    border
                    border-neutralMed
                    bg-white
                  "
                />

              ))}

            </div>

          )}


        {/* =============================================== */}
        {/* ERROR */}
        {/* =============================================== */}

        {isValidDashboardFilter &&
          isDashboardError && (

            <div
              className="
                rounded-xl
                border
                border-negative
                bg-white
                p-custom-24
                text-sm
                text-negative
              "
            >
              Unable to load dashboard information.
            </div>

          )}


        {/* =============================================== */}
        {/* DASHBOARD DATA */}
        {/* =============================================== */}

        {isValidDashboardFilter &&
          dashboard && (

            <>

              <div
                className="
                  grid
                  grid-cols-1
                  gap-custom-16
                  md:grid-cols-2
                  xl:grid-cols-4
                "
              >

                {/* TOTAL AGENTS */}

                <DashboardMetricCard
                  title="Total Agents"
                  value={formatNumber(
                    dashboard.totalAgents.value
                  )}
                  subtitle={`${formatChange(
                    dashboard.totalAgents.percentageChange
                  )} vs previous period`}
                  trend={dashboard.totalAgents.trend}
                  icon={
                    <Users
                      size={22}
                      className="text-mainPrimary"
                    />
                  }
                />


                {/* ACTIVE AGENTS */}

                <DashboardMetricCard
                  title="Active Agents"
                  value={formatNumber(
                    dashboard.activeAgents.value
                  )}
                  subtitle={`${dashboard.activeAgents.percentageOfTotal.toFixed(
                    1
                  )}% of total agents`}
                  icon={
                    <UserCheck
                      size={22}
                      className="text-positive"
                    />
                  }
                  accent="positive"
                />


                {/* LOANS DISBURSED */}

                <DashboardMetricCard
                  title="Loans Disbursed"
                  value={formatNumber(
                    dashboard.loansDisbursed.value
                  )}
                  subtitle={`${formatChange(
                    dashboard.loansDisbursed.percentageChange
                  )} vs previous period`}
                  trend={
                    dashboard.loansDisbursed.trend
                  }
                  icon={
                    <Landmark
                      size={22}
                      className="text-mainPrimary"
                    />
                  }
                />


                {/* TOTAL COMMISSION */}

                <DashboardMetricCard
                  title="Total Commission"
                  value={formatPesoCompact(
                    dashboard.commissionsPaid.value
                  )}
                  subtitle={`${formatChange(
                    dashboard.commissionsPaid.percentageChange
                  )} vs previous period`}
                  trend={
                    dashboard.commissionsPaid.trend
                  }
                  icon={
                    <CircleDollarSign
                      size={22}
                      className="text-positive"
                    />
                  }
                  accent="positive"
                />

              </div>


              {/* ========================================= */}
              {/* TOTAL LOAN VALUE */}
              {/* ========================================= */}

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
                    Total Loan Value
                  </p>

                  <p className="mt-1 text-xs text-neutralPrimary">
                    Combined loan amount of processed clients
                    for the selected period.
                  </p>

                </div>

                <p className="text-xl font-bold text-mainPrimary">

                  {formatPesoCompact(
                    dashboard.loansDisbursed.totalLoanAmount
                  )}

                </p>

              </div>

            </>

          )}

      </section>


      {/* ================================================= */}
      {/* COMMISSION FINANCIAL OVERVIEW */}
      {/* ================================================= */}

      {isValidDashboardFilter && (

        <div className="mt-custom-32">

          <CommissionFinancialOverview
            data={financialOverview}
            isLoading={isFinancialOverviewLoading}
            isError={isFinancialOverviewError}
          />

        </div>

      )}


      {/* ================================================= */}
      {/* AGENT DISTRIBUTION */}
      {/* ================================================= */}

      {isValidDashboardFilter &&
        dashboard && (

          <section
            className="
              mt-custom-32
              grid
              grid-cols-1
              gap-custom-24
              xl:grid-cols-2
            "
          >

            <AgentStatusChart
              data={
                dashboard.agentStatusDistribution
              }
            />

            <AgentLevelChart
              data={
                dashboard.agentLevelDistribution
              }
            />

          </section>

        )}


      {/* ================================================= */}
      {/* TOP PERFORMING AGENTS */}
      {/* ================================================= */}
{/* 
      {isValidDashboardFilter &&
        dashboard && (

          <div className="mt-custom-32">

            <TopPerformingAgents
              agents={dashboard.topPerformingAgents}
              periodLabel={performancePeriodLabel}
            />

          </div>

        )} */}


      {/* ================================================= */}
      {/* COMPANY AND BRANCH PERFORMANCE */}
      {/* ================================================= */}

      {isValidDashboardFilter && (

        <div className="mt-custom-32">

          <LocationPerformance
            data={locationPerformance}
            isLoading={isLocationPerformanceLoading}
            isError={isLocationPerformanceError}
          />

        </div>

      )}


      {/* ================================================= */}
      {/* AGENT RECRUITMENT AND GROWTH */}
      {/* ================================================= */}

      {isValidDashboardFilter && (

        <div className="mt-custom-32">

          <AgentRecruitmentOverview
            data={recruitmentOverview}
            isLoading={isRecruitmentOverviewLoading}
            isError={isRecruitmentOverviewError}
          />

        </div>

      )}


      {/* ================================================= */}
      {/* COMMISSION AND LOAN TRENDS */}
      {/* ================================================= */}

      {isValidDashboardFilter && (

        <div
          className="
            mt-custom-32
            flex
            flex-col
            gap-y-custom-32
          "
        >

          <div>

            <h2 className="text-sm font-bold uppercase tracking-wide text-mainPrimary">
              Annual Trends — {year}
            </h2>

            <p className="mt-1 text-xs text-neutralPrimary">
              Full-year trends across all companies and branches.
            </p>

          </div>

          <CommissionPayoutsTrend
            data={commissionPayoutData ?? []}
            isLoading={isCommissionPayoutLoading}
          />

          <LoanDisbursementCommissionChart
            data={loanCommissionData ?? []}
            isLoading={isLoanCommissionLoading}
          />

        </div>

      )}

    </div>
  );
}