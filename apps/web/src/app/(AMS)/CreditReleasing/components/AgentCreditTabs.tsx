"use client";

import { useState } from "react";

import AgentCreditView from "./AgentCreditView";
import ReleaseSummary from "./ReleaseSummary";

type CreditTab =
  | "agent-credit"
  | "release-summary";

export default function AgentCreditTabs() {
  const [activeTab, setActiveTab] =
    useState<CreditTab>("agent-credit");

  return (
    <div className="flex w-full flex-col gap-y-custom-24">
      <div className="flex border-b border-neutralPrimary cursor-pointer">
        <button
          type="button"
          onClick={() =>
            setActiveTab("agent-credit")
          }
          className={`
            border-b-2 px-custom-24 py-custom-12
            text-sm font-semibold transition-colors cursor-pointer
            ${
              activeTab === "agent-credit"
              ? "border-mainPrimary text-mainPrimary"
                : "border-transparent text-neutralPrimary hover:text-mainPrimary"
            }
          `}
        >
          Agent Credits
        </button>

        <button
          type="button"
          onClick={() =>
            setActiveTab("release-summary")
          }
          className={`
            border-b-2 px-custom-24 py-custom-16 cursor-pointer
            text-sm font-semibold transition-colors
            ${
              activeTab === "release-summary"
                ? "border-mainPrimary text-mainPrimary"
                : "border-transparent text-neutralPrimary hover:text-mainPrimary"
            }
          `}
        >
          Release Summary
        </button>
      </div>

      <div className="w-full">
        {activeTab === "agent-credit" && (
          <AgentCreditView />
        )}

        {activeTab === "release-summary" && (
          <ReleaseSummary />
        )}
      </div>
    </div>
  );
}