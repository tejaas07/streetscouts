"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function Page() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    try {
      const storedUser = localStorage.getItem("user");
      if (storedUser) {
        setUser(JSON.parse(storedUser));
      }
    } catch (error) {
      console.error("Failed to read user from localStorage:", error);
    }
  }, []);

  return (
    <div className="flex min-h-svh w-full items-center justify-center gap-4 p-6 md:p-10">
      <div className="w-full max-w-3xl space-y-8">
        <div className="flex flex-col gap-4 rounded-3xl border border-border bg-background p-6 shadow-sm">
          <div>
            <h1 className="text-3xl font-semibold">
              StreetScouts
              {user && (
                <span className="block mt-2 text-lg font-normal text-muted-foreground">
                  Welcome, {user.name || user.email}
                </span>
              )}
            </h1>
            <p className="text-sm text-muted-foreground">
              Create an account or jump directly to station search and booking.
            </p>
          </div>

          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="text-sm text-muted-foreground">
              Existing users can go to the search page to find and reserve a
              charging slot.
            </div>
            <Link
              href="/dashboard/booking"
              className="inline-flex rounded-lg bg-primary px-4 py-2 text-white hover:bg-primary/90"
            >
              Search and Book
            </Link>
          </div>

          <div className="flex flex-col gap-4 rounded-3xl border border-border bg-background p-6 shadow-sm">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="text-sm text-muted-foreground">Browse available offers by station and time</div>
              <Link
                href="/dashboard/offers"
                className="inline-flex rounded-lg bg-primary px-4 py-2 text-white hover:bg-primary/90"
              >
                Browse Offers
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="w-full max-w-3xl space-y-8">
        <div className="flex flex-col gap-4 rounded-3xl border border-border bg-background p-6 shadow-sm">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="text-sm text-muted-foreground">View Payments</div>
            <Link
              href="/dashboard/payment"
              className="inline-flex rounded-lg bg-primary px-4 py-2 text-white hover:bg-primary/90"
            >
              Payments
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
