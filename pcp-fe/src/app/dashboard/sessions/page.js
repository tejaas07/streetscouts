import ChargingSessions from "@/components/ChargingSessions";
import RoleGuard from "@/components/RoleGuard";

export default function SessionsPage() {
  return (
    <RoleGuard allowedRoles={["DRIVER"]}>
      <main className="w-full flex-1 p-6 md:p-8">
        <div className="mx-auto w-full max-w-6xl space-y-6">
          <header className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight">
              Charging Sessions
            </h1>
            <p className="text-sm text-muted-foreground">
              Live view of every charging session — end or cancel active ones.
            </p>
          </header>
          <ChargingSessions />
        </div>
      </main>
    </RoleGuard>
  );
}
