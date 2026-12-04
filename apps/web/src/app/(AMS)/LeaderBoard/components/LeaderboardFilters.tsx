import {
  Search,
  RotateCcw,
  LockKeyhole,
} from "lucide-react";

import type {
  LeaderboardBranch,
} from "@repo/shared";

interface Props {
  month: string;
  year: string;
  branchId: string;
  search: string;

  branches: LeaderboardBranch[];

  isBranchAccount: boolean;
  isBranchesLoading: boolean;

  onMonthChange: (value: string) => void;
  onYearChange: (value: string) => void;
  onBranchChange: (value: string) => void;
  onSearchChange: (value: string) => void;
  onReset: () => void;
}

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const currentYear = new Date().getFullYear();

const YEARS = Array.from(
  { length: 10 },
  (_, index) => currentYear - index
);

const selectClassName = `
  h-custom-48
  w-full
  rounded-lg
  border border-slate-200
  bg-white
  px-custom-24
  py-custom-8
  text-base
  text-neutralPrimary
  outline-none
  transition-colors
  focus:border-lightPrimary
  focus:ring-2
  focus:ring-blue-100
  disabled:cursor-not-allowed
  disabled:bg-slate-100
  disabled:text-neutralPrimary
  disabled:opacity-100
`;

const labelClassName = `
  mb-2
  block
  text-sm
  font-medium
  text-neutralPrimary
`;

export default function LeaderboardFilters({
  month,
  year,
  branchId,
  search,
  branches,
  isBranchAccount,
  isBranchesLoading,
  onMonthChange,
  onYearChange,
  onBranchChange,
  onSearchChange,
  onReset,
}: Props) {
  return (
    <div
      className="
        rounded-xl
        border border-slate-200
        bg-white
        p-custom-24
        shadow-sm
        
      "
    >
      <div
        className="
          grid
          grid-cols-1
          gap-4
          sm:grid-cols-2
          xl:grid-cols-4
        "
      >
        {/* =====================================
            MONTH FILTER
        ===================================== */}
        <div className="min-w-0">
          <label
            htmlFor="leaderboard-month"
            className={labelClassName}
          >
            Month
          </label>

          <select
            id="leaderboard-month"
            value={month}
            onChange={(e) =>
              onMonthChange(e.target.value)
            }
            className={selectClassName}
          >
            <option value="">
              All Months
            </option>

            {MONTHS.map((name, index) => (
              <option
                key={name}
                value={index + 1}
              >
                {name}
              </option>
            ))}
          </select>
        </div>

        {/* =====================================
            YEAR FILTER
        ===================================== */}
        <div className="min-w-0">
          <label
            htmlFor="leaderboard-year"
            className={labelClassName}
          >
            Year
          </label>

          <select
            id="leaderboard-year"
            value={year}
            onChange={(e) =>
              onYearChange(e.target.value)
            }
            className={selectClassName}
          >
            {YEARS.map((item) => (
              <option
                key={item}
                value={item}
              >
                {item}
              </option>
            ))}
          </select>
        </div>

        {/* =====================================
            BRANCH FILTER
        ===================================== */}
        <div className="min-w-0">
          <label
            htmlFor="leaderboard-branch"
            className={labelClassName}
          >
            Branch
          </label>

          <div className="relative">
            <select
              id="leaderboard-branch"
              value={
                isBranchesLoading
                  ? ""
                  : branchId
              }
              disabled={
                isBranchAccount ||
                isBranchesLoading
              }
              onChange={(e) => {
                if (
                  isBranchAccount ||
                  isBranchesLoading
                ) {
                  return;
                }

                onBranchChange(e.target.value);
              }}
              className={`
                ${selectClassName}

                ${
                  isBranchAccount
                    ? "appearance-none pr-10"
                    : "cursor-pointer"
                }
              `}
            >
              {isBranchesLoading ? (
                <option value="">
                  Loading branches...
                </option>
              ) : isBranchAccount ? (
                <option value={branchId}>
                  {branchId || "No branch assigned"}
                </option>
              ) : (
                <>
                  <option value="">
                    All Branches
                  </option>

                  {branches.map((branch) => (
                    <option
                      key={branch.branchCode}
                      value={branch.branchCode}
                    >
                      {branch.branchCode}
                    </option>
                  ))}
                </>
              )}
            </select>

            {isBranchAccount && (
              <LockKeyhole
                size={17}
                className="
                  pointer-events-none
                  absolute
                  right-3
                  top-1/2
                  -translate-y-1/2
                  text-neutralPrimary
                "
              />
            )}
          </div>

          {isBranchAccount && (
            <p className="mt-2 text-xs text-neutralPrimary">
              Restricted to your assigned branch.
            </p>
          )}
        </div>

        {/* =====================================
            SEARCH AGENT
        ===================================== */}
        <div className="min-w-0">
          <label
            htmlFor="leaderboard-search"
            className={labelClassName}
          >
            Search Agent
          </label>

          <div className="relative">
            <Search
              size={18}
              className="
                pointer-events-none
                absolute
                left-3
                top-1/2
                -translate-y-1/2
                text-slate-400
              "
            />

            <input
              id="leaderboard-search"
              type="text"
              value={search}
              placeholder="Enter agent name..."
              onChange={(e) =>
                onSearchChange(e.target.value)
              }
              className="
                h-custom-24
                w-full
                rounded-lg
                border border-slate-200
                bg-white
                pl-10
                pr-3
                py-custom-24
                text-base
                text-neutralPrimary
                outline-none
                transition-colors
                placeholder:text-slate-400
                focus:border-lightPrimary
                focus:ring-2
                focus:ring-blue-100
              "
            />
          </div>
        </div>
      </div>

      {/* =====================================
          RESET FILTERS
      ===================================== */}
      <div className="mt-4 flex justify-end">
        <button
          type="button"
          onClick={onReset}
          className="
            flex
            items-center
            justify-center
            gap-2
            rounded-lg
            border border-slate-200
            px-4
            py-2
            text-sm
            font-medium
            text-neutralPrimary
            transition-colors
            hover:bg-neutralMed
            cursor-pointer
          "
        >
          <RotateCcw size={15} />

          Reset Filters
        </button>
      </div>
    </div>
  );
}