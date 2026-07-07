"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

const OFFER_API_BASE = process.env.NEXT_PUBLIC_OFFER_SERVICE_URL || "http://localhost:3004/api/offers";
const BOOKING_API_BASE = process.env.NEXT_PUBLIC_BOOKING_SERVICE_URL || "http://localhost:3005/api";
const offerApiUrl = (path) => `${OFFER_API_BASE.replace(/\/$/, "")}${path}`;
const bookingApiUrl = (path) => `${BOOKING_API_BASE.replace(/\/$/, "")}${path}`;

const formatDateTime = (value) =>
  value ? new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "—";

const formatPrice = (offer) =>
  offer?.price ? `EUR ${Number(offer.price.amount ?? 0).toFixed(2)}` : "EUR 0.00";

export function OffersBrowser() {
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [bookingUserId, setBookingUserId] = useState("");
  const [isBooking, setIsBooking] = useState(false);
  const [pendingOfferId, setPendingOfferId] = useState(null);
  const [lastBookingId, setLastBookingId] = useState("");
  const [filters, setFilters] = useState({ stationId: "", status: "AVAILABLE", from: "", to: "" });

  const loadOffers = async () => {
    setLoading(true);
    setMessage("");
    try {
      const params = new URLSearchParams();
      if (filters.stationId) params.set("stationId", filters.stationId);
      if (filters.status) params.set("status", filters.status);
      if (filters.from) params.set("from", filters.from);
      if (filters.to) params.set("to", filters.to);

      const response = await fetch(offerApiUrl(`/${params.toString() ? `?${params.toString()}` : ""}`));
      const data = await response.json();
      if (!response.ok) {
        setMessage(data.message || "Failed to load offers");
        setOffers([]);
      } else {
        setOffers(Array.isArray(data) ? data : []);
      }
    } catch (error) {
      setMessage(error.message || "Failed to load offers");
      setOffers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOffers();
  }, []);

  const bookOffer = async (offer) => {
    if (!bookingUserId) {
      setMessage("Please enter a user ID before booking an offer.");
      return;
    }

    const confirmed = window.confirm(`Book offer ${offer._id} for user ${bookingUserId}?`);
    if (!confirmed) return;

    setIsBooking(true);
    setPendingOfferId(offer._id);
    setMessage(`Creating booking for offer ${offer._id}...`);

    try {
      const response = await fetch(bookingApiUrl("/bookings"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ offerId: offer._id, userId: bookingUserId }),
      });
      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Booking failed");
        setLastBookingId("");
      } else {
        setLastBookingId(data._id);
        setMessage(`Booking created successfully: ${data._id}`);
        await loadOffers();
      }
    } catch (error) {
      setMessage(error.message || "Booking failed");
      setLastBookingId("");
    } finally {
      setIsBooking(false);
      setPendingOfferId(null);
    }
  };

  const visibleOffers = useMemo(() => {
    if (!filters.from && !filters.to) return offers;
    const from = filters.from ? new Date(filters.from).getTime() : null;
    const to = filters.to ? new Date(filters.to).getTime() : null;

    return offers.filter((offer) => {
      const start = new Date(offer?.timeInterval?.startTime).getTime();
      const end = new Date(offer?.timeInterval?.endTime).getTime();
      if (from != null && end <= from) return false;
      if (to != null && start >= to) return false;
      return true;
    });
  }, [offers, filters.from, filters.to]);

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-10">
      <div className="mb-8 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">Available Offers</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Browse offers by station, status, and time window before booking.
          </p>
        </div>
        <Link href="/dashboard" className="text-sm text-primary hover:underline">
          Back to dashboard
        </Link>
      </div>

      <div className="mb-6 rounded-3xl border border-border bg-background p-6 shadow-sm">
        <div className="grid gap-4 md:grid-cols-5">
          <div className="md:col-span-1">
            <label className="mb-2 block text-sm font-medium">User ID</label>
            <input
              value={bookingUserId}
              onChange={(event) => setBookingUserId(event.target.value)}
              className="h-10 w-full rounded-lg border border-input bg-transparent px-3 text-sm"
              placeholder="Enter user ID"
            />
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium">Station ID</label>
            <input
              value={filters.stationId}
              onChange={(event) => setFilters((current) => ({ ...current, stationId: event.target.value }))}
              className="h-10 w-full rounded-lg border border-input bg-transparent px-3 text-sm"
              placeholder="station-1"
            />
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium">Status</label>
            <select
              value={filters.status}
              onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value }))}
              className="h-10 w-full rounded-lg border border-input bg-transparent px-3 text-sm"
            >
              <option value="AVAILABLE">AVAILABLE</option>
              <option value="HELD">HELD</option>
              <option value="BOOKED">BOOKED</option>
              <option value="CANCELLED">CANCELLED</option>
            </select>
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium">From</label>
            <input
              type="datetime-local"
              value={filters.from}
              onChange={(event) => setFilters((current) => ({ ...current, from: event.target.value }))}
              className="h-10 w-full rounded-lg border border-input bg-transparent px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium">To</label>
            <input
              type="datetime-local"
              value={filters.to}
              onChange={(event) => setFilters((current) => ({ ...current, to: event.target.value }))}
              className="h-10 w-full rounded-lg border border-input bg-transparent px-3 text-sm"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-3">
          <Button onClick={loadOffers}>Search offers</Button>
          <Button variant="outline" onClick={() => {
            setFilters({ stationId: "", status: "AVAILABLE", from: "", to: "" });
            loadOffers();
          }}>
            Clear
          </Button>
        </div>
      </div>

      {message ? (
        <div className="mb-6 rounded-2xl border border-border bg-muted px-4 py-3 text-sm text-foreground">
          {message}
          {lastBookingId ? <span className="mt-1 block font-medium">Latest booking ID: {lastBookingId}</span> : null}
        </div>
      ) : null}

      {loading ? (
        <div className="rounded-3xl border border-dashed border-border bg-background p-6 text-sm text-muted-foreground">
          Loading offers...
        </div>
      ) : visibleOffers.length > 0 ? (
        <div className="grid gap-4">
          {visibleOffers.map((offer) => (
            <div key={offer._id} className="rounded-3xl border border-border bg-background p-6 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-foreground">Offer {offer._id}</p>
                  <p className="mt-1 text-sm text-muted-foreground">Station: {offer.stationId}</p>
                  <p className="mt-1 text-sm text-muted-foreground">Status: {offer.status}</p>
                </div>
                <div className="rounded-2xl bg-muted px-3 py-2 text-sm font-medium">
                  {formatPrice(offer)}
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <div className="grid gap-3 md:grid-cols-3">
                <div className="rounded-2xl bg-muted p-4 text-sm">
                  <p className="text-muted-foreground">Starts</p>
                  <p className="mt-1 font-medium">{formatDateTime(offer?.timeInterval?.startTime)}</p>
                </div>
                <div className="rounded-2xl bg-muted p-4 text-sm">
                  <p className="text-muted-foreground">Ends</p>
                  <p className="mt-1 font-medium">{formatDateTime(offer?.timeInterval?.endTime)}</p>
                </div>
                  <div className="rounded-2xl bg-muted p-4 text-sm">
                    <p className="text-muted-foreground">Owner</p>
                    <p className="mt-1 font-medium">{offer.ownerId || "—"}</p>
                  </div>
                </div>
                <Button
                  onClick={() => bookOffer(offer)}
                  disabled={offer.status !== "AVAILABLE" || isBooking || !bookingUserId}
                >
                  {isBooking && pendingOfferId === offer._id
                    ? "Booking..."
                    : offer.status === "AVAILABLE"
                      ? "Book this offer"
                      : "Unavailable"}
                </Button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-border bg-background p-6 text-sm text-muted-foreground">
          No offers found for the selected filters.
        </div>
      )}
    </div>
  );
}
