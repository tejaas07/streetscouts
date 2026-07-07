import { VscEye } from "react-icons/vsc";
import {
  ChevronDown,
  ChevronRight,
  Plus,
  Zap,
  BarChart3,
  MapPin,
  Tag,
} from "lucide-react";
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
    entity: "My Stations",
    icon: MapPin,
    url: "/dashboard/stations",
    roles: ["STATION_OWNER"],
  },
  {
    index: 2,
    entity: "My Offers",
    icon: Tag,
    url: "/dashboard/offers",
    roles: ["STATION_OWNER"],
  },
  {
    index: 3,
    entity: "My Booking",
    icon: LuFileText,
    url: "/dashboard/booking",
    roles: ["DRIVER"],
  },
  {
    index: 4,
    entity: "My Payment",
    icon: LuUserRound,
    url: "/dashboard/payment",
    roles: ["DRIVER"],
  },
  {
    index: 5,
    entity: "My Charging Sessions",
    icon: Zap,
    url: "/dashboard/sessions",
    roles: ["DRIVER"],
  },
  {
    index: 6,
    entity: "Statistics",
    icon: BarChart3,
    url: "/dashboard/statistics",
    roles: ["STATION_OWNER"],
  },
];
