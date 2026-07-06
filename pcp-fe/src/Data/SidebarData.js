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
    entity: "My stats",
    icon: LuFolder,
    url: "/dashboard/document",
  },
];
