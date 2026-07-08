"use client";

import { useEffect, useMemo, useState } from "react";
import useSWR from "swr";
import dayjs from "dayjs";
import { BatteryCharging, Ban, RefreshCw, Search, Square } from "lucide-react";
import Link from "next/link";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  cancelSession,
  endSession,
  listSessions,
} from "@/services/chargingSessionService";
import { getStoredUserId } from "@/lib/authSession";

const STATUS_TABS = ["ALL", "ACTIVE", "COMPLETED", "CANCELLED"];

const STATUS_VARIANT = {
  ACTIVE: "default",
  COMPLETED: "secondary",
  CANCELLED: "destructive",
};

const errorMessage = (error, fallback) =>
  error?.response?.data?.error || error?.message || fallback;

const shortId = (id) =>
  id ? `${String(id).slice(0, 6)}…${String(id).slice(-4)}` : "—";

const formatDateTime = (value) =>
  value ? dayjs(value).format("DD MMM YYYY, HH:mm") : "—";

const formatDuration = (session) => {
  if (session.durationMinutes != null) return `${session.durationMinutes} min`;
  if (session.status === "ACTIVE" && session.startTime) {
    const mins = Math.max(
      0,
      Math.round((Date.now() - new Date(session.startTime).getTime()) / 60000)
    );
    return `${mins} min (live)`;
  }
  return "—";
};

function StatusBadge({ status }) {
  return <Badge variant={STATUS_VARIANT[status] ?? "outline"}>{status}</Badge>;
}

function CountChip({ label, value, tone }) {
  return (
    <div className="flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1 text-sm">
      <span className={cn("h-2 w-2 rounded-full", tone)} />
      <span className="text-muted-foreground">{label}</span>
      <span className="font-semibold">{value}</span>
    </div>
  );
}

export default function ChargingSessions() {
  const [status, setStatus] = useState("ALL");
  const [search, setSearch] = useState("");
  const [actingId, setActingId] = useState("");
  const [actionError, setActionError] = useState("");
  const [userId, setUserId] = useState("");

  useEffect(() => {
    const storedUserId = getStoredUserId();
    if (storedUserId) setUserId(storedUserId);
  }, []);

  const {
    data: sessions = [],
    error,
    isLoading,
    mutate,
  } = useSWR(["sessions", status, userId], () => {
    const params = {};
    if (status !== "ALL") params.status = status;
    if (userId) params.userId = userId;
    return listSessions(params);
  });

  const counts = useMemo(() => {
    const base = { ACTIVE: 0, COMPLETED: 0, CANCELLED: 0 };
    for (const session of sessions) {
      if (base[session.status] != null) base[session.status] += 1;
    }
    return base;
  }, [sessions]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return sessions;
    return sessions.filter((session) =>
      [session.id, session._id, session.bookingId, session.stationId, session.userId]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term))
    );
  }, [sessions, search]);

  const runAction = async (action, sessionId) => {
    setActingId(sessionId);
    setActionError("");
    try {
      await action(sessionId);
      await mutate();
    } catch (err) {
      setActionError(errorMessage(err, "Action failed. Try again."));
    } finally {
      setActingId("");
    }
  };

  const banner = actionError || (error ? errorMessage(error, "Could not load charging sessions.") : "");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <CountChip label="Active" value={counts.ACTIVE} tone="bg-emerald-500" />
        <CountChip label="Completed" value={counts.COMPLETED} tone="bg-slate-400" />
        <CountChip label="Cancelled" value={counts.CANCELLED} tone="bg-red-500" />
      </div>

      <Card>
        <CardHeader className="gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2">
                <BatteryCharging className="size-5 text-primary" />
                Charging Sessions
              </CardTitle>
              <CardDescription>
                Monitor and control charging sessions across all stations.
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => mutate()}
              disabled={isLoading}
            >
              <RefreshCw className={cn("size-4", isLoading && "animate-spin")} />
              Refresh
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-full border border-border bg-muted/40 p-1">
              {STATUS_TABS.map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatus(tab)}
                  className={cn(
                    "rounded-full px-3 py-1 text-sm font-medium transition-colors",
                    status === tab
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {tab.charAt(0) + tab.slice(1).toLowerCase()}
                </button>
              ))}
            </div>

            <div className="relative w-full max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search booking / station / session id"
                className="pl-9"
              />
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {banner && (
            <div className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {banner}
            </div>
          )}

          <div className="overflow-x-auto rounded-lg border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Session</TableHead>
                  <TableHead>Booking</TableHead>
                  <TableHead>Station</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Started</TableHead>
                  <TableHead>Ended</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading &&
                  Array.from({ length: 5 }).map((_, index) => (
                    <TableRow key={`skeleton-${index}`}>
                      {Array.from({ length: 8 }).map((__, cell) => (
                        <TableCell key={cell}>
                          <Skeleton className="h-4 w-full" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}

                {!isLoading && filtered.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={8}
                      className="py-12 text-center text-sm text-muted-foreground"
                    >
                      No charging sessions found.
                    </TableCell>
                  </TableRow>
                )}

                {!isLoading &&
                  filtered.map((session) => {
                    const id = session.id ?? session._id;
                    const isActive = session.status === "ACTIVE";
                    const busy = actingId === id;
                    return (
                      <TableRow key={id}>
                        <TableCell className="font-mono text-xs" title={id}>
                          <Link
                            href={`/dashboard/sessions/${id}`}
                            className="hover:underline text-primary"
                          >
                            {shortId(id)}
                          </Link>
                        </TableCell>
                        <TableCell
                          className="font-mono text-xs"
                          title={session.bookingId}
                        >
                          {shortId(session.bookingId)}
                        </TableCell>
                        <TableCell
                          className="font-mono text-xs"
                          title={session.stationId}
                        >
                          {shortId(session.stationId)}
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={session.status} />
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm">
                          {formatDateTime(session.startTime)}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm">
                          {formatDateTime(session.endTime)}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm">
                          {formatDuration(session)}
                        </TableCell>
                        <TableCell className="text-right">
                          {isActive ? (
                            <div className="flex justify-end gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={busy}
                                onClick={() => runAction(endSession, id)}
                              >
                                <Square className="size-3.5" />
                                End
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                disabled={busy}
                                onClick={() => runAction(cancelSession, id)}
                              >
                                <Ban className="size-3.5" />
                                Cancel
                              </Button>
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
