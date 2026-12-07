import {
  Cog,
  UserPlus,
  BarChart3,
  FilePlus,
  User,
  ClipboardCheck,
  Repeat,
  CreditCard,
  TrendingUp,
  LayoutDashboard,
  Trophy,
  BanknoteArrowUp
} from "lucide-react";

import { MenuSection } from "@repo/shared";

export const MENU_SECTIONS: MenuSection[] = [
  {
    title: "General",
    items: [
      {
        label: "Dashboard",
        path: "/BodDashboard",
        icon: LayoutDashboard,
        permission: "ADMIN_MANAGE",
      },
     
      {
        label: "Reports",
        path: "/Reports",
        icon: BarChart3,
        permission: "ADMIN_MANAGE",
      },
       {
        label: "Leaderboard",
        path: "/LeaderBoard",
        icon: Trophy,
        permission: "ADMIN_MANAGE",
      },
      {
        label: "Operations",
        path: "/",
        icon: Cog,
        permission: "AGENT_VIEW",
      },
      {
        label: "Registry",
        icon: User,
        permission: "AGENT_VIEW",
        children: [
          {
            label: "Masterlist",
            path: "/Agents",
            icon: UserPlus,
            permission: "AGENT_VIEW",
          },
          {
            label: "Registration",
            path: "/Registration",
            icon: FilePlus,
            permission: "AGENT_VIEW",
          },
        ],
      },
        
   
    ],
  },
  {
    title: "Operations",
    items: [
      {
        label: "Reactivation",
        path: "/Reactivation",
        icon: ClipboardCheck,
        permission: "REPORT_VIEW",
      },
      {
        label: "Reassignment",
        path: "/Reassignment",
        icon: Repeat,
        permission: "AGENT_VIEW",
      },

      {
        label: "Promotions",
        path: "/Promotion",
        icon: TrendingUp,
        permission:"AGENT_VIEW"
      }
    ],
  },
  {
    title: "Transactions",
    items:[
        {
          label: "Transactions",
          path: "/Transaction",
          icon: CreditCard,
          permission: "AGENT_VIEW",
        },
        {
          label: "Disbursement",
          path: "/CreditReleasing",
          icon: BanknoteArrowUp,
          permission: "REPORT_VIEW",
        }
    
    ]
  }
];