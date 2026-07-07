"use client";

import { useMemo, useState } from "react";
import useSWR from "swr";
import dayjs from "dayjs";
import { Plus, RefreshCw, Tag, Trash2, X } from "lucide-react";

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
// import { useAuthSession } from "@/lib/useAuthSession";
import { listStations } from "@/services/stationService";
import {
  SUPPORTED_CURRENCIES,
  createOffer,
  deleteOffer,
  listOffers,
} from "@/services/offerService";
import { getStoredAuthSession } from "@/lib/authSession";

const STATUS_VARIANT = {
  AVAILABLE: "default",
  HELD: "secondary",
  BOOKED: "outline",
  CANCELLED: "destructive",
};

const errorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

const formatDateTime = (value) =>
  value ? dayjs(value).format("DD MMM YYYY, HH:mm") : "—";

const formatPrice = (price) =>
  price ? `${Number(price.amount).toFixed(2)} ${price.currency}` : "—";

const selectClass =
  "h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50";

function CreateOfferForm({ ownerId, stations, onCreated, onCancel }) {
  const [form, setForm] = useState({
    stationId: stations[0]?._id ?? "",
    startTime: "",
    endTime: "",
    amount: "",
    currency: "EUR",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const update = (field) => (event) =>
    setForm((prev) => ({ ...prev, [field]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    if (!form.stationId || !form.startTime || !form.endTime || form.amount === "") {
      setError("Station, start, end and price are required.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      await createOffer({
        ownerId,
        stationId: form.stationId,
        startTime: new Date(form.startTime).toISOString(),
        endTime: new Date(form.endTime).toISOString(),
        amount: form.amount,
        currency: form.currency,
      });
      onCreated();
    } catch (err) {
      setError(errorMessage(err, "Could not create offer."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle>New offer</CardTitle>
        <Button variant="ghost" size="icon" onClick={onCancel}>
          <X className="size-4" />
        </Button>
      </CardHeader>
      <CardContent>
        {stations.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            You need at least one station before creating an offer.
          </p>
        ) : (
          <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="stationId">Station</Label>
              <select id="stationId" value={form.stationId} onChange={update("stationId")} className={selectClass}>
                {stations.map((station) => (
                  <option key={station._id} value={station._id}>
                    {station.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="startTime">Start</Label>
              <Input id="startTime" type="datetime-local" value={form.startTime} onChange={update("startTime")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="endTime">End</Label>
              <Input id="endTime" type="datetime-local" value={form.endTime} onChange={update("endTime")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="amount">Price</Label>
              <Input id="amount" type="number" min="0" step="0.01" value={form.amount} onChange={update("amount")} placeholder="12.50" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="currency">Currency</Label>
              <select id="currency" value={form.currency} onChange={update("currency")} className={selectClass}>
                {SUPPORTED_CURRENCIES.map((currency) => (
                  <option key={currency} value={currency}>{currency}</option>
                ))}
              </select>
            </div>
            {error && <p className="text-sm text-destructive sm:col-span-2">{error}</p>}
            <div className="flex justify-end gap-2 sm:col-span-2">
              <Button type="button" variant="ghost" onClick={onCancel}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? "Creating…" : "Create offer"}
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}

export default function OfferManagement() {
   const session = typeof window !== "undefined" ? getStoredAuthSession() : null;
  const ownerId = session?.user?.id ?? "";
  const [showForm, setShowForm] = useState(false);
  const [rowError, setRowError] = useState("");
  const [busyId, setBusyId] = useState("");

  const {
    data: offers = [],
    error,
    isLoading,
    mutate,
  } = useSWR(ownerId ? ["owner-offers", ownerId] : null, () =>
    listOffers({ ownerId })
  );

  const { data: stations = [] } = useSWR(
    ownerId ? ["owner-stations-for-offers", ownerId] : null,
    () => listStations({ ownerId })
  );

  const stationNames = useMemo(() => {
    const map = {};
    for (const station of stations) map[station._id] = station.name;
    return map;
  }, [stations]);

  const withdraw = async (offer) => {
    setBusyId(offer._id);
    setRowError("");
    try {
      await deleteOffer(offer._id);
      await mutate();
    } catch (err) {
      setRowError(errorMessage(err, "Could not withdraw offer."));
    } finally {
      setBusyId("");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {offers.length} offer{offers.length === 1 ? "" : "s"}
        </p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => mutate()} disabled={isLoading}>
            <RefreshCw className={isLoading ? "size-4 animate-spin" : "size-4"} />
            Refresh
          </Button>
          <Button size="sm" onClick={() => setShowForm((value) => !value)}>
            <Plus className="size-4" />
            Create offer
          </Button>
        </div>
      </div>

      {showForm && (
        <CreateOfferForm
          ownerId={ownerId}
          stations={stations}
          onCancel={() => setShowForm(false)}
          onCreated={() => {
            setShowForm(false);
            mutate();
          }}
        />
      )}

      {(error || rowError) && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {rowError || errorMessage(error, "Could not load offers.")}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Tag className="size-5 text-primary" />
            Offers
          </CardTitle>
          <CardDescription>
            Availability offers you publish for your stations. A held/booked offer
            is tied to a booking and cannot be withdrawn.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto rounded-lg border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Station</TableHead>
                  <TableHead>Window</TableHead>
                  <TableHead className="text-right">Price</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Linked booking</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading &&
                  Array.from({ length: 4 }).map((_, index) => (
                    <TableRow key={index}>
                      {Array.from({ length: 6 }).map((__, cell) => (
                        <TableCell key={cell}>
                          <Skeleton className="h-4 w-full" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}

                {!isLoading && offers.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="py-12 text-center text-sm text-muted-foreground">
                      No offers yet. Create one to make a station bookable.
                    </TableCell>
                  </TableRow>
                )}

                {!isLoading &&
                  offers.map((offer) => {
                    const canWithdraw =
                      offer.status === "AVAILABLE" || offer.status === "CANCELLED";
                    const linkedBooking =
                      offer.confirmedBookingId || offer.heldByBookingId;
                    return (
                      <TableRow key={offer._id}>
                        <TableCell className="font-medium">
                          {stationNames[offer.stationId] ?? (
                            <span className="font-mono text-xs" title={offer.stationId}>
                              {String(offer.stationId).slice(0, 8)}…
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm">
                          {formatDateTime(offer.timeInterval?.startTime)}
                          <span className="text-muted-foreground"> → </span>
                          {formatDateTime(offer.timeInterval?.endTime)}
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {formatPrice(offer.price)}
                        </TableCell>
                        <TableCell>
                          <Badge variant={STATUS_VARIANT[offer.status] ?? "outline"}>
                            {offer.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-mono text-xs" title={linkedBooking || ""}>
                          {linkedBooking ? `${String(linkedBooking).slice(0, 8)}…` : "—"}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="destructive"
                            size="sm"
                            disabled={!canWithdraw || busyId === offer._id}
                            onClick={() => withdraw(offer)}
                            title={canWithdraw ? "Withdraw offer" : "Offer is tied to a booking"}
                          >
                            <Trash2 className="size-3.5" />
                            Withdraw
                          </Button>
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
