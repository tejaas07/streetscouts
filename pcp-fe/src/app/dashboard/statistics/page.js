import Statistics from "@/components/Statistics";
import RoleGuard from "@/components/RoleGuard";

export default function StatisticsPage() {
  return (
    <RoleGuard allowedRoles={["STATION_OWNER"]}>
      <main className="w-full flex-1 p-6 md:p-8">
        <div className="mx-auto w-full max-w-6xl space-y-6">
          <header className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight">Statistics</h1>
            <p className="text-sm text-muted-foreground">
              Bookings and revenue performance for your charging stations.
            </p>
          </header>
          <Statistics />
        </div>
      </main>
    </RoleGuard>
  );
}
