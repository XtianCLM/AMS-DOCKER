"use client";

import type {
  AgentCredit,
  AgentCreditReleasedSocketPayload,
} from "@repo/shared";

import {
  ChevronLeft,
  ChevronRight,
  Search,
  X,
  CalendarDays,
} from "lucide-react";

import ReleaseCreditModal from "./ReleaseCreditModal";

import { useAgentCredits } from
  "@/hooks/creditReleasing/useCreditReleasing";

import ModuleHeader from
  "@/components/ui/commonUi/page.header";

import DateRangePicker from "@/components/DateRangePicker";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useQueryClient } from "@tanstack/react-query";

import { socket } from "@/lib/socket";
import SweetAlert from "@/components/modal/Swal";

const PAGE_SIZE = 10;

export default function AgentCreditView() {
  // ==========================================
  // STATES
  // ==========================================

  const [selectedAgent, setSelectedAgent] =
    useState<AgentCredit | null>(null);

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // ==========================================
  // DATE RANGE VALIDATION
  // ==========================================

  const isValidDateRange =
    Boolean(startDate) &&
    Boolean(endDate) &&
    startDate <= endDate;

  // ==========================================
  // DATE PICKER VALUE
  // ==========================================

  const dateRangeValue = useMemo<Date[]>(() => {
    if (!startDate || !endDate) {
      return [];
    }

    return [
      new Date(`${startDate}T00:00:00`),
      new Date(`${endDate}T00:00:00`),
    ];
  }, [startDate, endDate]);

  // ==========================================
  // DATA
  // ==========================================

  const {
    data,
    isLoading,
    isError,
    isFetching,
  } = useAgentCredits({
    startDate,
    endDate,
  });

  const agents = isValidDateRange
    ? data?.data ?? []
    : [];

  const queryClient = useQueryClient();

  // ==========================================
  // SOCKET INTEGRATION
  // ==========================================

  const selectedAgentIdRef = useRef<string | null>(
    null
  );

  useEffect(() => {
    selectedAgentIdRef.current =
      selectedAgent?.id ?? null;
  }, [selectedAgent]);

  useEffect(() => {
    const joinRoom = () => {
      socket.emit("join-admin-credit-releasing-room");
    };

    const handleCreditReleased = async (
      payload: AgentCreditReleasedSocketPayload
    ) => {
      await queryClient.invalidateQueries({
        queryKey: ["agent-credits"],
      });

      if (
        selectedAgentIdRef.current === payload.agentId
      ) {
        selectedAgentIdRef.current = null;

        setSelectedAgent(null);

        SweetAlert.successAlert(
          "Credit Released Successfully",
          `${payload.releasedCredit.toLocaleString(
            "en-PH"
          )} credits released for ${
            payload.agentName
          }. Remaining balance: ${
            payload.remainingCredit.toLocaleString("en-PH")
          }.`
        );
      }
    };

    socket.on("connect", joinRoom);

    socket.on(
      "agent-credit-released",
      handleCreditReleased
    );

    if (!socket.connected) {
      socket.connect();
    } else {
      joinRoom();
    }

    return () => {
      socket.off("connect", joinRoom);

      socket.off(
        "agent-credit-released",
        handleCreditReleased
      );
    };
  }, [queryClient]);

  // ==========================================
  // DATE RANGE HANDLERS
  // ==========================================

  const handleDateRangeChange = (range: {
    startDate: string;
    endDate: string;
  }) => {
    setStartDate(range.startDate || "");
    setEndDate(range.endDate || "");

    setPage(1);
    setSelectedAgent(null);
  };

  const clearDateRange = () => {
    setStartDate("");
    setEndDate("");

    setPage(1);
    setSelectedAgent(null);
  };

  // ==========================================
  // SEARCH FILTER
  // ==========================================

  const searchKeyword = search.trim().toLowerCase();

  const filteredAgents = agents.filter((agent) => {
    if (!searchKeyword) return true;

    return (
      agent.fullName
        .toLowerCase()
        .includes(searchKeyword) ||
      agent.agentCode
        .toLowerCase()
        .includes(searchKeyword) ||
      agent.status
        .toLowerCase()
        .includes(searchKeyword)
    );
  });

  // ==========================================
  // PAGINATION
  // ==========================================

  const totalPages = Math.max(
    1,
    Math.ceil(filteredAgents.length / PAGE_SIZE)
  );

  const currentPage = Math.min(
    Math.max(page, 1),
    totalPages
  );

  const paginatedAgents = filteredAgents.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const handlePageChange = (newPage: number) => {
    setPage(
      Math.min(Math.max(newPage, 1), totalPages)
    );
  };

  const handleSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const clearSearch = () => {
    setSearch("");
    setPage(1);
  };

  // ==========================================
  // STATUS BADGE
  // ==========================================

  const getStatusClassName = (status: string) => {
    switch (status) {
      case "ACTIVE":
        return "bg-positive";

      case "EXPIRED":
        return "bg-negative";

      case "DROPPED":
        return "bg-darkPrimary";

      case "SUSPENDED":
        return "bg-secondary";

      default:
        return "bg-neutralPrimary";
    }
  };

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
          title="Credit Score"
          subtitle="Releasing"
        />
      </div>

      {/* ======================================
          TABLE CONTAINER
      ====================================== */}

      <div
        className="
          w-full
          min-w-0
          overflow-visible
          rounded-xl
          border
          border-neutralMed
          bg-white
        "
      >
        {/* ==================================
            DATE RANGE FILTER
        ================================== */}

        <div
          className="
            relative
            z-20
            flex
            flex-col
            gap-custom-16
            rounded-t-xl
            border-b
            border-neutralMed
            px-custom-24
            py-custom-16
          "
        >
          <div className="flex items-center gap-3">
            <div
              className="
                flex
                h-10
                w-10
                shrink-0
                items-center
                justify-center
                rounded-lg
                bg-neutralLight
              "
            >
              <CalendarDays
                className="h-5 w-5 text-mainPrimary"
              />
            </div>

            <div>
              <h3 className="text-sm font-semibold text-mainPrimary">
                Commission Date Range
              </h3>

              <p className="mt-1 text-xs text-neutralPrimary">
                Select a period to retrieve unpaid
                downline commissions.
              </p>
            </div>
          </div>

          {/* ==================================
              DATE RANGE PICKER
          ================================== */}

          <div
            className="
              flex
              flex-col
              gap-4
              sm:flex-row
              sm:items-end
              
            "
          >
            <div
              className="
                flex
                w-full
                min-w-0
                flex-col
                gap-2
                sm:max-w-md
              "
            >

              <DateRangePicker
                value={dateRangeValue}
                onChange={handleDateRangeChange}
                placeholder="Select commission period"
              />
            </div>

            {/* CLEAR DATES */}

            <button
              type="button"
              onClick={clearDateRange}
              disabled={!startDate && !endDate}
              className="
                inline-flex
                shrink-0
                cursor-pointer
                items-center
                justify-center
                gap-2
                rounded-lg
                border
                border-neutralMed
                px-4
                text-sm
                text-neutralPrimary
                transition
                hover:bg-neutralLight
                disabled:cursor-not-allowed
                disabled:opacity-50
              "
            >
              <X className="h-4 w-4" />

              Clear Dates
            </button>
          </div>

          {/* INVALID DATE RANGE */}

          {startDate &&
            endDate &&
            !isValidDateRange && (
              <p className="text-xs font-medium text-negative">
                End date must not be before start date.
              </p>
            )}
        </div>

        {/* ==================================
            SEARCH HEADER
        ================================== */}

        <div
          className="
            flex
            flex-col
            gap-custom-16
            border-b
            border-neutralMed
            px-custom-24
            py-custom-16
            sm:flex-row
            sm:items-center
            sm:justify-between
          "
        >
          {/* SEARCH INPUT */}

          <div className="relative w-full sm:max-w-sm">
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
              type="text"
              value={search}
              onChange={(event) =>
                handleSearch(event.target.value)
              }
              placeholder="Search agent name, code, or status..."
              aria-label="Search agents"
              className="
                w-full
                rounded-lg
                border
                border-neutralMed
                bg-white
                py-2
                pl-10
                pr-10
                text-sm
                text-mainPrimary
                outline-none
                transition
                placeholder:text-neutralPrimary
                focus:border-mainPrimary
              "
            />

            {search.length > 0 && (
              <button
                type="button"
                onClick={clearSearch}
                aria-label="Clear search"
                className="
                  absolute
                  right-3
                  top-1/2
                  -translate-y-1/2
                  cursor-pointer
                  text-neutralPrimary
                  transition
                  hover:text-mainPrimary
                "
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* RESULT COUNT */}

          <div className="text-sm text-neutralPrimary sm:text-right">
            <span className="font-semibold text-mainPrimary">
              {filteredAgents.length}
            </span>{" "}
            agent(s) found
          </div>
        </div>

        {/* ==================================
            TABLE
        ================================== */}

        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-162.5 text-sm">
            <thead className="bg-neutralLight">
              <tr className="text-left">
                <th className="px-custom-24 py-custom-16">
                  Agent Name
                </th>

                <th className="px-custom-24 py-custom-16">
                  Status
                </th>

                <th className="px-custom-24 py-custom-16">
                  Releasable Credit
                </th>

                <th className="px-custom-24 py-custom-16">
                  Action
                </th>
              </tr>
            </thead>

            <tbody>
              {!isValidDateRange ? (
                /* NO DATE RANGE */

                <tr>
                  <td
                    colSpan={4}
                    className="py-10 text-center text-neutralPrimary"
                  >
                    Select a valid date range to view
                    unpaid commissions.
                  </td>
                </tr>
              ) : isLoading ? (
                /* LOADING */

                <tr>
                  <td
                    colSpan={4}
                    className="py-10 text-center text-neutralPrimary"
                  >
                    Loading agents...
                  </td>
                </tr>
              ) : isError ? (
                /* ERROR */

                <tr>
                  <td
                    colSpan={4}
                    className="py-10 text-center text-negative"
                  >
                    Unable to load agent credits.
                  </td>
                </tr>
              ) : filteredAgents.length === 0 ? (
                /* EMPTY STATE */

                <tr>
                  <td
                    colSpan={4}
                    className="py-10 text-center text-neutralPrimary"
                  >
                    {searchKeyword
                      ? `No agents found matching "${search}".`
                      : "No unpaid downline commissions found within the selected date range."}
                  </td>
                </tr>
              ) : (
                /* AGENT ROWS */

                paginatedAgents.map((agent) => (
                  <tr
                    key={agent.id}
                    className="
                      border-t
                      border-neutralMed
                      transition
                      hover:bg-neutralLight/50
                    "
                  >
                    {/* AGENT NAME */}

                    <td className="px-custom-24 py-custom-16">
                      <div className="flex flex-col gap-1">
                        <span className="font-semibold text-mainPrimary">
                          {agent.fullName}
                        </span>

                        <span className="text-xs text-neutralPrimary">
                          {agent.agentCode}
                        </span>
                      </div>
                    </td>

                    {/* STATUS */}

                    <td className="px-custom-24 py-custom-16">
                      <span
                        className={`
                          inline-flex
                          w-fit
                          items-center
                          justify-center
                          rounded-md
                          px-custom-16
                          py-1
                          text-xs
                          font-semibold
                          text-white
                          ${getStatusClassName(agent.status)}
                        `}
                      >
                        {agent.status}
                      </span>
                    </td>

                    {/* RELEASABLE CREDIT */}

                    <td className="px-custom-24 py-custom-16">
                      <div className="flex flex-col gap-1">
                        <span className="font-semibold text-mainPrimary">
                          {agent.releasableCredit.toLocaleString(
                            "en-PH"
                          )}
                        </span>

                        <span className="text-xs text-neutralPrimary">
                          {agent.transactionCount}{" "}
                          transaction(s)
                        </span>
                      </div>
                    </td>

                    {/* ACTION */}

                    <td className="px-custom-24 py-custom-16">
                      <button
                        type="button"
                        disabled={
                          agent.releasableCredit <= 0 ||
                          isFetching
                        }
                        onClick={() =>
                          setSelectedAgent(agent)
                        }
                        className="
                          cursor-pointer
                          rounded-lg
                          bg-mainPrimary
                          px-custom-16
                          py-custom-8
                          text-xs
                          font-semibold
                          text-white
                          transition
                          hover:bg-lightPrimary
                          disabled:cursor-not-allowed
                          disabled:opacity-50
                        "
                      >
                        Release
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* ==================================
            PAGINATION
        ================================== */}

        {isValidDateRange &&
          !isLoading &&
          !isError &&
          filteredAgents.length > 0 && (
            <div
              className="
                flex
                flex-col
                justify-between
                gap-custom-16
                rounded-b-xl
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
              {/* PAGE INFORMATION */}

              <div className="text-sm text-neutralPrimary">
                Showing page{" "}
                <span className="font-semibold">
                  {currentPage}
                </span>{" "}
                of{" "}
                <span className="font-semibold">
                  {totalPages}
                </span>
              </div>

              {/* PAGINATION BUTTONS */}

              <div className="flex items-center gap-3">

                {/* PREVIOUS */}

                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() =>
                    handlePageChange(currentPage - 1)
                  }
                  className="
                    inline-flex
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
                    enabled:cursor-pointer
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

                {/* NEXT */}

                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() =>
                    handlePageChange(currentPage + 1)
                  }
                  className="
                    inline-flex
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
                    enabled:cursor-pointer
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
          RELEASE MODAL
      ====================================== */}

      {selectedAgent && (
        <ReleaseCreditModal
          key={`${selectedAgent.id}-${startDate}-${endDate}`}
          agent={selectedAgent}
          startDate={startDate}
          endDate={endDate}
          onClose={() => setSelectedAgent(null)}
        />
      )}
    </div>
  );
}