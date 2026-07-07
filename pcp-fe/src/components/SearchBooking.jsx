"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { BookingMap } from "@/components/BookingMap";
import { getStoredAuthSession, getStoredUserId } from "@/lib/authSession";

const API_BASE =
  process.env.NEXT_PUBLIC_BOOKING_SERVICE_URL || "http://localhost:3005/api";

const apiUrl = (path) => `${API_BASE.replace(/\/$/, "")}${path}`;
const toArray = (value) =>
  Array.isArray(value) ? value : value ? [value] : [];
const formatSlotPrice = (slot) =>
  `€${Number(slot?.offeredPrice ?? slot?.agreedPrice ?? 0).toFixed(2)}`;
const formatSlotTimeRange = (slot, localeOptions) =>
  `${new Date(slot.startTime).toLocaleString(undefined, localeOptions)} – ${new Date(
    slot.endTime,
  ).toLocaleString(undefined, localeOptions)}`;

const shortId = (id) =>
  id ? `${String(id).slice(0, 6)}…${String(id).slice(-4)}` : "—";

const STATUS_VARIANT = {
  CONFIRMED: "default",
  COMPLETED: "secondary",
  CANCELLED: "destructive",
  PENDING_PAYMENT: "outline",
};

export function SearchBooking() {
  const router = useRouter();

  const [form, setForm] = useState({
    from: "",
    to: "",
    connectorType: "TYPE2",
    latitude: "52.5200",
    longitude: "13.4050",
    radiusKm: "10",
    userId: "",
  });
  const [results, setResults] = useState([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [featuredSlots, setFeaturedSlots] = useState([]);
  const [featuredLoading, setFeaturedLoading] = useState(true);
  const [selectedStation, setSelectedStation] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [session, setSession] = useState(null);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const loadBookings = async (userId) => {
    if (!userId) {
      setBookings([]);
      return;
    }

    setBookingsLoading(true);
    try {
      const response = await fetch(
        apiUrl(`/bookings?userId=${encodeURIComponent(userId)}`),
      );
      const data = await response.json();
      if (response.ok) {
        const items = toArray(data);
        // Sort newest first
        items.sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        );
        setBookings(items);
      }
    } catch (error) {
      console.warn("Failed to load bookings", error);
    } finally {
      setBookingsLoading(false);
    }
  };

  useEffect(() => {
    const loadStoredSession = async () => {
      await Promise.resolve();

      const storedSession = getStoredAuthSession();
      const storedUserId = getStoredUserId();

      setSession(storedSession);

      if (storedUserId) {
        setForm((current) =>
          current.userId ? current : { ...current, userId: storedUserId },
        );
        await loadBookings(storedUserId);
      }
    };

    loadStoredSession();
  }, []);

  useEffect(() => {
    const loadFeatured = async () => {
      setFeaturedLoading(true);
      try {
        const params = new URLSearchParams();
        params.set("latitude", form.latitude);
        params.set("longitude", form.longitude);
        params.set("radiusKm", form.radiusKm);

        const response = await fetch(
          apiUrl(`/stations/featured?${params.toString()}`),
        );
        const data = await response.json();
        if (response.ok) {
          const items = toArray(data);
          setFeaturedSlots(items);
          if (!selectedStation && items[0]?.station) {
            setSelectedStation(items[0].station);
            setSelectedSlot(items[0].slot);
          }
        }
      } catch (error) {
        console.warn("Failed to load featured slots", error);
      } finally {
        setFeaturedLoading(false);
      }
    };

    loadFeatured();
  }, [form.latitude, form.longitude, form.radiusKm, selectedStation]);

  const searchAvailability = async (event) => {
    event.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      const searchParams = new URLSearchParams();
      searchParams.set("from", form.from);
      searchParams.set("to", form.to);
      searchParams.set("connectorType", form.connectorType);
      searchParams.set("latitude", form.latitude);
      searchParams.set("longitude", form.longitude);
      searchParams.set("radiusKm", form.radiusKm);

      const response = await fetch(
        apiUrl(`/stations/search?${searchParams.toString()}`),
      );
      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Search failed");
        setResults([]);
      } else {
        const items = toArray(data);
        setResults(items);
        setSelectedStation(items[0]?.station ?? null);
        setSelectedSlot(items[0]?.slot ?? null);
      }
    } catch (error) {
      setMessage(error.message);
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const createBooking = async (slot) => {
    setMessage("");

    if (!form.userId) {
      setMessage("Please enter a user ID before booking.");
      return;
    }

    const slotId = slot._id;
    try {
      const response = await fetch(apiUrl("/bookings"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slotId, offerId: slot.offerId, userId: form.userId }),
      });
      const data = await response.json();
      if (!response.ok) {
        setMessage(data.message || "Booking failed");
      } else {
        setMessage(`Booking successful: ${data._id} (${data.bookingStatus})`);
        setResults((current) =>
          current.filter((item) => item.slot._id !== slotId),
        );
        setFeaturedSlots((current) =>
          current.filter((item) => item.slot._id !== slotId),
        );
        await loadBookings(form.userId);
        router.push(`/payment/${data._id}`);
      }
    } catch (error) {
      setMessage(error.message);
    }
  };

  const cancelBooking = async (bookingId) => {
    try {
      const response = await fetch(apiUrl(`/bookings/${bookingId}/cancel`), {
        method: "PUT",
      });
      const data = await response.json();
      if (!response.ok) {
        setMessage(data.message || "Cancellation failed");
      } else {
        setMessage(`Booking cancelled: ${data._id}`);
        await loadBookings(form.userId);
      }
    } catch (error) {
      setMessage(error.message);
    }
  };

  return (
    <main className="w-full flex-1 p-6 md:p-8">
      <div className="mx-auto w-full max-w-6xl space-y-6">
        {/* Page header */}
        <header className="flex items-center justify-between">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight">
              Search &amp; Book Charging Stations
            </h1>
            <p className="text-sm text-muted-foreground">
              Find available stations nearby, explore them on the map, then
              reserve a slot.
              {session?.user?.email ? (
                <> · Signed in as <span className="font-medium text-foreground">{session.user.email}</span></>
              ) : null}
            </p>
          </div>
          <Link
            href="/dashboard"
            className="text-sm text-primary hover:underline"
          >
            Back to dashboard
          </Link>
        </header>

        {/* Search form card */}
        <Card>
          <CardHeader>
            <CardTitle>Search availability</CardTitle>
            <CardDescription>
              Set your time window, connector type, and location to find open
              charging slots.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={searchAvailability} className="space-y-6">
              {/* Row 1: From / To / Connector */}
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="from">From</Label>
                  <Input
                    id="from"
                    name="from"
                    type="datetime-local"
                    value={form.from}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="to">To</Label>
                  <Input
                    id="to"
                    name="to"
                    type="datetime-local"
                    value={form.to}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="connectorType">Connector Type</Label>
                  <select
                    id="connectorType"
                    name="connectorType"
                    value={form.connectorType}
                    onChange={handleChange}
                    className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    <option value="TYPE2">TYPE2</option>
                    <option value="CCS">CCS</option>
                    <option value="CHADEMO">CHADEMO</option>
                    <option value="OTHER">OTHER</option>
                  </select>
                </div>
              </div>

              {/* Row 2: Lat / Lng / Radius */}
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="latitude">Latitude</Label>
                  <Input
                    id="latitude"
                    name="latitude"
                    type="number"
                    step="0.000001"
                    value={form.latitude}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="longitude">Longitude</Label>
                  <Input
                    id="longitude"
                    name="longitude"
                    type="number"
                    step="0.000001"
                    value={form.longitude}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="radiusKm">Search radius (km)</Label>
                  <Input
                    id="radiusKm"
                    name="radiusKm"
                    type="number"
                    step="1"
                    min="1"
                    value={form.radiusKm}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              {/* Hidden user ID (auto-set from session) */}
              <input type="hidden" name="userId" value={form.userId} />

              <div className="flex justify-end">
                <Button type="submit" disabled={loading}>
                  {loading ? "Searching…" : "Search Availability"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Status message */}
        {message ? (
          <div className="rounded-lg border border-border bg-muted px-4 py-3 text-sm text-foreground">
            {message}
          </div>
        ) : null}

        {/* Map */}
        <BookingMap
          title={selectedStation ? selectedStation.name : "Search area"}
          subtitle={
            selectedStation
              ? `${selectedStation.location.address} · ${selectedStation.connectorType}`
              : `Stations within ${form.radiusKm} km of ${form.latitude}, ${form.longitude}`
          }
          centerLatitude={Number(form.latitude)}
          centerLongitude={Number(form.longitude)}
          radiusKm={Number(form.radiusKm)}
          markerLatitude={selectedStation?.location?.latitude}
          markerLongitude={selectedStation?.location?.longitude}
        />

        {/* Nearby slots */}
        <Card>
          <CardHeader>
            <CardTitle>Nearby slots</CardTitle>
            <CardDescription>
              Nearby charging slots are shown by default. Click one to view it on
              the map and book it.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {featuredLoading ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-36 w-full rounded-xl" />
                ))}
              </div>
            ) : featuredSlots.length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {featuredSlots.map(({ station, slot }) => (
                  <button
                    key={slot._id}
                    type="button"
                    onClick={() => {
                      setSelectedStation(station);
                      setSelectedSlot(slot);
                      createBooking(slot);
                    }}
                    className="group rounded-xl border border-border bg-muted p-4 text-left transition hover:border-primary hover:bg-primary/10"
                  >
                    <div className="flex items-center gap-3">
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-sm font-bold text-white shadow-sm">
                        EV
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {station.name}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {station.location.address}
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 grid gap-1 text-xs text-muted-foreground">
                      <p>Connector: {station.connectorType}</p>
                      <p>
                        {formatSlotTimeRange(slot, {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                      <p>{formatSlotPrice(slot)}</p>
                    </div>
                    <div className="mt-3 text-sm font-semibold text-primary group-hover:text-primary/90">
                      Book now →
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No nearby slots found for the selected location.
              </p>
            )}
          </CardContent>
        </Card>

        {/* Search results */}
        {results.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Search results</CardTitle>
              <CardDescription>
                Stations matching your search criteria. Book a slot or view it on
                the map.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto rounded-lg border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Station</TableHead>
                      <TableHead>Address</TableHead>
                      <TableHead>Connector</TableHead>
                      <TableHead>Power</TableHead>
                      <TableHead>Available</TableHead>
                      <TableHead className="text-right">Price</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {results.map(({ station, slot }) => (
                      <TableRow key={slot._id}>
                        <TableCell className="font-medium">
                          {station.name}
                        </TableCell>
                        <TableCell className="text-sm">
                          {station.location.address}
                        </TableCell>
                        <TableCell>{station.connectorType}</TableCell>
                        <TableCell>{station.powerCapacityKw} kW</TableCell>
                        <TableCell className="whitespace-nowrap text-sm">
                          {formatSlotTimeRange(slot, {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {formatSlotPrice(slot)}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setSelectedStation(station);
                                setSelectedSlot(slot);
                              }}
                            >
                              Map
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => createBooking(slot)}
                            >
                              Book
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        )}

        {/* My bookings */}
        <Card>
          <CardHeader className="gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle>My bookings</CardTitle>
                <CardDescription>
                  Review bookings created through the booking service and cancel
                  pending ones if needed.
                </CardDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => loadBookings(form.userId)}
                disabled={!form.userId || bookingsLoading}
              >
                {bookingsLoading ? "Refreshing…" : "Refresh"}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {!form.userId ? (
              <p className="py-12 text-center text-sm text-muted-foreground">
                Sign in to view your bookings.
              </p>
            ) : (
              <div className="overflow-x-auto rounded-lg border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Booking</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Charging window</TableHead>
                      <TableHead className="text-right">Price</TableHead>
                      <TableHead>Offer</TableHead>
                      <TableHead>Session</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {bookingsLoading &&
                      Array.from({ length: 3 }).map((_, i) => (
                        <TableRow key={`skel-${i}`}>
                          {Array.from({ length: 7 }).map((__, c) => (
                            <TableCell key={c}>
                              <Skeleton className="h-4 w-full" />
                            </TableCell>
                          ))}
                        </TableRow>
                      ))}

                    {!bookingsLoading && bookings.length === 0 && (
                      <TableRow>
                        <TableCell
                          colSpan={7}
                          className="py-12 text-center text-sm text-muted-foreground"
                        >
                          No bookings found yet.
                        </TableCell>
                      </TableRow>
                    )}

                    {!bookingsLoading &&
                      bookings.map((booking) => (
                        <TableRow key={booking._id}>
                          <TableCell
                            className="font-mono text-xs"
                            title={booking._id}
                          >
                            {shortId(booking._id)}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={
                                STATUS_VARIANT[booking.bookingStatus] ??
                                "outline"
                              }
                            >
                              {booking.bookingStatus}
                            </Badge>
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-sm">
                            {formatSlotTimeRange(booking, {
                              day: "2-digit",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </TableCell>
                          <TableCell className="text-right font-medium">
                            €{Number(booking.agreedPrice).toFixed(2)}
                          </TableCell>
                          <TableCell
                            className="font-mono text-xs"
                            title={booking.offerId}
                          >
                            {shortId(booking.offerId)}
                          </TableCell>
                          <TableCell
                            className="font-mono text-xs"
                            title={booking.chargingSessionId}
                          >
                            {shortId(booking.chargingSessionId)}
                          </TableCell>
                          <TableCell className="text-right">
                            {booking.bookingStatus === "PENDING_PAYMENT" ? (
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => cancelBooking(booking._id)}
                              >
                                Cancel
                              </Button>
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                —
                              </span>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
