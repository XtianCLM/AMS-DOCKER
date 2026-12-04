"use client";

import {
  useState,
} from "react";

import {
  Trophy,
  AlertCircle,
} from "lucide-react";



import LeaderboardSummary from "./LeaderboardSummary";
import LeaderboardFilters from "./LeaderboardFilters";
import LeaderboardTable from "./LeaderboardTable";
import { useDebounce } from "@/hooks/leaderBoard/useDebounce";
import { useLeaderboard, useLeaderboardBranches } from "@/hooks/leaderBoard/useLeaderBoard";
import ModuleHeader from "@/components/ui/commonUi/page.header";

function getCurrentPeriod() {
  const now = new Date();

  const parts = new Intl.DateTimeFormat(
    "en-US",
    {
      timeZone: "Asia/Manila",
      month: "numeric",
      year: "numeric",
    }
  ).formatToParts(now);

  return {
    month:
      parts.find(
        (part) => part.type === "month"
      )?.value ?? "1",

    year:
      parts.find(
        (part) => part.type === "year"
      )?.value ?? String(now.getFullYear()),
  };
}

export default function LeaderboardContent() {
  const [month, setMonth] = useState(
    () => getCurrentPeriod().month
  );

  const [year, setYear] = useState(
    () => getCurrentPeriod().year
  );

  const [branchId, setBranchId] =
    useState("");

  const [search, setSearch] =
    useState("");

  const [page, setPage] =
    useState(1);

  const limit = 10;

  const debouncedSearch =
    useDebounce(search, 400);


    const {
        data: branchData,
        isError: isBranchesError,
        isLoading: isBranchesLoading,
        } = useLeaderboardBranches();

    const branches = branchData?.branches ?? [];

    const isBranchAccount =
        branchData?.access.isBranchAccount ?? false;

    const effectiveBranchId = isBranchAccount
        ? branchData?.access.branchId ?? ""
        : branchId;

    const {
        data,
        isLoading,
        isFetching,
        isError,
        refetch,
        } = useLeaderboard({
        month: month
            ? Number(month)
            : undefined,

        year: Number(year),

        branchId:
            effectiveBranchId || undefined,

        search:
            debouncedSearch.trim() || undefined,

        page,
        limit,
        });


    
    const handleReset = () => {
    const period = getCurrentPeriod();

    setMonth(period.month);
    setYear(period.year);

    if (!isBranchAccount) {
        setBranchId("");
    }

    setSearch("");
    setPage(1);
    };

  return (
    <div className="flex flex-col gap-y-custom-32 bg-red-500">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <ModuleHeader
            title="Agents"
            subtitle="Leaderboard"
        />

        <div className="hidden rounded-xl bg-amber-50 p-3 text-secondary sm:block">
          <Trophy size={28} />
        </div>

      </div>

      {/* Summary Cards */}
      <LeaderboardSummary
        summary={data?.summary}
      />

      {/* Filters */}
        <LeaderboardFilters
        month={month}
        year={year}
        branchId={effectiveBranchId}
        search={search}
        branches={branches}
        isBranchAccount={isBranchAccount}
        isBranchesLoading={isBranchesLoading}
        onMonthChange={(value) => {
            setMonth(value);
            setPage(1);
        }}
        onYearChange={(value) => {
            setYear(value);
            setPage(1);
        }}
        onBranchChange={(value) => {
            if (isBranchAccount) return;

            setBranchId(value);
            setPage(1);
        }}
        onSearchChange={(value) => {
            setSearch(value);
            setPage(1);
        }}
        onReset={handleReset}
        />

      {isBranchesError && (
        <p
          role="alert"
          className="text-sm text-red-600"
        >
          Unable to load branch filters.
        </p>
      )}

      {/* Rankings */}
      {isError ? (
        <div className="rounded-xl border border-red-200 bg-white p-10">
          <div className="flex flex-col items-center text-center">
            <AlertCircle
              size={32}
              className="text-negative"
            />

            <h3 className="mt-3 font-semibold text-darkPrimary">
              Unable to load leaderboard
            </h3>

            <p className="mt-1 text-sm text-neutralPrimary">
              An error occurred while retrieving agent rankings.
            </p>

            <button
              type="button"
              onClick={() => refetch()}
              className="
                mt-4 rounded-lg
                bg-mainPrimary
                px-4 py-2
                text-sm font-medium
                text-white
              "
            >
              Try Again
            </button>
          </div>
        </div>
      ) : (
        <LeaderboardTable
          data={data}
          isLoading={isLoading}
          isFetching={isFetching}
          onPageChange={setPage}
        />
      )}
    </div>
  );
}