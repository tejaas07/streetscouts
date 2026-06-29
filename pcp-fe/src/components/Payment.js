"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import useSWR from "swr";

import { env } from "@/lib/env";
import { fetcher } from "@/lib/fetcher";

const PaymentTable = () => {
  const { data, error, isLoading } = useSWR(
    `${env.PAYMENT_SERVICE_URL}/payments`,
    fetcher,
  );

  if (isLoading) return <p>Loading...</p>;

  if (error) return <p>Failed to load payments.</p>;

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Transaction ID</TableHead>
          <TableHead>User ID</TableHead>
          <TableHead>Booking ID</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Method</TableHead>
          <TableHead className="text-right">Amount</TableHead>
        </TableRow>
      </TableHeader>

      <TableBody>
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
  );
};

export default PaymentTable;
