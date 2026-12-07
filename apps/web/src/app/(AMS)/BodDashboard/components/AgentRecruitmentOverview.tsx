"use client";

import {
  Users,
  UserPlus,
  UserCheck,
  UserX,
  Clock3,
  ShieldCheck,
  ShieldAlert,
  Building2,
  GitBranch,
  TrendingUp,
  CheckCircle2,
} from "lucide-react";

import type {
  BodDashboardRecruitmentOverviewResponse,
} from "@repo/shared";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";


// =====================================================
// PROPS
// =====================================================

interface AgentRecruitmentOverviewProps {
  data?: BodDashboardRecruitmentOverviewResponse;
  isLoading?: boolean;
  isError?: boolean;
}


// =====================================================
// FORMATTERS
// =====================================================

const formatNumber = (value: number) => {
  return value.toLocaleString("en-PH");
};


const calculatePercentage = (
  value: number,
  total: number
) => {

  if (total <= 0) {
    return 0;
  }

  return (value / total) * 100;
};


// =====================================================
// CHART COLORS
// =====================================================

const COLORS = {
  registrations: "#2563eb",
  approved: "#16a34a",
  rejected: "#dc2626",
  automatic: "#2563eb",
  manual: "#14b8a6",
};


// =====================================================
// MAIN COMPONENT
// =====================================================

