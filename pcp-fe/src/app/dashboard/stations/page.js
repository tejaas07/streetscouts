import StationManagement from "@/components/StationManagement";
import RoleGuard from "@/components/RoleGuard";

export default function StationsPage() {
  return (
    <RoleGuard allowedRoles={["STATION_OWNER"]}>
      <main className="w-full flex-1 p-6 md:p-8">
        <div className="mx-auto w-full max-w-6xl space-y-6">
          <header className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight">My Stations</h1>
            <p className="text-sm text-muted-foreground">
              Register your charging stations and manage their operational status.
            </p>
          </header>
          <StationManagement />
        </div>
      </main>
    </RoleGuard>
  );
}
