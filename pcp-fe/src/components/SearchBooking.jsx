"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { BookingMap } from "@/components/BookingMap";
import { getStoredAuthSession, getStoredUserId } from "@/lib/authSession";

const API_BASE =
  process.env.NEXT_PUBLIC_BOOKING_SERVICE_URL || "http://localhost:3005/api";

const apiUrl = (path) => `${API_BASE.replace(/\/$/, "")}${path}`;
const toArray = (value) =>
  Array.isArray(value) ? value : value ? [value] : [];
const formatSlotPrice = (slot) =>
  `EUR ${Number(slot?.offeredPrice ?? 0).toFixed(2)}`;
const formatSlotTimeRange = (slot, localeOptions) =>
  `${new Date(slot.startTime).toLocaleString(undefined, localeOptions)} to ${new Date(
    slot.endTime,
  ).toLocaleString(undefined, localeOptions)}`;
const formatOfferLink = (offerId) =>
  offerId ? `Linked offer: ${offerId}` : "No linked offer";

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
        setBookings(toArray(data));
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

  const createBooking = async (slotId) => {
    setMessage("");

    if (!form.userId) {
      setMessage("Please enter a user ID before booking.");
      return;
    }

    try {
      const response = await fetch(apiUrl("/bookings"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slotId, userId: form.userId }),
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
    <div className="mx-auto w-full max-w-5xl px-6 py-10">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold">
            Search and Book Charging Stations
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Search available stations, explore them on the map, then reserve an
            availability slot.
          </p>
          {session?.user?.email ? (
            <p className="mt-2 text-sm text-muted-foreground">
              Signed in as {session.user.email}
            </p>
          ) : null}
        </div>
        <Link
          href="/dashboard"
          className="text-sm text-primary hover:underline"
        >
          Back to dashboard
        </Link>
      </div>

      <form
        onSubmit={searchAvailability}
        className="grid gap-6 rounded-3xl border border-border bg-background p-6 shadow-sm"
      >
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="userId">User ID</FieldLabel>
            <Input
              id="userId"
              name="userId"
              type="text"
              value={form.userId}
              onChange={handleChange}
              placeholder="Enter your user ID"
              required
            />
            <FieldDescription>
              If you signed in, your user ID is prefilled automatically.
            </FieldDescription>
          </Field>
          <Field>
            <FieldLabel htmlFor="from">From</FieldLabel>
            <Input
              id="from"
              name="from"
              type="datetime-local"
              value={form.from}
              onChange={handleChange}
              required
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="to">To</FieldLabel>
            <Input
              id="to"
              name="to"
              type="datetime-local"
              value={form.to}
              onChange={handleChange}
              required
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="connectorType">Connector Type</FieldLabel>
            <select
              id="connectorType"
              name="connectorType"
              value={form.connectorType}
              onChange={handleChange}
              className="h-8 w-full rounded-lg border border-input bg-transparent px-2 text-base outline-none"
            >
              <option value="TYPE2">TYPE2</option>
              <option value="CCS">CCS</option>
              <option value="CHADEMO">CHADEMO</option>
              <option value="OTHER">OTHER</option>
            </select>
          </Field>
          <Field>
            <FieldLabel htmlFor="latitude">Latitude</FieldLabel>
            <Input
              id="latitude"
              name="latitude"
              type="number"
              step="0.000001"
              value={form.latitude}
              onChange={handleChange}
              required
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="longitude">Longitude</FieldLabel>
            <Input
              id="longitude"
              name="longitude"
              type="number"
              step="0.000001"
              value={form.longitude}
              onChange={handleChange}
              required
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="radiusKm">Search radius (km)</FieldLabel>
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
          </Field>
        </FieldGroup>

        <div className="flex justify-end">
          <Button type="submit" variant="default">
            {loading ? "Searching..." : "Search Availability"}
          </Button>
        </div>
      </form>

      {message ? (
        <div className="mt-6 rounded-2xl border border-border bg-muted px-4 py-3 text-sm text-foreground">
          {message}
        </div>
      ) : null}

      <div className="mt-6">
        <BookingMap
          title={selectedStation ? selectedStation.name : "Search area"}
          subtitle={
            selectedStation
              ? `${selectedStation.location.address} • ${selectedStation.connectorType}`
              : `Showing available stations within ${form.radiusKm} km of ${form.latitude}, ${form.longitude}`
          }
          centerLatitude={Number(form.latitude)}
          centerLongitude={Number(form.longitude)}
          radiusKm={Number(form.radiusKm)}
          markerLatitude={selectedStation?.location?.latitude}
          markerLongitude={selectedStation?.location?.longitude}
        />
      </div>

      <div className="mt-6 rounded-3xl border border-border bg-background p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold">Nearby slots</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Nearby charging slots are shown by default. Click one to focus it
              on the map and book it.
            </p>
          </div>
        </div>

        {featuredLoading ? (
          <div className="rounded-3xl border border-dashed border-border bg-muted p-6 text-sm text-muted-foreground">
            Loading nearby slots...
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
                  createBooking(slot._id);
                }}
                className="group rounded-3xl border border-border bg-slate-50 p-3 text-left transition hover:border-primary hover:bg-primary/10"
              >
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-primary text-white shadow-sm">
                    EV
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      {station.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {station.location.address}
                    </p>
                  </div>
                </div>
                <div className="mt-3 grid gap-2 text-xs text-muted-foreground">
                  <p>Connector: {station.connectorType}</p>
                  <p>
                    {formatSlotTimeRange(slot, {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                  <p>{formatSlotPrice(slot)}</p>
                  {slot.offerId ? <p>{formatOfferLink(slot.offerId)}</p> : null}
                </div>
                <div className="mt-4 text-sm font-semibold text-primary group-hover:text-primary/90">
                  Book now
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-border bg-muted p-6 text-sm text-muted-foreground">
            No nearby slots found for the selected default location.
          </div>
        )}
      </div>

      <div className="mt-8 grid gap-6">
        {results.length > 0 ? (
          results.map(({ station, slot }) => (
            <div
              key={slot._id}
              className="rounded-3xl border border-border bg-background p-6 shadow-sm"
            >
              <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-semibold">{station.name}</h2>
                  <p className="text-sm text-muted-foreground">
                    {station.location.address}
                  </p>
                </div>
                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSelectedStation(station);
                      setSelectedSlot(slot);
                    }}
                  >
                    View on Map
                  </Button>
                  <Button onClick={() => createBooking(slot._id)}>
                    Book Slot
                  </Button>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl bg-muted p-4">
                  <p className="text-sm text-muted-foreground">Connector</p>
                  <p>{station.connectorType}</p>
                </div>
                <div className="rounded-2xl bg-muted p-4">
                  <p className="text-sm text-muted-foreground">Power</p>
                  <p>{station.powerCapacityKw} kW</p>
                </div>
                <div className="rounded-2xl bg-muted p-4">
                  <p className="text-sm text-muted-foreground">Slot Price</p>
                  <p>{formatSlotPrice(slot)}</p>
                </div>
                <div className="rounded-2xl bg-muted p-4">
                  <p className="text-sm text-muted-foreground">Available</p>
                  <p>{formatSlotTimeRange(slot)}</p>
                </div>
                <div className="rounded-2xl bg-muted p-4">
                  <p className="text-sm text-muted-foreground">Offer Link</p>
                  <p>{formatOfferLink(slot.offerId)}</p>
                </div>
              </div>
              <div className="mt-6 rounded-3xl border border-border bg-slate-50 p-4 text-sm text-muted-foreground">
                <p className="text-sm text-muted-foreground">
                  Map coordinates:
                </p>
                <p>
                  {station.location.latitude.toFixed(6)},{" "}
                  {station.location.longitude.toFixed(6)}
                </p>
                {selectedSlot?._id === slot._id ? (
                  <p className="mt-3 font-medium text-foreground">
                    Highlighted on the map above.
                  </p>
                ) : null}
              </div>
            </div>
          ))
        ) : (
          <div className="mt-4 rounded-3xl border border-dashed border-border bg-background p-6 text-center text-sm text-muted-foreground">
            No search results yet.
          </div>
        )}
      </div>

      <div className="mt-8 rounded-3xl border border-border bg-background p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold">My bookings</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Review the bookings created through the booking service and cancel
              pending or confirmed ones if needed.
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Use refresh to load the latest booking state for the current user.
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() => loadBookings(form.userId)}
            disabled={!form.userId || bookingsLoading}
          >
            {bookingsLoading ? "Refreshing..." : "Refresh"}
          </Button>
        </div>

        {!form.userId ? (
          <div className="rounded-3xl border border-dashed border-border bg-muted p-6 text-sm text-muted-foreground">
            Enter or sign in with a user ID to load your bookings.
          </div>
        ) : bookings.length > 0 ? (
          <div className="grid gap-4">
            {bookings.map((booking) => (
              <div
                key={booking._id}
                className="rounded-2xl border border-border bg-slate-50 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="grid gap-2 text-sm text-muted-foreground">
                    <p>
                      <span className="font-medium text-foreground">
                        Booking:
                      </span>{" "}
                      {booking._id}
                    </p>
                    <p>
                      <span className="font-medium text-foreground">
                        Status:
                      </span>{" "}
                      {booking.bookingStatus}
                    </p>
                    <p>
                      <span className="font-medium text-foreground">Slot:</span>{" "}
                      {formatSlotTimeRange(booking)}
                    </p>
                    <p>
                      <span className="font-medium text-foreground">
                        Price:
                      </span>{" "}
                      EUR {Number(booking.agreedPrice).toFixed(2)}
                    </p>
                    {booking.offerId ? (
                      <p>
                        <span className="font-medium text-foreground">
                          Offer:
                        </span>{" "}
                        {booking.offerId}
                      </p>
                    ) : null}
                    {booking.chargingSessionId ? (
                      <p>
                        <span className="font-medium text-foreground">
                          Charging session:
                        </span>{" "}
                        {booking.chargingSessionId}
                      </p>
                    ) : null}
                  </div>
                  {booking.bookingStatus === "PENDING_PAYMENT" ||
                  booking.bookingStatus === "CONFIRMED" ? (
                    <Button
                      variant="outline"
                      onClick={() => cancelBooking(booking._id)}
                    >
                      Cancel Booking
                    </Button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-border bg-muted p-6 text-sm text-muted-foreground">
            No bookings found for this user yet.
          </div>
        )}
      </div>
    </div>
  );
}