export default function AgentRecruitmentOverview({
  data,
  isLoading = false,
  isError = false,
}: AgentRecruitmentOverviewProps) {


  // ===================================================
  // SUMMARY
  // ===================================================

  const summary = data?.summary;


  // ===================================================
  // RECRUITMENT METRICS
  // ===================================================

  const metrics = summary
    ? [
        {
          title: "Registration Requests",
          value: summary.totalRegistrations,
          description: "Agents registered during the selected period",
          icon: UserPlus,
          iconClass: "bg-blue-50 text-blue-600",
          valueClass: "text-mainPrimary",
        },
        {
          title: "Approved Registrations",
          value: summary.totalApproved,
          description: "Successfully approved registrations",
          icon: UserCheck,
          iconClass: "bg-emerald-50 text-emerald-600",
          valueClass: "text-positive",
        },
        {
          title: "Pending Approval",
          value: summary.totalPending,
          description: "Registrations awaiting approval",
          icon: Clock3,
          iconClass: "bg-amber-50 text-amber-600",
          valueClass: "text-amber-600",
        },
        {
          title: "Rejected Registrations",
          value: summary.totalRejected,
          description: "Registrations that were rejected",
          icon: UserX,
          iconClass: "bg-red-50 text-red-600",
          valueClass: "text-negative",
        },
      ]
    : [];


  // ===================================================
  // APPROVAL BREAKDOWN
  // ===================================================

  const approvalBreakdown = summary
    ? [
        {
          title: "Automatically Approved",
          value: summary.automaticallyApproved,
          percentage: calculatePercentage(
            summary.automaticallyApproved,
            summary.totalApproved
          ),
          color: COLORS.automatic,
          icon: CheckCircle2,
        },
        {
          title: "Manually Approved",
          value: summary.manuallyApproved,
          percentage: calculatePercentage(
            summary.manuallyApproved,
            summary.totalApproved
          ),
          color: COLORS.manual,
          icon: ShieldCheck,
        },
      ]
    : [];


  // ===================================================
  // REGISTRATION LIMITS
  // ===================================================

  const registrationLimits = data
    ? [
        {
          title: "L1 Branch Limit Reached",
          description: "Registrations affected by branch capacity limits",
          value: data.limits.l1BranchLimitReached,
          icon: Building2,
          iconClass: "bg-blue-50 text-blue-600",
        },
        {
          title: "L2 Downline Limit Reached",
          description: "Registrations affected by L2 downline limits",
          value: data.limits.l2DownlineLimitReached,
          icon: GitBranch,
          iconClass: "bg-amber-50 text-amber-600",
        },
        {
          title: "L3 Downline Limit Reached",
          description: "Registrations affected by L3 downline limits",
          value: data.limits.l3DownlineLimitReached,
          icon: GitBranch,
          iconClass: "bg-violet-50 text-violet-600",
        },
      ]
    : [];


  // ===================================================
  // RECRUITMENT TREND
  // ===================================================

  const trend = data?.trend ?? [];

  const hasTrendData = trend.some(
    (item) =>
      item.registrations > 0 ||
      item.approved > 0 ||
      item.rejected > 0
  );


  // ===================================================
  // AGENT LEVEL DISTRIBUTION
  // ===================================================

  const levelDistribution = [
    ...(data?.levelDistribution ?? []),
  ].sort((first, second) =>
    first.level.localeCompare(second.level)
  );


  // ===================================================
  // BRANCH DISTRIBUTION
  // ===================================================

  const branchDistribution = [
    ...(data?.branchDistribution ?? []),
  ].sort(
    (first, second) =>
      second.registrations - first.registrations ||
      first.branchCode.localeCompare(second.branchCode)
  );


  // ===================================================
  // APPROVAL RATE
  // ===================================================

  const approvalRate = summary?.approvalRate ?? 0;

  const approvalProgress = Math.min(
    100,
    Math.max(0, approvalRate)
  );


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
            bg-blue-50 text-mainPrimary
          "
        >
          <UserPlus size={21} />
        </div>

        <div>

          <h2
            className="
              text-sm font-bold uppercase
              tracking-wide text-mainPrimary
            "
          >
            Agent Recruitment Overview
          </h2>

          <p className="mt-1 text-xs text-neutralPrimary">
            Monitor agent registrations, approval performance,
            recruitment growth, and registration limits.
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
                  h-40 animate-pulse
                  rounded-xl border
                  border-neutralMed bg-white
                "
              />

            ))}

          </div>

          <div
            className="
              h-96 animate-pulse
              rounded-xl border
              border-neutralMed bg-white
            "
          />

          <div
            className="
              grid grid-cols-1
              gap-custom-24
              xl:grid-cols-2
            "
          >

            {Array.from({ length: 2 }).map((_, index) => (

              <div
                key={index}
                className="
                  h-80 animate-pulse
                  rounded-xl border
                  border-neutralMed bg-white
                "
              />

            ))}

          </div>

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
          Unable to load agent recruitment information.
          Click Refresh to try again.
        </div>

      )}


      {/* =============================================== */}
      {/* EMPTY STATE */}
      {/* =============================================== */}

      {!isLoading && !isError && !data && (

        <div
          className="
            flex min-h-40
            flex-col items-center
            justify-center gap-2
            rounded-xl border border-dashed
            border-neutralMed bg-white
            p-custom-24 text-center
          "
        >

          <Users
            size={28}
            className="text-neutralPrimary"
          />

          <p className="text-sm font-semibold text-mainPrimary">
            No recruitment information available
          </p>

          <p className="text-xs text-neutralPrimary">
            No records were returned for the selected filters.
          </p>

        </div>

      )}


      {/* =============================================== */}
      {/* RECRUITMENT DATA */}
      {/* =============================================== */}

      {!isLoading && !isError && data && summary && (

        <>

          {/* =========================================== */}
          {/* RECRUITMENT METRIC CARDS */}
          {/* =========================================== */}

          <div
            className="
              grid grid-cols-1
              gap-custom-16
              sm:grid-cols-2
              xl:grid-cols-4
            "
          >

            {metrics.map((metric) => {

              const Icon = metric.icon;

              return (

                <div
                  key={metric.title}
                  className="
                    flex min-w-0 flex-col
                    gap-custom-16
                    rounded-xl border
                    border-neutralMed
                    bg-white p-custom-24
                    shadow-sm
                  "
                >

                  <div className="flex items-start justify-between gap-2">

                    <p
                      className="
                        text-xs font-semibold
                        uppercase tracking-wide
                        text-neutralPrimary
                      "
                    >
                      {metric.title}
                    </p>

                    <div
                      className={`
                        flex h-10 w-10 shrink-0
                        items-center justify-center
                        rounded-lg
                        ${metric.iconClass}
                      `}
                    >
                      <Icon size={21} />
                    </div>

                  </div>


                  <div>

                    <p
                      className={`
                        text-2xl font-bold
                        tabular-nums
                        ${metric.valueClass}
                      `}
                    >
                      {formatNumber(metric.value)}
                    </p>

                    <p
                      className="
                        mt-2 text-xs leading-relaxed
                        text-neutralPrimary
                      "
                    >
                      {metric.description}
                    </p>

                  </div>

                </div>

              );
            })}

          </div>


          {/* =========================================== */}
          {/* RECRUITMENT TREND AND APPROVAL RATE */}
          {/* =========================================== */}

          <div
            className="
              grid grid-cols-1
              gap-custom-24
              xl:grid-cols-3
            "
          >

            {/* ========================================= */}
            {/* RECRUITMENT TREND CHART */}
            {/* ========================================= */}

            <div
              className="
                min-w-0 rounded-xl
                border border-neutralMed
                bg-white p-custom-24
                shadow-sm
                xl:col-span-2
              "
            >

              <div className="flex items-start justify-between gap-2">

                <div>

                  <h3 className="text-sm font-bold text-mainPrimary">
                    Agent Recruitment Trend
                  </h3>

                  <p className="mt-1 text-xs text-neutralPrimary">
                    Registration and approval activity
                    during the selected period.
                  </p>

                </div>

                <TrendingUp
                  size={21}
                  className="shrink-0 text-mainPrimary"
                />

              </div>


              {hasTrendData ? (

                <div className="mt-custom-24 h-80 w-full min-w-0">

                  <ResponsiveContainer
                    width="100%"
                    height="100%"
                  >

                    <AreaChart
                      data={trend}
                      margin={{
                        top: 10,
                        right: 10,
                        left: -15,
                        bottom: 0,
                      }}
                    >

                      <defs>

                        <linearGradient
                          id="recruitmentRegistrationGradient"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >

                          <stop
                            offset="5%"
                            stopColor={COLORS.registrations}
                            stopOpacity={0.2}
                          />

                          <stop
                            offset="95%"
                            stopColor={COLORS.registrations}
                            stopOpacity={0}
                          />

                        </linearGradient>

                        <linearGradient
                          id="recruitmentApprovalGradient"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >

                          <stop
                            offset="5%"
                            stopColor={COLORS.approved}
                            stopOpacity={0.2}
                          />

                          <stop
                            offset="95%"
                            stopColor={COLORS.approved}
                            stopOpacity={0}
                          />

                        </linearGradient>

                      </defs>


                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="#e2e8f0"
                      />


                      <XAxis
                        dataKey="label"
                        tick={{
                          fontSize: 11,
                          fill: "#64748b",
                        }}
                        tickLine={false}
                        axisLine={false}
                        minTickGap={20}
                      />


                      <YAxis
                        allowDecimals={false}
                        tick={{
                          fontSize: 11,
                          fill: "#64748b",
                        }}
                        tickLine={false}
                        axisLine={false}
                        domain={[0, "auto"]}
                      />


                      <Tooltip
                        formatter={(value) =>
                          formatNumber(Number(value ?? 0))
                        }
                        contentStyle={{
                          borderRadius: "12px",
                          border: "1px solid #e2e8f0",
                          fontSize: "12px",
                        }}
                      />


                      <Legend
                        wrapperStyle={{
                          fontSize: "12px",
                          paddingTop: "16px",
                        }}
                      />


                      <Area
                        type="linear"
                        dataKey="registrations"
                        name="Registration Requests"
                        stroke={COLORS.registrations}
                        strokeWidth={2.5}
                        fill="url(#recruitmentRegistrationGradient)"
                      />


                      <Area
                        type="linear"
                        dataKey="approved"
                        name="Approved Agents"
                        stroke={COLORS.approved}
                        strokeWidth={2.5}
                        fill="url(#recruitmentApprovalGradient)"
                      />


                      <Area
                        type="linear"
                        dataKey="rejected"
                        name="Rejected Agents"
                        stroke={COLORS.rejected}
                        strokeWidth={2}
                        fill="transparent"
                      />

                    </AreaChart>

                  </ResponsiveContainer>

                </div>

              ) : (

                <div
                  className="
                    flex h-80
                    flex-col items-center
                    justify-center gap-2
                    text-neutralPrimary
                  "
                >

                  <TrendingUp size={32} />

                  <p className="text-sm">
                    No recruitment activity recorded
                  </p>

                </div>

              )}

            </div>


            {/* ========================================= */}
            {/* APPROVAL RATE */}
            {/* ========================================= */}

            <div
              className="
                flex min-w-0 flex-col
                rounded-xl border
                border-neutralMed
                bg-white p-custom-24
                shadow-sm
              "
            >

              <div>

                <h3 className="text-sm font-bold text-mainPrimary">
                  Approval Rate
                </h3>

                <p className="mt-1 text-xs text-neutralPrimary">
                  Percentage of registrations approved.
                </p>

              </div>


              {/* CIRCULAR APPROVAL INDICATOR */}

              <div
                className="
                  flex flex-1 flex-col
                  items-center justify-center
                  py-custom-24
                "
              >

                <div className="relative h-44 w-44">

                  <svg
                    viewBox="0 0 120 120"
                    className="h-full w-full -rotate-90"
                    aria-hidden="true"
                  >

                    <circle
                      cx="60"
                      cy="60"
                      r="50"
                      fill="none"
                      stroke="#f1f5f9"
                      strokeWidth="12"
                    />

                    <circle
                      cx="60"
                      cy="60"
                      r="50"
                      fill="none"
                      stroke="#16a34a"
                      strokeWidth="12"
                      strokeLinecap="round"
                      pathLength={100}
                      strokeDasharray={`${approvalProgress} 100`}
                      className="transition-all duration-500"
                    />

                  </svg>


                  <div
                    className="
                      absolute inset-0
                      flex flex-col
                      items-center justify-center
                    "
                  >

                    <p className="text-3xl font-bold text-positive tabular-nums">
                      {approvalRate.toFixed(1)}%
                    </p>

                    <p className="mt-1 text-xs text-neutralPrimary">
                      Approval Rate
                    </p>

                  </div>

                </div>


                <p className="mt-custom-16 text-center text-xs text-neutralPrimary">

                  {formatNumber(summary.totalApproved)} of{" "}

                  {formatNumber(summary.totalRegistrations)} registrations approved

                </p>

              </div>


              {/* APPROVAL SUMMARY */}

              <div className="flex flex-col gap-custom-12 border-t border-neutralMed pt-custom-16">

                <div className="flex items-center justify-between">

                  <div className="flex items-center gap-2">

                    <span className="h-2.5 w-2.5 rounded-full bg-green-500" />

                    <span className="text-xs text-neutralPrimary">
                      Approved
                    </span>

                  </div>

                  <span className="text-sm font-bold text-positive">
                    {formatNumber(summary.totalApproved)}
                  </span>

                </div>


                <div className="flex items-center justify-between">

                  <div className="flex items-center gap-2">

                    <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />

                    <span className="text-xs text-neutralPrimary">
                      Pending
                    </span>

                  </div>

                  <span className="text-sm font-bold text-amber-600">
                    {formatNumber(summary.totalPending)}
                  </span>

                </div>


                <div className="flex items-center justify-between">

                  <div className="flex items-center gap-2">

                    <span className="h-2.5 w-2.5 rounded-full bg-red-500" />

                    <span className="text-xs text-neutralPrimary">
                      Rejected
                    </span>

                  </div>

                  <span className="text-sm font-bold text-negative">
                    {formatNumber(summary.totalRejected)}
                  </span>

                </div>

              </div>

            </div>

          </div>


          {/* =========================================== */}
          {/* APPROVAL METHODS AND REGISTRATION LIMITS */}
          {/* =========================================== */}

          <div
            className="
              grid grid-cols-1
              gap-custom-24
              xl:grid-cols-2
            "
          >

            {/* ========================================= */}
            {/* APPROVAL BREAKDOWN */}
            {/* ========================================= */}

            <div
              className="
                min-w-0 rounded-xl
                border border-neutralMed
                bg-white p-custom-24
                shadow-sm
              "
            >

              <div>

                <h3 className="text-sm font-bold text-mainPrimary">
                  Approval Breakdown
                </h3>

                <p className="mt-1 text-xs text-neutralPrimary">
                  Automatic versus manual registration approvals.
                </p>

              </div>


              <div className="mt-custom-24 flex flex-col gap-custom-24">

                {approvalBreakdown.map((item) => {

                  const Icon = item.icon;

                  return (

                    <div
                      key={item.title}
                      className="
                        rounded-xl border
                        border-neutralMed
                        p-custom-16
                      "
                    >

                      <div className="flex items-center justify-between gap-3">

                        <div className="flex items-center gap-custom-12">

                          <div
                            className="
                              flex h-10 w-10 shrink-0
                              items-center justify-center
                              rounded-lg
                            "
                            style={{
                              backgroundColor: `${item.color}15`,
                              color: item.color,
                            }}
                          >
                            <Icon size={20} />
                          </div>

                          <div>

                            <p className="text-sm font-semibold text-mainPrimary">
                              {item.title}
                            </p>

                            <p className="mt-1 text-xs text-neutralPrimary">
                              {item.percentage.toFixed(1)}% of approved registrations
                            </p>

                          </div>

                        </div>


                        <p className="text-xl font-bold text-mainPrimary tabular-nums">
                          {formatNumber(item.value)}
                        </p>

                      </div>


                      <div
                        className="
                          mt-custom-16
                          h-2 w-full overflow-hidden
                          rounded-full bg-slate-100
                        "
                      >

                        <div
                          className="
                            h-full rounded-full
                            transition-all duration-300
                          "
                          style={{
                            backgroundColor: item.color,
                            width: `${Math.min(
                              100,
                              Math.max(0, item.percentage)
                            )}%`,
                          }}
                        />

                      </div>

                    </div>

                  );
                })}

              </div>

            </div>


            {/* ========================================= */}
            {/* REGISTRATION LIMITS */}
            {/* ========================================= */}

            <div
              className="
                min-w-0 rounded-xl
                border border-neutralMed
                bg-white p-custom-24
                shadow-sm
              "
            >

              <div className="flex items-start justify-between gap-2">

                <div>

                  <h3 className="text-sm font-bold text-mainPrimary">
                    Registration Limits
                  </h3>

                  <p className="mt-1 text-xs text-neutralPrimary">
                    Registrations affected by branch and downline capacity limits.
                  </p>

                </div>

                <ShieldAlert
                  size={21}
                  className="shrink-0 text-amber-600"
                />

              </div>


              <div className="mt-custom-24 flex flex-col gap-custom-12">

                {registrationLimits.map((item) => {

                  const Icon = item.icon;

                  return (

                    <div
                      key={item.title}
                      className="
                        flex items-center
                        justify-between gap-custom-16
                        rounded-xl border
                        border-neutralMed
                        p-custom-16
                      "
                    >

                      <div className="flex min-w-0 items-center gap-custom-12">

                        <div
                          className={`
                            flex h-10 w-10 shrink-0
                            items-center justify-center
                            rounded-lg
                            ${item.iconClass}
                          `}
                        >
                          <Icon size={20} />
                        </div>

                        <div>

                          <p className="text-sm font-semibold text-mainPrimary">
                            {item.title}
                          </p>

                          <p className="mt-1 text-xs text-neutralPrimary">
                            {item.description}
                          </p>

                        </div>

                      </div>


                      <p className="text-xl font-bold text-mainPrimary tabular-nums">
                        {formatNumber(item.value)}
                      </p>

                    </div>

                  );
                })}

              </div>


              <div className="mt-custom-16 rounded-lg bg-amber-50 p-custom-12">

                <p className="text-xs leading-relaxed text-amber-700">
                  Reaching a registration limit does not necessarily
                  mean the registration was rejected. Some registrations
                  may require manual approval.
                </p>

              </div>

            </div>

          </div>


          {/* =========================================== */}
          {/* RECRUITMENT BY AGENT LEVEL */}
          {/* =========================================== */}

          <div
            className="
              min-w-0 overflow-hidden
              rounded-xl border
              border-neutralMed
              bg-white shadow-sm
            "
          >

            <div className="border-b border-neutralMed p-custom-24">

              <h3 className="text-sm font-bold text-mainPrimary">
                Recruitment by Agent Level
              </h3>

              <p className="mt-1 text-xs text-neutralPrimary">
                Registration performance across L1, L2, and L3 agents.
              </p>

            </div>


            <div className="overflow-x-auto">

              <table className="w-full border-collapse text-sm">

                <thead className="border-b border-neutralMed bg-slate-50">

                  <tr className="text-xs uppercase text-neutralPrimary">

                    <th scope="col" className="whitespace-nowrap px-custom-16 py-4 text-left font-semibold">
                      Agent Level
                    </th>

                    <th scope="col" className="whitespace-nowrap px-custom-16 py-4 text-right font-semibold">
                      Registrations
                    </th>

                    <th scope="col" className="whitespace-nowrap px-custom-16 py-4 text-right font-semibold">
                      Approved
                    </th>

                    <th scope="col" className="whitespace-nowrap px-custom-16 py-4 text-right font-semibold">
                      Pending
                    </th>

                    <th scope="col" className="whitespace-nowrap px-custom-16 py-4 text-right font-semibold">
                      Rejected
                    </th>

                    <th scope="col" className="whitespace-nowrap px-custom-16 py-4 text-right font-semibold">
                      Approval Rate
                    </th>

                  </tr>

                </thead>


                <tbody className="divide-y divide-neutralMed">

                  {levelDistribution.length === 0 ? (

                    <tr>

                      <td
                        colSpan={6}
                        className="py-10 text-center text-sm text-neutralPrimary"
                      >
                        No agent level recruitment records found.
                      </td>

                    </tr>

                  ) : (

                    levelDistribution.map((item) => (

                      <tr
                        key={item.level}
                        className="hover:bg-slate-50"
                      >

                        <td className="px-custom-16 py-4">

                          <span
                            className="
                              inline-flex rounded-lg
                              bg-blue-50 px-3 py-1.5
                              text-xs font-bold text-mainPrimary
                            "
                          >
                            {item.level}
                          </span>

                        </td>


                        <td className="px-custom-16 py-4 text-right font-semibold text-mainPrimary tabular-nums">
                          {formatNumber(item.registrations)}
                        </td>


                        <td className="px-custom-16 py-4 text-right font-semibold text-positive tabular-nums">
                          {formatNumber(item.approved)}
                        </td>


                        <td className="px-custom-16 py-4 text-right font-semibold text-amber-600 tabular-nums">
                          {formatNumber(item.pending)}
                        </td>


                        <td className="px-custom-16 py-4 text-right font-semibold text-negative tabular-nums">
                          {formatNumber(item.rejected)}
                        </td>


                        <td className="px-custom-16 py-4 text-right font-semibold text-mainPrimary tabular-nums">

                          {calculatePercentage(
                            item.approved,
                            item.registrations
                          ).toFixed(1)}%

                        </td>

                      </tr>

                    ))

                  )}

                </tbody>

              </table>

            </div>

          </div>


          {/* =========================================== */}
          {/* RECRUITMENT BY BRANCH */}
          {/* =========================================== */}

          <div
            className="
              min-w-0 overflow-hidden
              rounded-xl border
              border-neutralMed
              bg-white shadow-sm
            "
          >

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
                  Recruitment by Branch
                </h3>

                <p className="mt-1 text-xs text-neutralPrimary">
                  Branch registration and approval performance
                  during the selected period.
                </p>

              </div>


              <span
                className="
                  w-fit rounded-lg bg-slate-100
                  px-3 py-1.5 text-xs
                  font-semibold text-neutralPrimary
                "
              >
                {formatNumber(branchDistribution.length)}{" "}
                {branchDistribution.length === 1
                  ? "branch"
                  : "branches"}
              </span>

            </div>


            <div className="max-h-[480px] overflow-auto">

              <table className="w-full border-collapse text-sm">

                <thead
                  className="
                    sticky top-0 z-10
                    border-b border-neutralMed
                    bg-slate-50
                  "
                >

                  <tr className="text-xs uppercase text-neutralPrimary">

                    <th scope="col" className="whitespace-nowrap px-custom-16 py-4 text-left font-semibold">
                      Branch
                    </th>

                    <th scope="col" className="whitespace-nowrap px-custom-16 py-4 text-right font-semibold">
                      Registrations
                    </th>

                    <th scope="col" className="whitespace-nowrap px-custom-16 py-4 text-right font-semibold">
                      Approved
                    </th>

                    <th scope="col" className="whitespace-nowrap px-custom-16 py-4 text-right font-semibold">
                      Pending
                    </th>

                    <th scope="col" className="whitespace-nowrap px-custom-16 py-4 text-right font-semibold">
                      Rejected
                    </th>

                    <th scope="col" className="whitespace-nowrap px-custom-16 py-4 text-right font-semibold">
                      Approval Rate
                    </th>

                  </tr>

                </thead>


                <tbody className="divide-y divide-neutralMed">

                  {branchDistribution.length === 0 ? (

                    <tr>

                      <td
                        colSpan={6}
                        className="py-10 text-center text-sm text-neutralPrimary"
                      >
                        No branch recruitment records found.
                      </td>

                    </tr>

                  ) : (

                    branchDistribution.map((item) => (

                      <tr
                        key={item.branchCode}
                        className="hover:bg-slate-50"
                      >

                        <td className="min-w-40 px-custom-16 py-4">

                          <p className="font-semibold text-mainPrimary">
                            {item.branchCode}
                          </p>

                          {item.branchName &&
                            item.branchName !== item.branchCode && (

                              <p className="mt-1 text-xs text-neutralPrimary">
                                {item.branchName}
                              </p>

                            )}

                        </td>


                        <td className="px-custom-16 py-4 text-right font-semibold text-mainPrimary tabular-nums">
                          {formatNumber(item.registrations)}
                        </td>


                        <td className="px-custom-16 py-4 text-right font-semibold text-positive tabular-nums">
                          {formatNumber(item.approved)}
                        </td>


                        <td className="px-custom-16 py-4 text-right font-semibold text-amber-600 tabular-nums">
                          {formatNumber(item.pending)}
                        </td>


                        <td className="px-custom-16 py-4 text-right font-semibold text-negative tabular-nums">
                          {formatNumber(item.rejected)}
                        </td>


                        <td className="px-custom-16 py-4 text-right font-semibold text-mainPrimary tabular-nums">

                          {calculatePercentage(
                            item.approved,
                            item.registrations
                          ).toFixed(1)}%

                        </td>

                      </tr>

                    ))

                  )}

                </tbody>

              </table>

            </div>


            <div
              className="
                border-t border-neutralMed
                bg-slate-50
                px-custom-24 py-custom-16
              "
            >

              <p className="text-xs text-neutralPrimary">
                Sorted by highest number of registrations.
              </p>

            </div>

          </div>

        </>

      )}

    </section>
  );
}