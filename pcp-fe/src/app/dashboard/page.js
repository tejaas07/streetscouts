"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getStoredAuthSession } from "@/lib/authSession";

const QuickLink = ({ href, label, description }) => (
  <div className="flex flex-col gap-3 rounded-3xl border border-border bg-background p-6 shadow-sm">
    <div className="text-sm text-muted-foreground">{description}</div>
    <Link
      href={href}
      className="self-start inline-flex rounded-lg bg-primary px-4 py-2 text-sm text-white hover:bg-primary/90"
    >
      {label}
    </Link>
  </div>
);

const DRIVER_LINKS = [
  { href: "/dashboard/booking", label: "Search & Book", description: "Find available charging slots and make a reservation." },
  { href: "/dashboard/payment", label: "My Payments", description: "View your payment history and transaction records." },
  { href: "/dashboard/sessions", label: "My Sessions", description: "Track your active and past charging sessions." },
];

const OWNER_LINKS = [
  { href: "/dashboard/stations", label: "My Stations", description: "Register and manage your charging stations." },
  { href: "/dashboard/offers", label: "My Offers", description: "Publish availability offers and set pricing for your stations." },
  { href: "/dashboard/statistics", label: "Statistics", description: "View booking volume and revenue performance." },
];

export default function Page() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    const session = getStoredAuthSession();
    if (session?.user) {
      setUser(session.user);
    }
  }, []);

  const roles = user?.roles ?? [];
  const isDriver = roles.includes("DRIVER");
  const isOwner = roles.includes("STATION_OWNER");

  return (
    <div className="w-full flex-1 p-6 md:p-8">
      <div className="mx-auto w-full max-w-4xl space-y-8">
        <div className="rounded-3xl border border-border bg-background p-6 shadow-sm">
          <h1 className="text-3xl font-semibold">
            StreetScouts
            {user && (
              <span className="block mt-2 text-lg font-normal text-muted-foreground">
                Welcome back, {user.name || user.email}
              </span>
            )}
          </h1>
          {user && (
            <p className="mt-1 text-sm text-muted-foreground">
              {roles.join(" · ")}
            </p>
          )}
        </div>

        {isDriver && (
          <section className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground px-1">
              Driver
            </h2>
            <div className="grid gap-4 sm:grid-cols-3">
              {DRIVER_LINKS.map((link) => (
                <QuickLink key={link.href} {...link} />
              ))}
            </div>
          </section>
        )}

        {isOwner && (
          <section className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground px-1">
              Station Owner
            </h2>
            <div className="grid gap-4 sm:grid-cols-3">
              {OWNER_LINKS.map((link) => (
                <QuickLink key={link.href} {...link} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
