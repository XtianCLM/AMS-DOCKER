"use client";

import {
  Building2,
  Landmark,
  Users,
  UserCheck,
  Trophy,
  CircleDollarSign,
  TrendingUp,
  BarChart3,
} from "lucide-react";

import type {
  BodDashboardLocationPerformanceResponse,
} from "@repo/shared";


// =====================================================
// PROPS
// =====================================================

interface LocationPerformanceProps {
  data?: BodDashboardLocationPerformanceResponse;
  isLoading?: boolean;
  isError?: boolean;
}


// =====================================================
// FORMATTERS
// =====================================================

const formatNumber = (value: number) => {
  return value.toLocaleString("en-PH");
};


const formatPeso = (value: number) => {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
};


const formatPesoCompact = (value: number) => {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
};


// =====================================================
// GROUP CONFIGURATION
// =====================================================

const groupConfig = {

  COMPANY: {
    title: "Company Performance",
    singular: "Company",
    plural: "Companies",
    icon: Building2,
    description:
      "Compare company performance based on processed loans and generated commissions.",
  },

  BRANCH: {
    title: "Branch Performance",
    singular: "Branch",
    plural: "Branches",
    icon: Landmark,
    description:
      "Compare branch performance within the selected company.",
  },

  AGENT: {
    title: "Agent Performance",
    singular: "Agent",
    plural: "Agents",
    icon: Users,
    description:
      "Compare agent sales performance within the selected branch.",
  },

} as const;


// =====================================================
// RANK STYLING
// =====================================================

const getRankClass = (rank: number) => {

  switch (rank) {

    case 1:
      return "bg-amber-100 text-amber-700";

    case 2:
      return "bg-slate-200 text-slate-700";

    case 3:
      return "bg-orange-100 text-orange-700";

    default:
      return "bg-slate-50 text-neutralPrimary";
  }
};


// =====================================================
// MAIN COMPONENT
// =====================================================

