"use client";

import { useState } from "react";
import useSWR from "swr";
import RoleGuard from "@/components/RoleGuard";
import dayjs from "dayjs";
import { BatteryCharging, Square, Ban, ArrowLeft, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  getSession,
  endSession,
  cancelSession,
} from "@/services/chargingSessionService";

const STATUS_VARIANT = {
  ACTIVE: "default",
  COMPLETED: "secondary",
  CANCELLED: "destructive",
};

const STATUS_ICON = {
  ACTIVE: BatteryCharging,
  COMPLETED: CheckCircle2,
  CANCELLED: Ban,
};

const formatDateTime = (value) =>
  value ? dayjs(value).format("DD MMM YYYY, HH:mm:ss") : "—";

const Row = ({ label, value }) => (
  <div className="flex items-start justify-between gap-4 py-3 border-b last:border-0">
    <span className="text-sm text-muted-foreground min-w-35">{label}</span>
    <span className="text-sm font-medium text-right break-all">{value ?? "—"}</span>
  </div>
);

export default function SessionDetailPage() {
  const { sessionId } = useParams();
  const [actionError, setActionError] = useState("");
  const [acting, setActing] = useState(false);

  const { data: session, error, isLoading, mutate } = useSWR(
    sessionId ? `session-${sessionId}` : null,
    () => getSession(sessionId)
  );

  const handleEnd = async () => {
    setActing(true);
    setActionError("");
    try {
      await endSession(sessionId);
      mutate();
    } catch (err) {
      setActionError(err?.response?.data?.error || err.message || "Could not end session.");
    } finally {
      setActing(false);
    }
  };

  const handleCancel = async () => {
    setActing(true);
    setActionError("");
    try {
      await cancelSession(sessionId);
      mutate();
    } catch (err) {
      setActionError(err?.response?.data?.error || err.message || "Could not cancel session.");
    } finally {
      setActing(false);
    }
  };

  const isActive = session?.status === "ACTIVE";

  const StatusIcon = session ? (STATUS_ICON[session.status] ?? BatteryCharging) : null;

  return (
    <RoleGuard allowedRoles={["DRIVER"]}>
    <main className="w-full flex-1 p-6 md:p-8">
      <div className="mx-auto w-full max-w-3xl space-y-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/dashboard/sessions">
              <ArrowLeft className="h-4 w-4 mr-1" />
              All Sessions
            </Link>
          </Button>
        </div>

        <header className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            Charging Session
          </h1>
          <p className="text-sm text-muted-foreground font-mono">
            {sessionId}
          </p>
        </header>

        {isLoading && (
          <Card>
            <CardContent className="p-6 space-y-4">
              {[...Array(6)].map((_, i) => (
                <Skeleton key={i} className="h-8 w-full" />
              ))}
            </CardContent>
          </Card>
        )}

        {error && (
          <Card>
            <CardContent className="p-6">
              <p className="text-sm text-destructive">
                Could not load session. It may not exist or the service is unavailable.
              </p>
            </CardContent>
          </Card>
        )}

        {session && (
          <>
            <Card>
              <CardHeader className="flex flex-row items-center gap-3 pb-2">
                {StatusIcon && (
                  <StatusIcon
                    className={`h-6 w-6 ${
                      session.status === "ACTIVE"
                        ? "text-primary animate-pulse"
                        : session.status === "COMPLETED"
                        ? "text-green-600"
                        : "text-destructive"
                    }`}
                  />
                )}
                <div>
                  <CardTitle className="text-lg">Session Details</CardTitle>
                  <CardDescription>
                    Live status and metadata for this charging session.
                  </CardDescription>
                </div>
                <Badge
                  variant={STATUS_VARIANT[session.status] ?? "outline"}
                  className="ml-auto"
                >
                  {session.status}
                </Badge>
              </CardHeader>

              <CardContent className="pt-2">
                <Row label="Session ID" value={session._id ?? session.id} />
                <Row label="Booking ID" value={session.bookingId} />
                <Row label="Station ID" value={session.stationId} />
                <Row label="User ID" value={session.userId} />
                <Row label="Started" value={formatDateTime(session.startTime)} />
                <Row label="Ended" value={formatDateTime(session.endTime)} />
                <Row
                  label="Duration"
                  value={
                    session.durationMinutes != null
                      ? `${session.durationMinutes} min`
                      : isActive && session.startTime
                      ? `${Math.max(
                          0,
                          Math.round(
                            (Date.now() - new Date(session.startTime).getTime()) /
                              60000
                          )
                        )} min (live)`
                      : "—"
                  }
                />
              </CardContent>
            </Card>

            {isActive && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Actions</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-3">
                  <Button onClick={handleEnd} disabled={acting}>
                    <Square className="mr-2 h-4 w-4" />
                    {acting ? "Processing…" : "End Session"}
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={handleCancel}
                    disabled={acting}
                  >
                    <Ban className="mr-2 h-4 w-4" />
                    {acting ? "Processing…" : "Cancel Session"}
                  </Button>
                </CardContent>
                {actionError && (
                  <CardContent className="pt-0">
                    <p className="text-sm text-destructive">{actionError}</p>
                  </CardContent>
                )}
              </Card>
            )}

            <div className="flex flex-wrap gap-3">
              {session.bookingId && (
                <Button variant="outline" asChild>
                  <Link href="/dashboard/payment">View Payments</Link>
                </Button>
              )}
              <Button variant="outline" asChild>
                <Link href="/dashboard">Dashboard</Link>
              </Button>
            </div>
          </>
        )}
      </div>
    </main>
    </RoleGuard>
  );
}
