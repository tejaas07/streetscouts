"use client";

import { useMemo, useState } from "react";
import useSWR from "swr";
import dayjs from "dayjs";
import {
  BarChart3,
  CalendarRange,
  MapPin,
  Receipt,
  RefreshCw,
  TicketCheck,
  TrendingUp,
} from "lucide-react";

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
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { getStoredUserId } from "@/lib/authSession";
import { listStations } from "@/services/stationService";
import {
  getRevenueReport,
  getStationStats,
  getUsageHistory,
} from "@/services/statisticsService";

const REVENUE_STATUSES = new Set(["CONFIRMED", "COMPLETED"]);

const eur = new Intl.NumberFormat("en-IE", {
  style: "currency",
  currency: "EUR",
});
const formatCurrency = (value) => eur.format(Number(value) || 0);
const formatDate = (value) => (value ? dayjs(value).format("DD MMM YYYY") : "—");

const errorMessage = (error, fallback) =>
  error?.response?.data?.error ||
  error?.response?.data?.message ||
  error?.message ||
  fallback;

const STATUS_VARIANT = {
  CONFIRMED: "default",
  COMPLETED: "secondary",
  CANCELLED: "destructive",
  PENDING_PAYMENT: "outline",
};

function StatCard({ icon: Icon, label, value, hint }) {
  return (
    <Card>
      <CardContent className="flex items-center gap-4 p-6">
        <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Icon className="size-6" />
        </div>
        <div className="space-y-1">
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="text-2xl font-semibold tracking-tight">{value}</p>
          {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
        </div>
      </CardContent>
    </Card>
  );
}

function MonthlyRevenueChart({ data }) {
  const max = Math.max(...data.map((point) => point.revenue), 1);
  const BAR_AREA_HEIGHT = 180; // px – fixed height for the bar area
  return (
    <div className="space-y-2 pt-2">
      {/* Value labels row */}
      <div className="flex gap-3">
        {data.map((point) => (
          <div key={`label-${point.key}`} className="flex-1 text-center">
            <span className="text-xs font-medium text-foreground">
              {point.revenue > 0 ? formatCurrency(point.revenue) : "\u00A0"}
            </span>
          </div>
        ))}
      </div>
      {/* Bar area with fixed pixel height */}
      <div
        className="flex items-end gap-3"
        style={{ height: `${BAR_AREA_HEIGHT}px` }}
      >
        {data.map((point) => {
          const barHeight = Math.max(
            (point.revenue / max) * BAR_AREA_HEIGHT,
            point.revenue > 0 ? 12 : 4
          );
          return (
            <div
              key={point.key}
              className="flex-1 rounded-t-md bg-primary/80 transition-all hover:bg-primary cursor-pointer"
              style={{ height: `${barHeight}px` }}
              title={`${point.label}: ${formatCurrency(point.revenue)}`}
            />
          );
        })}
      </div>
      {/* Month labels row */}
      <div className="flex gap-3">
        {data.map((point) => (
          <div key={`month-${point.key}`} className="flex-1 text-center">
            <span className="text-xs text-muted-foreground">{point.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Statistics() {
  const [stationId, setStationId] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const {
    data: stations = [],
    error: stationsError,
    isLoading: stationsLoading,
  } = useSWR(["stations", showAll], () =>
    listStations({ ownerId: showAll ? undefined : getStoredUserId() })
  );

  // Derive the active station instead of syncing it via an effect.
  const activeStationId =
    stationId && stations.some((station) => station._id === stationId)
      ? stationId
      : stations[0]?._id ?? "";

  const {
    data: stationData,
    error: dataError,
    isLoading: dataLoading,
    mutate,
  } = useSWR(
    activeStationId ? ["station-data", activeStationId, from, to] : null,
    async ([, id, fromValue, toValue]) => {
      const [stats, revenue, history] = await Promise.all([
        getStationStats(id),
        getRevenueReport(id, { from: fromValue, to: toValue }),
        getUsageHistory(id),
      ]);
      return { stats, revenue, history: history?.bookings ?? [] };
    }
  );

  const stats = stationData?.stats;
  const revenue = stationData?.revenue;
  const history = useMemo(() => stationData?.history ?? [], [stationData]);

  const selectedStation = useMemo(
    () => stations.find((station) => station._id === activeStationId),
    [stations, activeStationId]
  );

  const monthlyRevenue = useMemo(() => {
    const buckets = new Map();
    for (const booking of history) {
      if (!REVENUE_STATUSES.has(booking.status)) continue;
      const key = dayjs(booking.bookedAt).format("YYYY-MM");
      buckets.set(key, (buckets.get(key) ?? 0) + (booking.agreedPrice ?? 0));
    }
    return Array.from(buckets.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-8)
      .map(([key, value]) => ({
        key,
        label: dayjs(`${key}-01`).format("MMM YY"),
        revenue: Math.round(value * 100) / 100,
      }));
  }, [history]);

  const banner =
    (stationsError && errorMessage(stationsError, "Could not load stations.")) ||
    (dataError && errorMessage(dataError, "Could not load statistics."));

  return (
    <div className="space-y-6">
      {/* Station picker */}
      <Card>
        <CardHeader className="gap-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2">
              <CardTitle className="flex items-center gap-2">
                <MapPin className="size-5 text-primary" />
                Station
              </CardTitle>
              <CardDescription>
                Select one of your charging stations to view its performance.
              </CardDescription>
              <select
                value={activeStationId}
                onChange={(event) => setStationId(event.target.value)}
                disabled={stationsLoading || stations.length === 0}
                className="mt-1 h-9 w-72 max-w-full rounded-md border border-input bg-background px-3 text-sm shadow-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50"
              >
                {stations.length === 0 && <option value="">No stations</option>}
                {stations.map((station) => (
                  <option key={station._id} value={station._id}>
                    {station.name} · {station.operationalStatus}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 text-sm text-muted-foreground">
                <input
                  type="checkbox"
                  checked={showAll}
                  onChange={(event) => setShowAll(event.target.checked)}
                  className="size-4 accent-primary"
                />
                Show all stations
              </label>
              <Button
                variant="outline"
                size="sm"
                onClick={() => mutate()}
                disabled={dataLoading || !activeStationId}
              >
                <RefreshCw className={cn("size-4", dataLoading && "animate-spin")} />
                Refresh
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {banner && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {banner}
        </div>
      )}

      {!stationsLoading && stations.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No stations found for your account. Register a station (or enable
            “Show all stations”) to see statistics.
          </CardContent>
        </Card>
      )}

      {activeStationId && (
        <>
          {/* Summary cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {dataLoading ? (
              Array.from({ length: 3 }).map((_, index) => (
                <Card key={index}>
                  <CardContent className="p-6">
                    <Skeleton className="h-12 w-full" />
                  </CardContent>
                </Card>
              ))
            ) : (
              <>
                <StatCard
                  icon={TicketCheck}
                  label="Total bookings"
                  value={stats?.totalBookings ?? 0}
                  hint="Confirmed & completed"
                />
                <StatCard
                  icon={TrendingUp}
                  label="Total revenue"
                  value={formatCurrency(stats?.totalRevenue)}
                  hint="All time"
                />
                <StatCard
                  icon={Receipt}
                  label="Revenue in period"
                  value={formatCurrency(revenue?.revenue)}
                  hint={`${revenue?.bookingCount ?? 0} bookings${
                    from || to
                      ? ` · ${from || "start"} → ${to || "now"}`
                      : " · all time"
                  }`}
                />
              </>
            )}
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Revenue chart */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="size-5 text-primary" />
                  Revenue over time
                </CardTitle>
                <CardDescription>
                  Monthly revenue for{" "}
                  {selectedStation?.name ?? "the selected station"} (confirmed &
                  completed bookings).
                </CardDescription>
              </CardHeader>
              <CardContent>
                {dataLoading ? (
                  <Skeleton className="h-56 w-full" />
                ) : monthlyRevenue.length === 0 ? (
                  <div className="flex h-56 items-center justify-center text-sm text-muted-foreground">
                    No revenue data yet for this station.
                  </div>
                ) : (
                  <MonthlyRevenueChart data={monthlyRevenue} />
                )}
              </CardContent>
            </Card>

            {/* Revenue report date range */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CalendarRange className="size-5 text-primary" />
                  Revenue report
                </CardTitle>
                <CardDescription>Filter revenue by a date range.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="from">From</Label>
                  <Input
                    id="from"
                    type="date"
                    value={from}
                    onChange={(event) => setFrom(event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="to">To</Label>
                  <Input
                    id="to"
                    type="date"
                    value={to}
                    onChange={(event) => setTo(event.target.value)}
                  />
                </div>
                <div className="rounded-lg border border-border bg-muted/30 p-4">
                  <p className="text-sm text-muted-foreground">Revenue</p>
                  <p className="text-xl font-semibold">
                    {formatCurrency(revenue?.revenue)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {revenue?.bookingCount ?? 0} bookings in range
                  </p>
                </div>
                {(from || to) && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setFrom("");
                      setTo("");
                    }}
                  >
                    Reset to all time
                  </Button>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Usage history */}
          <Card>
            <CardHeader>
              <CardTitle>Usage history</CardTitle>
              <CardDescription>
                Bookings recorded for this station.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto rounded-lg border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Booking</TableHead>
                      <TableHead>User</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Price</TableHead>
                      <TableHead>Booked at</TableHead>
                      <TableHead>Charging window</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {dataLoading &&
                      Array.from({ length: 4 }).map((_, index) => (
                        <TableRow key={index}>
                          {Array.from({ length: 6 }).map((__, cell) => (
                            <TableCell key={cell}>
                              <Skeleton className="h-4 w-full" />
                            </TableCell>
                          ))}
                        </TableRow>
                      ))}
                    {!dataLoading && history.length === 0 && (
                      <TableRow>
                        <TableCell
                          colSpan={6}
                          className="py-12 text-center text-sm text-muted-foreground"
                        >
                          No bookings for this station yet.
                        </TableCell>
                      </TableRow>
                    )}
                    {!dataLoading &&
                      history.map((booking) => (
                        <TableRow key={booking.bookingId}>
                          <TableCell
                            className="font-mono text-xs"
                            title={booking.bookingId}
                          >
                            {String(booking.bookingId).slice(0, 6)}…
                            {String(booking.bookingId).slice(-4)}
                          </TableCell>
                          <TableCell
                            className="font-mono text-xs"
                            title={booking.userId}
                          >
                            {String(booking.userId).slice(0, 6)}…
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={STATUS_VARIANT[booking.status] ?? "outline"}
                            >
                              {booking.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right font-medium">
                            {formatCurrency(booking.agreedPrice)}
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-sm">
                            {formatDate(booking.bookedAt)}
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                            {formatDate(booking.startTime)} →{" "}
                            {formatDate(booking.endTime)}
                          </TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
