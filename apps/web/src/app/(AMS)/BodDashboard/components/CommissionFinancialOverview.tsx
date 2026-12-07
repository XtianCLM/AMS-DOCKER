"use client";

import {
  CircleDollarSign,
  Wallet,
  Banknote,
  Clock3,
  CheckCircle2,
  ArrowUpRight,
  Coins,
} from "lucide-react";

import type {
  BodDashboardFinancialOverviewResponse,
} from "@repo/shared";

import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
} from "recharts";


// =====================================================
// PROPS
// =====================================================

interface CommissionFinancialOverviewProps {
  data?: BodDashboardFinancialOverviewResponse;
  isLoading?: boolean;
  isError?: boolean;
}


// =====================================================
// FORMATTERS
// =====================================================

const formatPeso = (value: number) => {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
};

const formatNumber = (value: number) => {
  return value.toLocaleString("en-PH");
};


// =====================================================
// COMMISSION COLORS
// =====================================================

const COLORS = {
  direct: "#2563eb",
  downline: "#14b8a6",
};


// =====================================================
// MAIN COMPONENT
// =====================================================

export default function CommissionFinancialOverview({
  data,
  isLoading = false,
  isError = false,
}: CommissionFinancialOverviewProps) {

  // ===================================================
  // FINANCIAL METRICS
  // ===================================================

  const metrics = data
    ? [
        {
          title: "Total Commission Earned",
          value: data.totalCommissionEarned,
          description: "Commissions generated during the selected period",
          icon: CircleDollarSign,
          iconClass: "bg-blue-50 text-blue-600",
          valueClass: "text-mainPrimary",
        },
        {
          title: "Commission Paid",
          value: data.totalCommissionPaid,
          description: "Commission payments made during the selected period",
          icon: CheckCircle2,
          iconClass: "bg-emerald-50 text-emerald-600",
          valueClass: "text-positive",
        },
        {
          title: "Unpaid Commission",
          value: data.totalUnpaidCommission,
          description: "Outstanding commissions generated during the period",
          icon: Clock3,
          iconClass: "bg-amber-50 text-amber-600",
          valueClass: "text-amber-600",
        },
        {
          title: "Credit Released",
          value: data.totalCreditReleased,
          description: "Agent commission credits released during the period",
          icon: Wallet,
          iconClass: "bg-violet-50 text-violet-600",
          valueClass: "text-mainPrimary",
        },
      ]
    : [];


  // ===================================================
  // COMMISSION BREAKDOWN
  // ===================================================

  const commissionBreakdown = data
    ? [
        {
          name: "Direct Commission",
          value: data.commissionBreakdown.directCommission,
          percentage: data.commissionBreakdown.directPercentage,
          color: COLORS.direct,
        },
        {
          name: "Downline Commission",
          value: data.commissionBreakdown.downlineCommission,
          percentage: data.commissionBreakdown.downlinePercentage,
          color: COLORS.downline,
        },
      ]
    : [];


  const breakdownTotal = commissionBreakdown.reduce(
    (total, item) => total + item.value,
    0
  );


  // ===================================================
  // WITHDRAWAL METRICS
  // ===================================================

  const withdrawalMetrics = data
    ? [
        {
          title: "Pending Withdrawals",
          count: data.withdrawals.pendingCount,
          amount: data.withdrawals.pendingAmount,
          icon: Clock3,
          iconClass: "bg-amber-50 text-amber-600",
          amountClass: "text-amber-600",
        },
        {
          title: "Completed Withdrawals",
          count: data.withdrawals.completedCount,
          amount: data.withdrawals.completedAmount,
          icon: Banknote,
          iconClass: "bg-emerald-50 text-emerald-600",
          amountClass: "text-positive",
        },
      ]
    : [];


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
          <Coins size={21} />
        </div>

        <div>

          <h2
            className="
              text-sm font-bold uppercase
              tracking-wide text-mainPrimary
            "
          >
            Commission Financial Overview
          </h2>

          <p className="mt-1 text-xs text-neutralPrimary">
            Monitor commission obligations, payments,
            credit releases, and agent withdrawals.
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
              grid grid-cols-1
              gap-custom-16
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
          Unable to load commission financial information.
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
            items-center justify-center
            rounded-xl border border-dashed
            border-neutralMed bg-white
            p-custom-24
            text-sm text-neutralPrimary
          "
        >
          No commission financial information available.
        </div>

      )}


      {/* =============================================== */}
      {/* FINANCIAL DATA */}
      {/* =============================================== */}

      {!isLoading && !isError && data && (

        <>

          {/* =========================================== */}
          {/* FINANCIAL METRIC CARDS */}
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
                    rounded-xl
                    border border-neutralMed
                    bg-white
                    p-custom-24
                    shadow-sm
                  "
                >

                  <div
                    className="
                      flex items-start
                      justify-between gap-custom-8
                    "
                  >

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
                      <Icon size={20} />
                    </div>

                  </div>


                  <div>

                    <p
                      className={`
                        break-words
                        text-xl font-bold
                        tabular-nums
                        ${metric.valueClass}
                      `}
                    >
                      {formatPeso(metric.value)}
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
          {/* BREAKDOWN AND WITHDRAWALS */}
          {/* =========================================== */}

          <div
            className="
              grid grid-cols-1
              gap-custom-24
              xl:grid-cols-2
            "
          >

            {/* ========================================= */}
            {/* COMMISSION BREAKDOWN */}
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
                  Commission Breakdown
                </h3>

                <p className="mt-1 text-xs text-neutralPrimary">
                  Distribution of direct and downline commissions.
                </p>

              </div>


              <div
                className="
                  mt-custom-24
                  flex flex-col items-center
                  gap-custom-24
                  lg:flex-row
                "
              >

                {/* DONUT CHART */}

                <div
                  className="
                    relative h-56 w-full
                    min-w-0 lg:w-[45%]
                  "
                >

                  {breakdownTotal > 0 ? (

                    <>

                      <ResponsiveContainer
                        width="100%"
                        height="100%"
                      >

                        <PieChart>

                          <Pie
                            data={commissionBreakdown}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="50%"
                            innerRadius="68%"
                            outerRadius="90%"
                            paddingAngle={2}
                            stroke="none"
                          >

                            {commissionBreakdown.map((item) => (

                              <Cell
                                key={item.name}
                                fill={item.color}
                              />

                            ))}

                          </Pie>

                          <Tooltip
                            formatter={(value) =>
                              formatPeso(Number(value ?? 0))
                            }
                          />

                        </PieChart>

                      </ResponsiveContainer>


                      {/* CENTER LABEL */}

                      <div
                        className="
                          pointer-events-none
                          absolute inset-0
                          flex flex-col
                          items-center justify-center
                        "
                      >

                        <p className="text-xs text-neutralPrimary">
                          Total
                        </p>

                        <p
                          className="
                            mt-1 text-sm
                            font-bold text-mainPrimary
                            tabular-nums
                          "
                        >
                          {formatPeso(breakdownTotal)}
                        </p>

                      </div>

                    </>

                  ) : (

                    <div
                      className="
                        flex h-full
                        flex-col items-center
                        justify-center gap-2
                      "
                    >

                      <div
                        className="
                          flex h-32 w-32
                          items-center justify-center
                          rounded-full
                          border-[18px]
                          border-slate-100
                        "
                      >

                        <span className="text-sm font-bold text-neutralPrimary">
                          ₱0.00
                        </span>

                      </div>

                      <p className="text-xs text-neutralPrimary">
                        No commissions recorded
                      </p>

                    </div>

                  )}

                </div>


                {/* BREAKDOWN LEGEND */}

                <div className="flex w-full min-w-0 flex-1 flex-col gap-custom-24">

                  {commissionBreakdown.map((item) => (

                    <div
                      key={item.name}
                      className="flex flex-col gap-custom-8"
                    >

                      <div className="flex items-center justify-between gap-2">

                        <div className="flex items-center gap-2">

                          <span
                            className="h-3 w-3 shrink-0 rounded-full"
                            style={{
                              backgroundColor: item.color,
                            }}
                          />

                          <p className="text-xs font-medium text-neutralPrimary">
                            {item.name}
                          </p>

                        </div>

                        <span className="text-xs font-bold text-mainPrimary">
                          {item.percentage.toFixed(1)}%
                        </span>

                      </div>


                      <p className="text-lg font-bold text-mainPrimary tabular-nums">
                        {formatPeso(item.value)}
                      </p>


                      {/* PROGRESS BAR */}

                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">

                        <div
                          className="
                            h-full rounded-full
                            transition-all duration-300
                          "
                          style={{
                            width: `${Math.min(
                              100,
                              Math.max(0, item.percentage)
                            )}%`,
                            backgroundColor: item.color,
                          }}
                        />

                      </div>

                    </div>

                  ))}

                </div>

              </div>

            </div>


            {/* ========================================= */}
            {/* WITHDRAWAL OVERVIEW */}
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
                    Withdrawal Overview
                  </h3>

                  <p className="mt-1 text-xs text-neutralPrimary">
                    Pending and completed agent withdrawal requests.
                  </p>

                </div>

                <ArrowUpRight
                  size={18}
                  className="shrink-0 text-neutralPrimary"
                />

              </div>


              <div className="mt-custom-24 flex flex-col gap-custom-16">

                {withdrawalMetrics.map((item) => {

                  const Icon = item.icon;

                  return (

                    <div
                      key={item.title}
                      className="
                        flex flex-col gap-custom-16
                        rounded-xl
                        border border-neutralMed
                        p-custom-16
                        sm:flex-row
                        sm:items-center
                        sm:justify-between
                      "
                    >

                      <div className="flex items-center gap-custom-12">

                        <div
                          className={`
                            flex h-11 w-11 shrink-0
                            items-center justify-center
                            rounded-xl
                            ${item.iconClass}
                          `}
                        >
                          <Icon size={21} />
                        </div>

                        <div>

                          <p className="text-sm font-semibold text-mainPrimary">
                            {item.title}
                          </p>

                          <p className="mt-1 text-xs text-neutralPrimary">
                            {formatNumber(item.count)}{" "}
                            {item.count === 1 ? "request" : "requests"}
                          </p>

                        </div>

                      </div>


                      <p
                        className={`
                          break-words
                          text-lg font-bold
                          tabular-nums
                          sm:text-right
                          ${item.amountClass}
                        `}
                      >
                        {formatPeso(item.amount)}
                      </p>

                    </div>

                  );
                })}

              </div>


              {/* FINANCIAL NOTE */}

              <div
                className="
                  mt-custom-16
                  rounded-lg bg-slate-50
                  p-custom-12
                "
              >

                <p className="text-xs leading-relaxed text-neutralPrimary">
                  Credit releases and withdrawals may represent
                  settlements of previously earned commissions.
                  These amounts should not be counted again
                  as additional commission expenses.
                </p>

              </div>

            </div>

          </div>

        </>

      )}

    </section>
  );
}