import { VscEye } from "react-icons/vsc";
import { ChevronDown, ChevronRight, Plus } from "lucide-react";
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
    entity: "Booking",
    icon: LuFileText,
    url: "/dashboard/document",
  },
  {
    index: 1,
    entity: "Payment",
    icon: LuUserRound,
    url: "/dashboard/payment",
  },
  {
    index: 1,
    entity: "stats",
    icon: LuFolder,
    url: "/dashboard/document",
  },
];