export default function LocationPerformance({
  data,
  isLoading = false,
  isError = false,
}: LocationPerformanceProps) {


  // ===================================================
  // GROUP CONFIGURATION
  // ===================================================

  const groupBy = data?.groupBy ?? "COMPANY";

  const config = groupConfig[groupBy];

  const GroupIcon = config.icon;

  const isAgentRanking = groupBy === "AGENT";


  // ===================================================
  // RANKINGS
  // ===================================================

  const rankings = data?.rankings ?? [];

  const topRankings = rankings.slice(0, 5);


  // ===================================================
  // MAXIMUM LOAN AMOUNT
  //
  // Used to calculate relative progress bar widths.
  // ===================================================

  const highestLoanAmount = Math.max(
    0,
    ...topRankings.map(
      (item) => item.totalLoanAmount
    )
  );


  // ===================================================
  // SUMMARY METRICS
  // ===================================================

  const totalLoans = rankings.reduce(
    (total, item) => total + item.totalLoans,
    0
  );

  const totalLoanAmount = rankings.reduce(
    (total, item) => total + item.totalLoanAmount,
    0
  );

  const totalCommission = rankings.reduce(
    (total, item) => total + item.totalCommission,
    0
  );


  const summaryMetrics = [
    {
      title: `Total ${config.plural}`,
      value: formatNumber(rankings.length),
      icon: GroupIcon,
      iconClass: "bg-blue-50 text-blue-600",
    },
    {
      title: "Loans Processed",
      value: formatNumber(totalLoans),
      icon: Landmark,
      iconClass: "bg-indigo-50 text-indigo-600",
    },
    {
      title: "Total Loan Value",
      value: formatPesoCompact(totalLoanAmount),
      icon: TrendingUp,
      iconClass: "bg-emerald-50 text-emerald-600",
    },
    {
      title: "Total Commission",
      value: formatPesoCompact(totalCommission),
      icon: CircleDollarSign,
      iconClass: "bg-violet-50 text-violet-600",
    },
  ];


  // ===================================================
  // RENDER
  // ===================================================

  return (
    <section className="flex w-full min-w-0 flex-col gap-custom-16">

      {/* =============================================== */}
      {/* SECTION HEADER */}
      {/* =============================================== */}

      <div className="flex items-start gap-custom-12">

        <div
          className="
            flex h-10 w-10 shrink-0
            items-center justify-center
            rounded-xl
            bg-blue-50
            text-mainPrimary
          "
        >
          <GroupIcon size={21} />
        </div>

        <div>

          <h2
            className="
              text-sm font-bold uppercase
              tracking-wide text-mainPrimary
            "
          >
            {data
              ? config.title
              : "Location Performance"}
          </h2>

          <p className="mt-1 text-xs text-neutralPrimary">
            {data
              ? config.description
              : "Compare company, branch, and agent performance."}
          </p>

        </div>

      </div>


      {/* =============================================== */}
      {/* LOADING STATE */}
      {/* =============================================== */}

      {isLoading && (

        <div className="flex flex-col gap-custom-16">

          <div
            className="
              grid grid-cols-1
              gap-custom-16
              sm:grid-cols-2
              xl:grid-cols-4
            "
          >

            {Array.from({ length: 4 }).map((_, index) => (

              <div
                key={index}
                className="
                  h-28 animate-pulse
                  rounded-xl border
                  border-neutralMed bg-white
                "
              />

            ))}

          </div>

          <div
            className="
              h-80 animate-pulse
              rounded-xl border
              border-neutralMed bg-white
            "
          />

          <div
            className="
              h-64 animate-pulse
              rounded-xl border
              border-neutralMed bg-white
            "
          />

        </div>

      )}


      {/* =============================================== */}
      {/* ERROR STATE */}
      {/* =============================================== */}

      {!isLoading && isError && (

        <div
          className="
            rounded-xl border
            border-negative/20
            bg-white p-custom-24
            text-sm text-negative
          "
        >
          Unable to load location performance information.
          Click Refresh to try again.
        </div>

      )}


      {/* =============================================== */}
      {/* EMPTY STATE */}
      {/* =============================================== */}

      {!isLoading &&
        !isError &&
        (!data || rankings.length === 0) && (

          <div
            className="
              flex min-h-48
              flex-col items-center
              justify-center gap-3
              rounded-xl border
              border-dashed border-neutralMed
              bg-white p-custom-24
              text-center
            "
          >

            <div
              className="
                flex h-12 w-12
                items-center justify-center
                rounded-full bg-slate-50
                text-neutralPrimary
              "
            >
              <BarChart3 size={24} />
            </div>

            <p className="text-sm font-semibold text-mainPrimary">
              No performance records found
            </p>

            <p className="text-xs text-neutralPrimary">
              No ranking information is available for the selected filters.
            </p>

          </div>

        )}


      {/* =============================================== */}
      {/* PERFORMANCE DATA */}
      {/* =============================================== */}

      {!isLoading &&
        !isError &&
        data &&
        rankings.length > 0 && (

          <>

            {/* ========================================= */}
            {/* SUMMARY METRICS */}
            {/* ========================================= */}

            <div
              className="
                grid grid-cols-1
                gap-custom-16
                sm:grid-cols-2
                xl:grid-cols-4
              "
            >

              {summaryMetrics.map((metric) => {

                const Icon = metric.icon;

                return (

                  <div
                    key={metric.title}
                    className="
                      flex min-w-0
                      items-center
                      justify-between
                      gap-custom-16
                      rounded-xl border
                      border-neutralMed
                      bg-white p-custom-16
                      shadow-sm
                    "
                  >

                    <div className="min-w-0">

                      <p
                        className="
                          text-xs font-semibold
                          uppercase tracking-wide
                          text-neutralPrimary
                        "
                      >
                        {metric.title}
                      </p>

                      <p
                        className="
                          mt-2 break-words
                          text-xl font-bold
                          text-mainPrimary
                          tabular-nums
                        "
                      >
                        {metric.value}
                      </p>

                    </div>

                    <div
                      className={`
                        flex h-11 w-11 shrink-0
                        items-center justify-center
                        rounded-xl
                        ${metric.iconClass}
                      `}
                    >
                      <Icon size={21} />
                    </div>

                  </div>

                );
              })}

            </div>


            {/* ========================================= */}
            {/* TOP 5 PERFORMANCE RANKING */}
            {/* ========================================= */}

            <div
              className="
                min-w-0 rounded-xl
                border border-neutralMed
                bg-white p-custom-24
                shadow-sm
              "
            >

              {/* HEADER */}

              <div className="flex items-start justify-between gap-3">

                <div>

                  <h3 className="text-sm font-bold text-mainPrimary">
                    Top 5 Performing {config.plural}
                  </h3>

                  <p className="mt-1 text-xs text-neutralPrimary">
                    Ranked by total loan value during the selected period.
                  </p>

                </div>

                <div
                  className="
                    flex h-10 w-10 shrink-0
                    items-center justify-center
                    rounded-xl
                    bg-amber-50 text-amber-600
                  "
                >
                  <Trophy size={20} />
                </div>

              </div>


              {/* RANKING BARS */}

              <div className="mt-custom-32 flex flex-col gap-custom-24">

                {topRankings.map((item) => {

                  const percentage =
                    highestLoanAmount > 0
                      ? (
                          item.totalLoanAmount /
                          highestLoanAmount
                        ) * 100
                      : 0;

                  return (

                    <div
                      key={item.id}
                      className="flex min-w-0 items-start gap-custom-16"
                    >

                      {/* RANK NUMBER */}

                      <div
                        className={`
                          flex h-9 w-9 shrink-0
                          items-center justify-center
                          rounded-lg
                          text-sm font-bold
                          ${getRankClass(item.rank)}
                        `}
                      >
                        {item.rank}
                      </div>


                      {/* PERFORMANCE DETAILS */}

                      <div className="min-w-0 flex-1">

                        <div
                          className="
                            flex flex-col
                            gap-1
                            sm:flex-row
                            sm:items-center
                            sm:justify-between
                          "
                        >

                          <div className="min-w-0">

                            <p className="break-words text-sm font-semibold text-mainPrimary">
                              {item.name}
                            </p>

                            {item.code !== item.name && (

                              <p className="mt-1 text-xs text-neutralPrimary">
                                {item.code}
                              </p>

                            )}

                          </div>

                          <p
                            className="
                              shrink-0 text-sm
                              font-bold text-mainPrimary
                              tabular-nums
                            "
                          >
                            {formatPeso(item.totalLoanAmount)}
                          </p>

                        </div>


                        {/* PROGRESS BAR */}

                        <div
                          className="
                            mt-custom-8
                            h-3 w-full
                            overflow-hidden
                            rounded-full bg-slate-100
                          "
                        >

                          <div
                            className={`
                              h-full rounded-full
                              transition-all duration-300

                              ${
                                item.rank === 1
                                  ? "bg-blue-600"
                                  : "bg-blue-400"
                              }
                            `}
                            style={{
                              width: `${Math.min(
                                100,
                                Math.max(0, percentage)
                              )}%`,
                            }}
                          />

                        </div>


                        {/* ADDITIONAL STATISTICS */}

                        <div
                          className="
                            mt-custom-8
                            flex flex-wrap
                            items-center gap-x-4 gap-y-1
                            text-xs text-neutralPrimary
                          "
                        >

                          <span>
                            {formatNumber(item.totalLoans)} loans
                          </span>

                          {!isAgentRanking && (

                            <span>
                              {formatNumber(item.productiveAgents)} productive agents
                            </span>

                          )}

                          <span>
                            {formatPesoCompact(item.totalCommission)} commission
                          </span>

                        </div>

                      </div>

                    </div>

                  );
                })}

              </div>


              <p className="mt-custom-24 text-xs text-neutralPrimary">
                Bar lengths are relative to the highest loan value
                in the selected ranking.
              </p>

            </div>


            {/* ========================================= */}
            {/* PERFORMANCE SUMMARY TABLE */}
            {/* ========================================= */}

            <div
              className="
                min-w-0 overflow-hidden
                rounded-xl border
                border-neutralMed
                bg-white shadow-sm
              "
            >

              {/* TABLE HEADER */}

              <div
                className="
                  flex flex-col gap-2
                  border-b border-neutralMed
                  p-custom-24
                  sm:flex-row
                  sm:items-center
                  sm:justify-between
                "
              >

                <div>

                  <h3 className="text-sm font-bold text-mainPrimary">
                    {config.singular} Performance Summary
                  </h3>

                  <p className="mt-1 text-xs text-neutralPrimary">
                    Detailed performance statistics for the selected period.
                  </p>

                </div>

                <span
                  className="
                    w-fit rounded-lg
                    bg-slate-100
                    px-3 py-1.5
                    text-xs font-semibold
                    text-neutralPrimary
                  "
                >
                  {formatNumber(rankings.length)}{" "}
                  {rankings.length === 1
                    ? config.singular
                    : config.plural}
                </span>

              </div>


              {/* SCROLLABLE TABLE */}

              <div className="max-h-[560px] overflow-auto">

                <table className="w-full border-collapse text-sm">

                  <thead
                    className="
                      sticky top-0 z-10
                      border-b border-neutralMed
                      bg-slate-50
                    "
                  >

                    <tr className="text-neutralPrimary">

                      <th
                        scope="col"
                        className="
                          whitespace-nowrap
                          px-custom-16 py-4
                          text-left text-xs
                          font-semibold uppercase
                        "
                      >
                        Rank
                      </th>

                      <th
                        scope="col"
                        className="
                          whitespace-nowrap
                          px-custom-16 py-4
                          text-left text-xs
                          font-semibold uppercase
                        "
                      >
                        {config.singular}
                      </th>


                      {/* HIDE AGENT COUNTS IN AGENT RANKING */}

                      {!isAgentRanking && (

                        <>

                          <th
                            scope="col"
                            className="
                              whitespace-nowrap
                              px-custom-16 py-4
                              text-right text-xs
                              font-semibold uppercase
                            "
                          >
                            Total Agents
                          </th>

                          <th
                            scope="col"
                            className="
                              whitespace-nowrap
                              px-custom-16 py-4
                              text-right text-xs
                              font-semibold uppercase
                            "
                          >
                            Productive Agents
                          </th>

                        </>

                      )}


                      <th
                        scope="col"
                        className="
                          whitespace-nowrap
                          px-custom-16 py-4
                          text-right text-xs
                          font-semibold uppercase
                        "
                      >
                        Loans
                      </th>

                      <th
                        scope="col"
                        className="
                          whitespace-nowrap
                          px-custom-16 py-4
                          text-right text-xs
                          font-semibold uppercase
                        "
                      >
                        Loan Value
                      </th>

                      <th
                        scope="col"
                        className="
                          whitespace-nowrap
                          px-custom-16 py-4
                          text-right text-xs
                          font-semibold uppercase
                        "
                      >
                        Commission
                      </th>

                      <th
                        scope="col"
                        className="
                          whitespace-nowrap
                          px-custom-16 py-4
                          text-right text-xs
                          font-semibold uppercase
                        "
                      >
                        Avg. Loan Value
                      </th>

                    </tr>

                  </thead>


                  {/* TABLE BODY */}

                  <tbody className="divide-y divide-neutralMed">

                    {rankings.map((item) => (

                      <tr
                        key={item.id}
                        className="
                          transition-colors
                          hover:bg-slate-50
                        "
                      >

                        {/* RANK */}

                        <td className="px-custom-16 py-4">

                          <span
                            className={`
                              inline-flex h-8 w-8
                              items-center justify-center
                              rounded-lg
                              text-xs font-bold
                              ${getRankClass(item.rank)}
                            `}
                          >
                            {item.rank}
                          </span>

                        </td>


                        {/* NAME */}

                        <td className="min-w-48 px-custom-16 py-4">

                          <p className="font-semibold text-mainPrimary">
                            {item.name}
                          </p>

                          {item.code !== item.name && (

                            <p className="mt-1 text-xs text-neutralPrimary">
                              {item.code}
                            </p>

                          )}

                        </td>


                        {/* AGENT COUNTS */}

                        {!isAgentRanking && (

                          <>

                            <td
                              className="
                                whitespace-nowrap
                                px-custom-16 py-4
                                text-right tabular-nums
                                text-neutralPrimary
                              "
                            >
                              {formatNumber(item.totalAgents)}
                            </td>

                            <td
                              className="
                                whitespace-nowrap
                                px-custom-16 py-4
                                text-right
                              "
                            >

                              <div
                                className="
                                  flex items-center
                                  justify-end gap-2
                                "
                              >

                                <UserCheck
                                  size={15}
                                  className="text-positive"
                                />

                                <span className="font-semibold text-positive tabular-nums">
                                  {formatNumber(item.productiveAgents)}
                                </span>

                              </div>

                            </td>

                          </>

                        )}


                        {/* LOANS */}

                        <td
                          className="
                            whitespace-nowrap
                            px-custom-16 py-4
                            text-right font-semibold
                            text-mainPrimary tabular-nums
                          "
                        >
                          {formatNumber(item.totalLoans)}
                        </td>


                        {/* LOAN VALUE */}

                        <td
                          className="
                            whitespace-nowrap
                            px-custom-16 py-4
                            text-right font-semibold
                            text-mainPrimary tabular-nums
                          "
                        >
                          {formatPeso(item.totalLoanAmount)}
                        </td>


                        {/* COMMISSION */}

                        <td
                          className="
                            whitespace-nowrap
                            px-custom-16 py-4
                            text-right font-semibold
                            text-positive tabular-nums
                          "
                        >
                          {formatPeso(item.totalCommission)}
                        </td>


                        {/* AVERAGE LOAN VALUE */}

                        <td
                          className="
                            whitespace-nowrap
                            px-custom-16 py-4
                            text-right tabular-nums
                            text-neutralPrimary
                          "
                        >
                          {formatPeso(item.averageLoanAmount)}
                        </td>

                      </tr>

                    ))}

                  </tbody>

                </table>

              </div>


              {/* TABLE FOOTER */}

              <div
                className="
                  flex flex-col gap-2
                  border-t border-neutralMed
                  bg-slate-50
                  px-custom-24 py-custom-16
                  sm:flex-row
                  sm:items-center
                  sm:justify-between
                "
              >

                <p className="text-xs text-neutralPrimary">
                  Showing {formatNumber(rankings.length)}{" "}
                  {rankings.length === 1
                    ? config.singular.toLowerCase()
                    : config.plural.toLowerCase()}
                </p>

                <p className="text-xs text-neutralPrimary">
                  Sorted by highest total loan value
                </p>

              </div>

            </div>

          </>

        )}

    </section>
  );
}