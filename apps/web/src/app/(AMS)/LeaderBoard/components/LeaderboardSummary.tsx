import {
  UserRoundCheck,
  Users,
  Trophy,
} from "lucide-react";

import type {
  LeaderboardSummary as Summary,
} from "@repo/shared";

interface Props {
  summary?: Summary;
}

export default function LeaderboardSummary({
  summary,
}: Props) {
  const cards = [
    {
      title: "Total Sales",
      value: summary?.totalSales ?? 0,
      description: "Sales for selected period",
      icon: UserRoundCheck,
      iconStyle: "bg-blue-50 text-mainPrimary",
    },
    {
      title: "Agents with Sales",
      value: summary?.totalAgents ?? 0,
      description: "Total ranked agents",
      icon: Users,
      iconStyle: "bg-emerald-50 text-emerald-700",
    },
    {
      title: "Highest Sales",
      value: summary?.highestSales ?? 0,
      description: "Top performing agent",
      icon: Trophy,
      iconStyle: "bg-amber-50 text-amber-600",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      {cards.map((card) => {
        const Icon = card.icon;

        return (
          <div
            key={card.title}
            className="
              rounded-xl
              border border-slate-200
              bg-white p-custom-24
              shadow-sm
            "
          >
            <div className="flex items-start justify-between ">
              <div className="flex flex-col gap-y-custom-8">
                <p className="text-sm font-medium text-slate-500">
                  {card.title}
                </p>

                <h2 className="text-3xl font-bold text-[#17283E]">
                  {card.value.toLocaleString()}
                </h2>
              </div>

              <div
                className={`
                  rounded-xl p-3
                  ${card.iconStyle}
                `}
              >
                <Icon size={22} />
              </div>
            </div>

            <p className="mt-custom-8 text-xs text-slate-500">
              {card.description}
            </p>
          </div>
        );
      })}
    </div>
  );
}