import Payment from "@/components/Payment";
import RoleGuard from "@/components/RoleGuard";

export default function PaymentPage() {
  return (
    <RoleGuard allowedRoles={["DRIVER"]}>
      <main className="w-full flex-1 p-6 md:p-8">
        <div className="mx-auto w-full max-w-6xl space-y-6">
          <header className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight">
              My Payments
            </h1>
            <p className="text-sm text-muted-foreground">
              View and track all your payment transactions.
            </p>
          </header>
          <Payment />
        </div>
      </main>
    </RoleGuard>
  );
}
