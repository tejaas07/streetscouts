"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

const API_BASE = process.env.NEXT_PUBLIC_BOOKING_SERVICE_URL || "http://localhost:3005/api";

const buildStaticMapUrl = (latitude, longitude, zoom = 13, width = 660, height = 260) => {
  const lat = Number(latitude);
  const lng = Number(longitude);
  return `https://staticmap.openstreetmap.de/staticmap.php?center=${lat},${lng}&zoom=${zoom}&size=${width}x${height}&markers=${lat},${lng},red`;
};

export function SearchBooking() {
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
  const [searchMapUrl, setSearchMapUrl] = useState("");
  const [featuredSlots, setFeaturedSlots] = useState([]);
  const [featuredLoading, setFeaturedLoading] = useState(true);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  useEffect(() => {
    const loadFeatured = async () => {
      setFeaturedLoading(true);
      try {
        const params = new URLSearchParams();
        params.set("latitude", form.latitude);
        params.set("longitude", form.longitude);
        params.set("radiusKm", form.radiusKm);

        const res = await fetch(`${API_BASE}/api/stations/featured?${params.toString()}`);
        const data = await res.json();
        if (res.ok) {
          setFeaturedSlots(data);
        }
      } catch (error) {
        console.warn("Failed to load featured slots", error);
      } finally {
        setFeaturedLoading(false);
      }
    };

    loadFeatured();
  }, []);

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

      const response = await fetch(`${API_BASE}/api/stations/search?${searchParams.toString()}`);
      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Search failed");
        setResults([]);
        setSearchMapUrl("");
      } else {
        setResults(data);
        setSearchMapUrl(buildStaticMapUrl(form.latitude, form.longitude, 12, 760, 260));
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
      const response = await fetch(`${API_BASE}/api/bookings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slotId, userId: form.userId }),
      });
      const data = await response.json();
      if (!response.ok) {
        setMessage(data.message || "Booking failed");
      } else {
        setMessage(`Booking successful: ${data._id} (${data.bookingStatus})`);
        setResults((current) => current.filter((item) => item.slot._id !== slotId));
        setFeaturedSlots((current) => current.filter((item) => item.slot._id !== slotId));
      }
    } catch (error) {
      setMessage(error.message);
    }
  };

  return (
    <div className="mx-auto w-full max-w-4xl px-6 py-10">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold">Search and Book Charging Stations</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Search available stations, filter by connector type and radius, then reserve an availability slot.
          </p>
        </div>
        <Link href="/" className="text-sm text-primary hover:underline">
          Back to signup
        </Link>
      </div>

      <form onSubmit={searchAvailability} className="grid gap-6 rounded-3xl border border-border bg-background p-6 shadow-sm">
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="userId">User ID</FieldLabel>
            <Input id="userId" name="userId" type="text" value={form.userId} onChange={handleChange} placeholder="Enter your user ID" required />
            <FieldDescription>Use an existing user ID to create a booking.</FieldDescription>
          </Field>
          <Field>
            <FieldLabel htmlFor="from">From</FieldLabel>
            <Input id="from" name="from" type="datetime-local" value={form.from} onChange={handleChange} required />
          </Field>
          <Field>
            <FieldLabel htmlFor="to">To</FieldLabel>
            <Input id="to" name="to" type="datetime-local" value={form.to} onChange={handleChange} required />
          </Field>
          <Field>
            <FieldLabel htmlFor="connectorType">Connector Type</FieldLabel>
            <select id="connectorType" name="connectorType" value={form.connectorType} onChange={handleChange} className="h-8 w-full rounded-lg border border-input bg-transparent px-2 text-base outline-none">
              <option value="TYPE2">TYPE2</option>
              <option value="CCS">CCS</option>
              <option value="CHADEMO">CHAdeMO</option>
              <option value="OTHER">OTHER</option>
            </select>
          </Field>
          <Field>
            <FieldLabel htmlFor="latitude">Latitude</FieldLabel>
            <Input id="latitude" name="latitude" type="number" step="0.000001" value={form.latitude} onChange={handleChange} required />
          </Field>
          <Field>
            <FieldLabel htmlFor="longitude">Longitude</FieldLabel>
            <Input id="longitude" name="longitude" type="number" step="0.000001" value={form.longitude} onChange={handleChange} required />
          </Field>
          <Field>
            <FieldLabel htmlFor="radiusKm">Search radius (km)</FieldLabel>
            <Input id="radiusKm" name="radiusKm" type="number" step="1" min="1" value={form.radiusKm} onChange={handleChange} required />
          </Field>
        </FieldGroup>

        <div className="flex justify-end">
          <Button type="submit" variant="default">{loading ? "Searching…" : "Search Availability"}</Button>
        </div>
      </form>

      {message ? (
        <div className="mt-6 rounded-2xl border border-border bg-muted px-4 py-3 text-sm text-foreground">
          {message}
        </div>
      ) : null}

      <div className="mt-6 rounded-3xl border border-border bg-background p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold">Nearby slots</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              6 nearby charging slots are shown by default. Click a slot to book it instantly.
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
                onClick={() => createBooking(slot._id)}
                className="group rounded-3xl border border-border bg-slate-50 p-3 text-left transition hover:border-primary hover:bg-primary/10"
              >
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-primary text-white shadow-sm">
                    ⚡
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{station.name}</p>
                    <p className="text-xs text-muted-foreground">{station.location.address}</p>
                  </div>
                </div>
                <div className="mt-3 grid gap-2 text-xs text-muted-foreground">
                  <p>Connector: {station.connectorType}</p>
                  <p>{new Date(slot.startTime).toLocaleTimeString()} - {new Date(slot.endTime).toLocaleTimeString()}</p>
                  <p>€{slot.offeredPrice.toFixed(2)}</p>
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

      {searchMapUrl ? (
        <div className="mt-6 overflow-hidden rounded-3xl border border-border bg-background shadow-sm">
          <div className="px-6 py-4">
            <h2 className="text-xl font-semibold">Search area</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Showing available stations within {form.radiusKm} km of {form.latitude}, {form.longitude}
            </p>
          </div>
          <div className="relative h-[260px] w-full overflow-hidden rounded-b-3xl border-t border-border bg-slate-100">
            <img
              src={searchMapUrl}
              alt="Search area map"
              className="h-full w-full object-cover"
              loading="lazy"
            />
          </div>
        </div>
      ) : null}

      <div className="mt-8 grid gap-6">
        {results.length > 0 ? (
          results.map(({ station, slot }) => (
            <div key={slot._id} className="rounded-3xl border border-border bg-background p-6 shadow-sm">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-semibold">{station.name}</h2>
                  <p className="text-sm text-muted-foreground">{station.location.address}</p>
                </div>
                <Button onClick={() => createBooking(slot._id)}>Book Slot</Button>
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
                  <p>€{slot.offeredPrice.toFixed(2)}</p>
                </div>
                <div className="rounded-2xl bg-muted p-4">
                  <p className="text-sm text-muted-foreground">Available</p>
                  <p>{new Date(slot.startTime).toLocaleString()} → {new Date(slot.endTime).toLocaleString()}</p>
                </div>
              </div>
              <div className="mt-6 rounded-3xl border border-border bg-slate-50 p-4 text-sm text-muted-foreground">
                <div className="mb-4">
                  <p className="text-sm text-muted-foreground">Map coordinates:</p>
                  <p>{station.location.latitude.toFixed(6)}, {station.location.longitude.toFixed(6)}</p>
                </div>
                <img
                  src={buildStaticMapUrl(station.location.latitude, station.location.longitude, 15, 320, 180)}
                  alt={`${station.name} location map`}
                  className="w-full rounded-2xl border border-border bg-white object-cover"
                  loading="lazy"
                />
              </div>
            </div>
          ))
        ) : (
          <div className="mt-4 rounded-3xl border border-dashed border-border bg-background p-6 text-center text-sm text-muted-foreground">
            No search results yet.
          </div>
        )}
      </div>
    </div>
  );
}
