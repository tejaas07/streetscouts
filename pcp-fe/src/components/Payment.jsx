"use client";

import useSWR from "swr";
import { CreditCard, RefreshCw } from "lucide-react";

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
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

import { env } from "@/lib/env";
import { fetcher } from "@/lib/fetcher";
import { getStoredAuthSession } from "@/lib/authSession";

const STATUS_VARIANT = {
  SUCCESS: "default",
  COMPLETED: "default",
  PENDING: "outline",
  FAILED: "destructive",
  REFUNDED: "secondary",
};

const shortId = (id) =>
  id ? `${String(id).slice(0, 6)}…${String(id).slice(-4)}` : "—";

const PaymentTable = () => {
  const session = typeof window !== "undefined" ? getStoredAuthSession() : null;
  const user = session?.user;

  const {
    data: payments,
    error,
    isLoading,
    mutate,
  } = useSWR(
    user?.id ? `${env.PAYMENT_SERVICE_URL}/payments/user/${user.id}` : null,
    fetcher,
  );

  const list = Array.isArray(payments) ? payments : [];

  const banner = error
    ? error?.message || "Failed to load payments."
    : "";

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="size-5 text-primary" />
                Payment History
              </CardTitle>
              <CardDescription>
                All payments associated with your account.
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => mutate()}
              disabled={isLoading}
            >
              <RefreshCw
                className={cn("size-4", isLoading && "animate-spin")}
              />
              Refresh
            </Button>
          </div>
        </CardHeader>

        <CardContent>
          {banner && (
            <div className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {banner}
            </div>
          )}

          <div className="overflow-x-auto rounded-lg border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Transaction</TableHead>
                  <TableHead>Booking</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading &&
                  Array.from({ length: 4 }).map((_, i) => (
                    <TableRow key={`skel-${i}`}>
                      {Array.from({ length: 5 }).map((__, c) => (
                        <TableCell key={c}>
                          <Skeleton className="h-4 w-full" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}

                {!isLoading && list.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className="py-12 text-center text-sm text-muted-foreground"
                    >
                      No payments found yet.
                    </TableCell>
                  </TableRow>
                )}

                {!isLoading &&
                  list.map((payment) => (
                    <TableRow key={payment._id}>
                      <TableCell
                        className="font-mono text-xs"
                        title={payment.transactionId}
                      >
                        {shortId(payment.transactionId)}
                      </TableCell>
                      <TableCell
                        className="font-mono text-xs"
                        title={payment.bookingId}
                      >
                        {shortId(payment.bookingId)}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            STATUS_VARIANT[payment.paymentStatus] ?? "outline"
                          }
                        >
                          {payment.paymentStatus}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm">
                        {payment.paymentMethod}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {payment.currency ?? "EUR"} {Number(payment.amount).toFixed(2)}
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default PaymentTable;
