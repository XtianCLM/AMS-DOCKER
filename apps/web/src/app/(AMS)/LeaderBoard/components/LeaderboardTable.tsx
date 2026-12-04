import {
  Trophy,
  Medal,
  Users,
  ChevronLeft,
  ChevronRight,
  Loader2,
} from "lucide-react";

import type {
  LeaderboardResponse,
} from "@repo/shared";

interface Props {
  data?: LeaderboardResponse;
  isLoading: boolean;
  isFetching: boolean;
  onPageChange: (page: number) => void;
}

function RankBadge({
  rank,
}: {
  rank: number;
}) {
  if (rank === 1) {
    return (
      <div className="flex items-center gap-2 font-bold text-secondary">
        <Trophy size={20} />
        <span>01</span>
      </div>
    );
  }

  if (rank === 2) {
    return (
      <div className="flex items-center gap-2 font-bold text-neutralPrimary">
        <Medal size={20} />
        <span>02</span>
      </div>
    );
  }

  if (rank === 3) {
    return (
      <div className="flex items-center gap-2 font-bold text-orange-700">
        <Medal size={20} />
        <span>03</span>
      </div>
    );
  }

  return (
    <span className="font-semibold text-slate-500">
      #{rank}
    </span>
  );
}

export default function LeaderboardTable({
  data,
  isLoading,
  isFetching,
  onPageChange,
}: Props) {
  const agents = data?.agents ?? [];

  const pagination = data?.pagination;

  const highestSales =
    data?.summary.highestSales ?? 0;

  return (
    <div className="overflow-hidden rounded-xl border border-neutralMed bg-white shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-neutralMed px-custom-24 py-4">
        <div>
          <h2 className="font-semibold text-mainPrimary">
            Agent Rankings
          </h2>

          <p className="mt-1 text-xs text-neutralPrimary">
            Ranked by total recorded sales
          </p>
        </div>

        {isFetching && (
          <Loader2
            size={18}
            className="animate-spin text-lightPrimary"
          />
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-162.5 text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50">
            <tr className="text-xs uppercase tracking-wide text-neutralPrimary">
              <th className="w-24 px-5 py-4">
                Rank
              </th>

              <th className="px-5 py-4">
                Agent Name
              </th>

              <th className="w-28 px-5 py-4">
                Level
              </th>

              <th className="w-56 px-5 py-4">
                Performance
              </th>

              <th className="w-32 px-5 py-4 text-right">
                Total Sales
              </th>
            </tr>
          </thead>

            <tbody>
            {isLoading ? (
                Array.from({ length: 5 }).map((_, index) => (
                <tr
                    key={index}
                    className="
                    odd:bg-[#F4F4F4]
                    even:bg-white
                    "
                >
                    <td
                    colSpan={5}
                    className="px-custom-24 py-4"
                    >
                    <div className="h-12 animate-pulse rounded-lg bg-slate-200/60" />
                    </td>
                </tr>
                ))
            ) : agents.length === 0 ? (
                <tr>
                <td
                    colSpan={5}
                    className="bg-white px-custom-24 py-16"
                >
                    <div className="flex flex-col items-center justify-center">
                    <div className="rounded-full bg-slate-100 p-4">
                        <Users
                        size={28}
                        className="text-slate-400"
                        />
                    </div>

                    <h3 className="mt-4 font-semibold text-neutralPrimary">
                        No agents found
                    </h3>

                    <p className="mt-1 text-sm text-neutralPrimary">
                        No sales match the selected filters.
                    </p>
                    </div>
                </td>
                </tr>
            ) : (
                agents.map((agent) => {
                const percentage =
                    highestSales > 0
                    ? (agent.totalSales / highestSales) * 100
                    : 0;

                return (
                    <tr
                    key={agent.agentId}
                    className="
                        h-20.5
                        odd:bg-neutralPrimary
                        even:bg-white
                        transition-colors
                        duration-150
                        hover:bg-slate-200/60
                    "
                    >
                    {/* Rank */}
                    <td className="px-custom-24 py-4 align-middle">
                        <RankBadge rank={agent.rank} />
                    </td>

                    {/* Agent Name */}
                    <td className="px-custom-24 py-4 align-middle">
                        <div className="flex items-center gap-3">
                        <div
                            className="
                            flex
                            h-11 w-11
                            shrink-0
                            items-center
                            justify-center
                            rounded-full
                            bg-[#17283E]/10
                            text-sm
                            font-semibold
                            text-mainPrimary
                            "
                        >
                            {agent.fullName
                            .trim()
                            .split(/\s+/)
                            .slice(0, 2)
                            .map((name) => name[0])
                            .join("")
                            .toUpperCase()}
                        </div>

                        <span
                            className="
                            text-sm
                            font-semibold
                            text-neutralPrimary
                            "
                        >
                            {agent.fullName}
                        </span>
                        </div>
                    </td>

                    {/* Agent Level */}
                    <td className="px-custom-24 py-4 align-middle">
                        <span
                        className="
                            text-sm
                            font-semibold
                            text-neutralPrimary
                        "
                        >
                        {agent.level}
                        </span>
                    </td>

                {/* Performance */}
                <td className="px-custom-24 py-4 align-middle">
                <div
                    style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                    width: "100%",
                    minWidth: "180px",
                    }}
                >
                    {/* Progress Track */}
                    <div
                    style={{
                        flex: 1,
                        minWidth: "120px",
                        height: "10px",
                        backgroundColor: "#E2E8F0",
                        borderRadius: "999px",
                        overflow: "hidden",
                    }}
                    >
                    {/* Progress Fill */}
                    <div
                        style={{
                        width: `${percentage}%`,
                        height: "100%",
                        backgroundColor: "#17283E",
                        borderRadius: "999px",
                        transition: "width 0.5s ease",
                        }}
                    />
                    </div>

                    <span
                    className="text-sm font-semibold text-neutralPrimary"
                    style={{
                        minWidth: "42px",
                        textAlign: "right",
                    }}
                    >
                    {Math.round(percentage)}%
                    </span>
                </div>
                </td>
                    {/* Total Sales */}
                    <td className="px-custom-24 py-4 text-right align-middle">
                        <span
                        className="
                            text-base
                            font-bold
                            tabular-nums
                            text-mainPrimary
                        "
                        >
                        {agent.totalSales.toLocaleString()}
                        </span>
                    </td>
                    </tr>
                );
                })
            )}
            </tbody>
        </table>
      </div>

      {/* Pagination */}
      {pagination && pagination.total > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-5 py-4">
          <p className="text-sm text-neutralPrimary">
            Showing{" "}
            {(pagination.page - 1) *
              pagination.limit +
              1}
            {" – "}
            {Math.min(
              pagination.page * pagination.limit,
              pagination.total
            )}
            {" of "}
            {pagination.total} agents
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={
                pagination.page <= 1 ||
                isFetching
              }
              onClick={() =>
                onPageChange(
                  pagination.page - 1
                )
              }
              className="
                flex items-center gap-1
                rounded-lg
                border border-slate-200
                px-3 py-2 text-sm
                hover:bg-slate-50
                disabled:cursor-not-allowed
                disabled:opacity-40
              "
            >
              <ChevronLeft size={16} />
              Previous
            </button>

            <span className="rounded-lg bg-mainPrimary px-4 py-2 text-sm font-medium text-white">
              {pagination.page}
            </span>

            <button
              type="button"
              disabled={
                pagination.page >=
                  pagination.totalPages ||
                isFetching
              }
              onClick={() =>
                onPageChange(
                  pagination.page + 1
                )
              }
              className="
                flex items-center gap-1
                rounded-lg
                border border-slate-200
                px-3 py-2 text-sm
                hover:bg-slate-50
                disabled:cursor-not-allowed
                disabled:opacity-40
              "
            >
              Next
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}