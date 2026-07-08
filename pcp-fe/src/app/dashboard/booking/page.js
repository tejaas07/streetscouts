import { SearchBooking } from "@/components/SearchBooking";
import RoleGuard from "@/components/RoleGuard";

export default function DashboardBookingPage() {
  return (
    <RoleGuard allowedRoles={["DRIVER"]}>
      <SearchBooking />
    </RoleGuard>
  );
}
