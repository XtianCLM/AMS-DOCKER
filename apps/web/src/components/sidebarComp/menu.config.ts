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
        label: "Leader Board",
        path: "/LeaderBoard",
        icon: Trophy,
        permission: "ADMIN_MANAGE",
      },
      {
        label: "SSP Operations",
        path: "/",
        icon: Cog,
        permission: "AGENT_VIEW",
      },
      {
        label: "Agent Administration",
        icon: User,
        permission: "AGENT_VIEW",
        children: [
          {
            label: "Agent Master List",
            path: "/Agents",
            icon: UserPlus,
            permission: "AGENT_VIEW",
          },
          {
            label: "Agent Registration",
            path: "/Registration",
            icon: FilePlus,
            permission: "AGENT_VIEW",
          },
        ],
      },
        
      {
        label: "Agents Reports",
        path: "/Reports",
        icon: BarChart3,
        permission: "ADMIN_MANAGE",
      },
    ],
  },
  {
    title: "Operations",
    items: [
      {
        label: "Reactivation Request",
        path: "/Reactivation",
        icon: ClipboardCheck,
        permission: "REPORT_VIEW",
      },
      {
        label: "Agent Reassignment",
        path: "/Reassignment",
        icon: Repeat,
        permission: "AGENT_VIEW",
      },

      {
        label: "Agent Promotions",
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
          label: "Agent Transaction",
          path: "/Transaction",
          icon: CreditCard,
          permission: "AGENT_VIEW",
        },
        {
          label: "Credit Releasing",
          path: "/CreditReleasing",
          icon: CreditCard,
          permission: "REPORT_VIEW",
        }
    
    ]
  }
];