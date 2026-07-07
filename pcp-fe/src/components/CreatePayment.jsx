"use client";
import React from "react";
import useSWR from "swr";
import dayjs from "dayjs";
import Link from "next/link";
import { useParams } from "next/navigation";
import { CheckCircle2, Calendar, Clock, CreditCard, Zap, Lock } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

import { env } from "@/lib/env";
import { fetcher } from "@/lib/fetcher";
import { createPayment } from "@/services/authService";

const CreatePayment = () => {
  const params = useParams();

  const {
    data: booking,
    error,
    isLoading,
    mutate,
  } = useSWR(
    `${env.BOOKING_SERVICE_URL}/bookings/${params?.paymentId}`,
    fetcher,
  );

  /* ── Loading state ─────────────────────────────────────────────── */
  if (isLoading) {
    return (
      <main className="w-full flex-1 p-6 md:p-8">
        <div className="mx-auto w-full max-w-4xl space-y-6">
          <Skeleton className="h-8 w-48" />
          <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
            <Skeleton className="h-80 w-full rounded-xl" />
            <Skeleton className="h-80 w-full rounded-xl" />
          </div>
        </div>
      </main>
    );
  }

  /* ── Error state ───────────────────────────────────────────────── */
  if (error || !booking) {
    return (
      <main className="w-full flex-1 p-6 md:p-8">
        <div className="mx-auto flex max-w-md flex-col items-center gap-4 pt-24 text-center">
          <p className="text-sm text-muted-foreground">
            No booking found for this payment.
          </p>
          <Button asChild variant="outline">
            <Link href="/dashboard/booking">Back to Bookings</Link>
          </Button>
        </div>
      </main>
    );
  }

  /* ── Success (already confirmed) ───────────────────────────────── */
  if (booking.bookingStatus === "CONFIRMED") {
    return (
      <main className="w-full flex-1 p-6 md:p-8">
        <div className="mx-auto w-full max-w-2xl space-y-6 pt-8">
          <Card>
            <CardContent className="space-y-8 p-8">
              <div className="flex flex-col items-center text-center">
                <CheckCircle2 className="mb-4 size-16 text-emerald-500" />
                <h1 className="text-2xl font-bold">Payment Successful 🎉</h1>
                <p className="mt-2 text-sm text-muted-foreground">
                  Your booking has been confirmed and the charging session has
                  been created.
                </p>
              </div>

              <div className="rounded-lg border border-border bg-muted/40 p-5 space-y-4 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Booking ID</span>
                  <span className="font-mono text-xs">{booking._id}</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <CreditCard className="size-4" />
                    Amount Paid
                  </span>
                  <span className="font-semibold">
                    €{booking.agreedPrice.toFixed(2)}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <Calendar className="size-4" />
                    Status
                  </span>
                  <Badge variant="default">{booking.bookingStatus}</Badge>
                </div>

                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <Clock className="size-4" />
                    Start Time
                  </span>
                  <span>{new Date(booking.startTime).toLocaleString()}</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <Clock className="size-4" />
                    End Time
                  </span>
                  <span>{new Date(booking.endTime).toLocaleString()}</span>
                </div>

                {booking.chargingSessionId && (
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-muted-foreground">
                      <Zap className="size-4" />
                      Charging Session
                    </span>
                    <span className="font-mono text-xs">
                      {booking.chargingSessionId}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex justify-center gap-4">
                {booking.chargingSessionId && (
                  <Button asChild>
                    <Link
                      href={`/dashboard/sessions/${booking.chargingSessionId}`}
                    >
                      View Charging Session
                    </Link>
                  </Button>
                )}
                <Button variant="outline" asChild>
                  <Link href="/dashboard/booking">My Bookings</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    );
  }

  /* ── Checkout form ─────────────────────────────────────────────── */
  const completePayment = async () => {
    await createPayment({
      userId: booking.userId,
      bookingId: booking._id,
      amount: booking.agreedPrice,
      paymentMethod: "CARD",
    });
    mutate();
  };

  const duration = dayjs(booking.endTime).diff(
    dayjs(booking.startTime),
    "hour",
    true,
  );
  const durationLabel =
    duration >= 1
      ? `${Math.round(duration)} hour${Math.round(duration) !== 1 ? "s" : ""}`
      : `${Math.round(duration * 60)} min`;

  return (
    <main className="w-full flex-1 p-6 md:p-8">
      <div className="mx-auto w-full max-w-4xl space-y-6">
        <header className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            Complete your payment
          </h1>
          <p className="text-sm text-muted-foreground">
            Your booking will be confirmed after a successful payment.
          </p>
        </header>

        <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
          {/* LEFT — Booking summary */}
          <Card>
            <CardHeader>
              <CardTitle>Booking Summary</CardTitle>
              <CardDescription>
                Review your reservation before payment.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-5 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Booking ID</span>
                <span className="font-mono text-xs">
                  {booking._id?.slice(-8)}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-muted-foreground">Slot ID</span>
                <span className="font-mono text-xs">
                  {booking.slotId?.slice(-8)}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-muted-foreground">Status</span>
                <Badge variant="outline">Pending Payment</Badge>
              </div>

              <Separator />

              <div className="flex justify-between">
                <span className="text-muted-foreground">Date</span>
                <span>{dayjs(booking.startTime).format("DD MMM YYYY")}</span>
              </div>

              <div className="flex justify-between">
                <span className="text-muted-foreground">Time</span>
                <span>
                  {dayjs(booking.startTime).format("HH:mm")} –{" "}
                  {dayjs(booking.endTime).format("HH:mm")}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-muted-foreground">Duration</span>
                <span>{durationLabel}</span>
              </div>

              <Separator />

              <div className="flex justify-between">
                <span>Charging Fee</span>
                <span>€{booking.agreedPrice.toFixed(2)}</span>
              </div>

              <div className="flex justify-between">
                <span>Service Fee</span>
                <span>€0.00</span>
              </div>

              <Separator />

              <div className="flex justify-between text-lg font-semibold">
                <span>Total</span>
                <span>€{booking.agreedPrice.toFixed(2)}</span>
              </div>
            </CardContent>
          </Card>

          {/* RIGHT — Payment form */}
          <Card>
            <CardHeader>
              <CardTitle>Payment</CardTitle>
              <CardDescription>
                Enter your card information below.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label>Card Number</Label>
                <div className="relative">
                  <CreditCard className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    className="h-11 pl-10"
                    placeholder="4242 4242 4242 4242"
                    defaultValue="4242 4242 4242 4242"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Expiry Date</Label>
                  <Input
                    className="h-11"
                    placeholder="MM / YY"
                    defaultValue="12/29"
                  />
                </div>
                <div className="space-y-2">
                  <Label>CVC</Label>
                  <Input
                    className="h-11"
                    placeholder="123"
                    defaultValue="123"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Cardholder Name</Label>
                <Input
                  className="h-11"
                  placeholder="John Doe"
                  defaultValue="John Doe"
                />
              </div>

              <Button className="h-11 w-full" onClick={completePayment}>
                Pay €{booking.agreedPrice.toFixed(2)}
              </Button>

              <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                <Lock className="size-3.5" />
                Secure payment (Mock)
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
};

export default CreatePayment;
