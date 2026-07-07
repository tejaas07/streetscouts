import { VscEye } from "react-icons/vsc";
import { ChevronDown, ChevronRight, Plus, Zap, BarChart3 } from "lucide-react";
import {
  LuBox,
  LuFileText,
  LuFolder,
  LuKey,
  LuListCollapse,
  LuShield,
  LuTag,
  LuUserRound,
  LuUserRoundCog,
} from "react-icons/lu";

export const SidebarData = [
  {
    index: 1,
    entity: "My Booking",
    icon: LuFileText,
    url: "/dashboard/booking",
  },
  {
    index: 1,
    entity: "My Payment",
    icon: LuUserRound,
    url: "/dashboard/payment",
  },
  {
    index: 1,
    entity: "My Charging Sessions",
    icon: Zap,
    url: "/dashboard/sessions",
  },
  {
    index: 1,
    entity: "Statistics",
    icon: BarChart3,
    url: "/dashboard/statistics",
  },
];
