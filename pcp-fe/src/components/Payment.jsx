"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";

import useSWR from "swr";

import { env } from "@/lib/env";
import { fetcher } from "@/lib/fetcher";
import { getStoredAuthSession } from "@/lib/authSession";

const PaymentTable = () => {
  const session = typeof window !== "undefined" ? getStoredAuthSession() : null;

  const user = session?.user;

  console.log(user);

  const { data, error, isLoading } = useSWR(
    `${env.PAYMENT_SERVICE_URL}/payments/user/${user.id}`,
    fetcher,
  );

  if (isLoading) return <p>Loading...</p>;

  if (error) return <p>Failed to load payments.</p>;

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Payments</CardTitle>
          <CardDescription>View User&apos;s Payment History</CardDescription>
        </CardHeader>

        <CardContent className="space-y-3 text-sm">
          {" "}
          <Table>
            {" "}
            <TableHeader>
              {" "}
              <TableRow>
                <TableHead>Transaction ID</TableHead>
                <TableHead>User ID</TableHead>
                <TableHead>Booking ID</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Method</TableHead>
                <TableHead className="text-right">Amount</TableHead>{" "}
              </TableRow>{" "}
            </TableHeader>{" "}
            <TableBody>
              {" "}
              {data?.map((payment) => (
                <TableRow key={payment._id}>
                  <TableCell className="font-medium">
                    {payment.transactionId}
                  </TableCell>

                  <TableCell>{payment.userId}</TableCell>

                  <TableCell>{payment.bookingId}</TableCell>

                  <TableCell>{payment.paymentStatus}</TableCell>

                  <TableCell>{payment.paymentMethod}</TableCell>

                  <TableCell className="text-right">
                    {payment.currency} {payment.amount}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default PaymentTable;
