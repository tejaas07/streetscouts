"use client";
import React from "react";
import useSWR from "swr";

import { env } from "@/lib/env";
import { fetcher } from "@/lib/fetcher";
import { useParams } from "next/navigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
// import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { CreditCardIcon, LockIcon } from "@phosphor-icons/react";
import dayjs from "dayjs";
import { Badge } from "./ui/badge";
import { createPayment } from "@/services/authService";

const CreatePayment = () => {
  const params = useParams();

  const {
    data: booking,
    error,
    isLoading,
  } = useSWR(
    `${env.BOOKING_SERVICE_URL}/bookings/${params?.paymentId}`,
    fetcher,
  );

  console.log(params?.paymentId, booking, error, isLoading);

  if (error) {
    return <div>No bookin slot</div>;
  }

  if (isLoading) {
    return <div>Loading....</div>;
  }

  const completePayment = async (userId, bookingId, amount, paymentMethod) => {
    console.log(userId, bookingId, amount, paymentMethod);

    const data = await createPayment({
      userId,
      bookingId,
      amount,
      paymentMethod,
    });

    console.log(data);
  };

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-6xl px-6 py-16">
        <div className="mb-10 text-center">
          <p className="text-sm font-medium text-blue-600">
            ParkCharge Platform
          </p>

          <h1 className="mt-2 text-4xl font-bold tracking-tight">
            Complete your payment
          </h1>

          <p className="mt-3 text-muted-foreground">
            Your booking will be confirmed after a successful payment.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-[380px_1fr]">
          {/* LEFT */}
          <Card>
            <CardHeader>
              <CardTitle>Booking Summary</CardTitle>
              <CardDescription>
                Review your reservation before payment.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-5">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Booking ID</span>
                <span className="font-medium font-mono">#{booking._id}</span>
              </div>

              <div className="flex justify-between">
                <span className="text-muted-foreground">Slot ID</span>
                <span className="font-mono text-sm">
                  {booking.slotId.slice(-8)}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-muted-foreground">Status</span>

                <Badge variant="secondary">Pending Payment</Badge>
              </div>

              <Separator />

              <div className="flex justify-between">
                <span className="text-muted-foreground">Date</span>

                <span>{dayjs(booking.startTime).format("DD MMM YYYY")}</span>
              </div>

              <div className="flex justify-between">
                <span className="text-muted-foreground">Time</span>

                <span>
                  {dayjs(booking.startTime).format("HH:mm")} -{" "}
                  {dayjs(booking.endTime).format("HH:mm")}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-muted-foreground">Duration</span>

                <span>
                  {dayjs(booking.endTime).diff(
                    dayjs(booking.startTime),
                    "hour",
                  )}{" "}
                  hour
                </span>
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

          {/* RIGHT */}
          <Card>
            <CardHeader>
              <CardTitle>Payment</CardTitle>

              <CardDescription>
                Enter your card information below.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-6">
              <div className="space-y-2">
                <label className="text-sm font-medium">Card Number</label>

                <div className="relative">
                  <CreditCardIcon className="absolute left-3 top-3.5 h-5 w-5 text-muted-foreground" />

                  <Input
                    className="pl-10 h-12"
                    placeholder="4242 4242 4242 4242"
                    value="4242 4242 4242 4242"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-5">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Expiry Date</label>

                  <Input className="h-12" placeholder="MM / YY" value="12/29" />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">CVC</label>

                  <Input className="h-12" placeholder="123" value="123" />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Cardholder Name</label>

                <Input
                  className="h-12"
                  placeholder="John Doe"
                  value="John Doe"
                />
              </div>

              <div className="flex items-center space-x-3">
                {/* <Checkbox id="save" /> */}

                <label htmlFor="save" className="text-sm text-muted-foreground">
                  Save card for future bookings
                </label>
              </div>

              <Button
                className="h-12 w-full text-base"
                onClick={() => {
                  completePayment(
                    booking.userId,
                    booking._id,
                    booking.agreedPrice,
                    "CARD",
                  );
                }}
              >
                <div className="text-lg font-semibold">
                  <span>Total</span>{" "}
                  <span>€{booking.agreedPrice.toFixed(2)}</span>
                </div>
              </Button>

              <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                <LockIcon className="h-4 w-4" />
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
