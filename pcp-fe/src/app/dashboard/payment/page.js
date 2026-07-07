import Payment from "@/components/Payment";
import RoleGuard from "@/components/RoleGuard";

export default function PaymentPage() {
  return (
    <RoleGuard allowedRoles={["DRIVER"]}>
      <div className="flex min-h-svh w-full items-center justify-center p-6 gap-4 md:p-10">
        <Payment />
      </div>
    </RoleGuard>
  );
}
