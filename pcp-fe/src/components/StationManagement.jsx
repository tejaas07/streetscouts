"use client";

import { useState } from "react";
import useSWR from "swr";
import { MapPin, Plus, RefreshCw, Trash2, X } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  CONNECTOR_TYPES,
  OPERATIONAL_STATUSES,
  createStation,
  deleteStation,
  listStations,
  updateStationStatus,
} from "@/services/stationService";
import { getStoredAuthSession } from "@/lib/authSession";

const STATUS_VARIANT = {
  AVAILABLE: "default",
  MAINTENANCE: "secondary",
  OUT_OF_ORDER: "destructive",
};

const errorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

const EMPTY_FORM = {
  name: "",
  address: "",
  lat: "",
  lng: "",
  connectorType: "CCS",
  operationalStatus: "AVAILABLE",
};

const selectClass =
  "h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50";

function CreateStationForm({ ownerId, onCreated, onCancel }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const update = (field) => (event) =>
    setForm((prev) => ({ ...prev, [field]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    if (!form.name || !form.address || form.lat === "" || form.lng === "") {
      setError("Name, address, latitude and longitude are required.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      await createStation({
        ownerId,
        name: form.name,
        connectorType: form.connectorType,
        operationalStatus: form.operationalStatus,
        location: {
          address: form.address,
          lat: Number(form.lat),
          lng: Number(form.lng),
        },
      });
      setForm(EMPTY_FORM);
      onCreated();
    } catch (err) {
      setError(errorMessage(err, "Could not create station."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle>New station</CardTitle>
        <Button variant="ghost" size="icon" onClick={onCancel}>
          <X className="size-4" />
        </Button>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="name">Station name</Label>
            <Input id="name" value={form.name} onChange={update("name")} placeholder="Dortmund Hbf FastCharge" />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="address">Address</Label>
            <Input id="address" value={form.address} onChange={update("address")} placeholder="Königswall 15, 44137 Dortmund" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="lat">Latitude</Label>
            <Input id="lat" type="number" step="any" value={form.lat} onChange={update("lat")} placeholder="51.5175" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="lng">Longitude</Label>
            <Input id="lng" type="number" step="any" value={form.lng} onChange={update("lng")} placeholder="7.4590" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="connectorType">Connector</Label>
            <select id="connectorType" value={form.connectorType} onChange={update("connectorType")} className={selectClass}>
              {CONNECTOR_TYPES.map((type) => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="operationalStatus">Status</Label>
            <select id="operationalStatus" value={form.operationalStatus} onChange={update("operationalStatus")} className={selectClass}>
              {OPERATIONAL_STATUSES.map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
          {error && (
            <p className="text-sm text-destructive sm:col-span-2">{error}</p>
          )}
          <div className="flex justify-end gap-2 sm:col-span-2">
            <Button type="button" variant="ghost" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Creating…" : "Create station"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function StationCard({ station, onChanged }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const changeStatus = async (operationalStatus) => {
    setBusy(true);
    setError("");
    try {
      await updateStationStatus(station._id, { operationalStatus });
      await onChanged();
    } catch (err) {
      setError(errorMessage(err, "Could not update status."));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    setError("");
    try {
      await deleteStation(station._id);
      await onChanged();
    } catch (err) {
      setError(errorMessage(err, "Could not delete station."));
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardContent className="space-y-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="font-semibold">{station.name}</p>
            <p className="flex items-center gap-1 text-sm text-muted-foreground">
              <MapPin className="size-3.5" />
              {station.location?.address}
            </p>
          </div>
          <Badge variant={STATUS_VARIANT[station.operationalStatus] ?? "outline"}>
            {station.operationalStatus}
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <Badge variant="outline">{station.connectorType}</Badge>
          {station.inUse && <Badge variant="secondary">In use</Badge>}
          <span className="font-mono" title={station._id}>
            {String(station._id).slice(0, 6)}…
          </span>
        </div>

        {error && <p className="text-sm text-destructive">{error}</p>}

        <div className="flex items-center justify-between gap-2 pt-1">
          <select
            value={station.operationalStatus}
            onChange={(event) => changeStatus(event.target.value)}
            disabled={busy}
            className={selectClass + " max-w-[12rem]"}
          >
            {OPERATIONAL_STATUSES.map((status) => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
          <Button variant="destructive" size="sm" onClick={remove} disabled={busy}>
            <Trash2 className="size-3.5" />
            Delete
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default function StationManagement() {
  const session = typeof window !== "undefined" ? getStoredAuthSession() : null;
  const ownerId = session?.user?.id ?? "";
  const [showForm, setShowForm] = useState(false);

  const {
    data: stations = [],
    error,
    isLoading,
    mutate,
  } = useSWR(ownerId ? ["owner-stations", ownerId] : null, () =>
    listStations({ ownerId })
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {stations.length} station{stations.length === 1 ? "" : "s"} registered
        </p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => mutate()} disabled={isLoading}>
            <RefreshCw className={isLoading ? "size-4 animate-spin" : "size-4"} />
            Refresh
          </Button>
          <Button size="sm" onClick={() => setShowForm((value) => !value)}>
            <Plus className="size-4" />
            Add station
          </Button>
        </div>
      </div>

      {showForm && (
        <CreateStationForm
          ownerId={ownerId}
          onCancel={() => setShowForm(false)}
          onCreated={() => {
            setShowForm(false);
            mutate();
          }}
        />
      )}

      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {errorMessage(error, "Could not load stations.")}
        </div>
      )}

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Card key={index}>
              <CardContent className="p-5">
                <Skeleton className="h-24 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : stations.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            You have no stations yet. Click “Add station” to register one.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {stations.map((station) => (
            <StationCard key={station._id} station={station} onChanged={mutate} />
          ))}
        </div>
      )}
    </div>
  );
}
