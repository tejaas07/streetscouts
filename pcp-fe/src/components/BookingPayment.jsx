"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";

const BOOKING_API_BASE =
  process.env.NEXT_PUBLIC_BOOKING_SERVICE_URL || "http://localhost:3005/api";
const PAYMENT_API_BASE =
  process.env.NEXT_PUBLIC_PAYMENT_SERVICE_URL || "http://localhost:3002/api";

const apiUrl = (base, path) => `${base.replace(/\/$/, "")}${path}`;

const formatTimeRange = (booking) =>
  `${new Date(booking.startTime).toLocaleString()} to ${new Date(
    booking.endTime
  ).toLocaleString()}`;

const fetchBooking = async (bookingId) => {
  const response = await fetch(
    apiUrl(BOOKING_API_BASE, `/bookings/${bookingId}`)
  );
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Could not load booking.");
  }

  return data;
};

export default function BookingPayment({ bookingId }) {
  const [booking, setBooking] = useState(null);
  const [payment, setPayment] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState("CARD");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let isActive = true;

    const loadBooking = async () => {
      setLoading(true);
      setMessage("");

      try {
        const data = await fetchBooking(bookingId);

        if (isActive) {
          setBooking(data);
        }
      } catch (error) {
        if (isActive) {
          setMessage(error.message);
          setBooking(null);
        }
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    if (bookingId) {
      loadBooking();
    }

    return () => {
      isActive = false;
    };
  }, [bookingId]);

  const submitPayment = async (event) => {
    event.preventDefault();

    if (!booking) {
      return;
    }

    setSubmitting(true);
    setMessage("");

    try {
      const response = await fetch(apiUrl(PAYMENT_API_BASE, "/payments"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: booking.userId,
          bookingId: booking._id,
          amount: booking.agreedPrice,
          paymentMethod,
        }),
      });
      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Payment failed.");
        return;
      }

      setPayment(data);
      setMessage("Payment successful. Booking is being confirmed.");

      const refreshedBooking = await fetchBooking(bookingId);
      setBooking(refreshedBooking);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  const canPay = booking?.bookingStatus === "PENDING_PAYMENT";

  return (
    <Card className="w-full max-w-3xl">
      <CardHeader>
        <CardTitle>Complete Payment</CardTitle>
        <CardDescription>
          Pay for the selected booking to confirm the charging session.
        </CardDescription>
      </CardHeader>

      <CardContent>
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading booking...</p>
        ) : booking ? (
          <div className="grid gap-6">
            <div className="grid gap-3 rounded-2xl bg-muted p-4 text-sm">
              <p>
                <span className="font-medium">Booking:</span> {booking._id}
              </p>
              <p>
                <span className="font-medium">Status:</span>{" "}
                {booking.bookingStatus}
              </p>
              <p>
                <span className="font-medium">Slot:</span>{" "}
                {formatTimeRange(booking)}
              </p>
              <p>
                <span className="font-medium">Amount:</span> EUR{" "}
                {Number(booking.agreedPrice).toFixed(2)}
              </p>
              {booking.offerId ? (
                <p>
                  <span className="font-medium">Offer:</span> {booking.offerId}
                </p>
              ) : null}
              {booking.chargingSessionId ? (
                <p>
                  <span className="font-medium">Charging session:</span>{" "}
                  {booking.chargingSessionId}
                </p>
              ) : null}
            </div>

            {canPay ? (
              <form onSubmit={submitPayment} className="grid gap-4">
                <FieldGroup>
                  <Field>
                    <FieldLabel htmlFor="paymentMethod">
                      Payment Method
                    </FieldLabel>
                    <select
                      id="paymentMethod"
                      value={paymentMethod}
                      onChange={(event) => setPaymentMethod(event.target.value)}
                      className="h-9 w-full rounded-4xl border border-input bg-input/30 px-3 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    >
                      <option className="bg-background text-foreground" value="CARD">
                        Card
                      </option>
                      <option
                        className="bg-background text-foreground"
                        value="PAYPAL"
                      >
                        PayPal
                      </option>
                      <option
                        className="bg-background text-foreground"
                        value="GOOGLE_PAY"
                      >
                        Google Pay
                      </option>
                      <option
                        className="bg-background text-foreground"
                        value="APPLE_PAY"
                      >
                        Apple Pay
                      </option>
                    </select>
                  </Field>
                </FieldGroup>

                <Button type="submit" disabled={submitting}>
                  {submitting ? "Processing..." : "Pay and Confirm Booking"}
                </Button>
              </form>
            ) : (
              <p className="rounded-2xl border border-border bg-background p-4 text-sm text-muted-foreground">
                This booking is {booking.bookingStatus}. Payment is only
                available while the booking is PENDING_PAYMENT.
              </p>
            )}

            {payment ? (
              <div className="rounded-2xl border border-border bg-background p-4 text-sm">
                <p>
                  <span className="font-medium">Transaction:</span>{" "}
                  {payment.transactionId}
                </p>
                <p>
                  <span className="font-medium">Payment status:</span>{" "}
                  {payment.paymentStatus}
                </p>
              </div>
            ) : null}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Booking not found.</p>
        )}

        {message ? (
          <div className="mt-6 rounded-2xl border border-border bg-muted px-4 py-3 text-sm">
            {message}
          </div>
        ) : null}

        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild variant="outline">
            <Link href="/dashboard/booking">Back to Booking</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/dashboard">Dashboard</Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
