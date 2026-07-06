import BookingPayment from "@/components/BookingPayment";

export default async function BookingPaymentPage({ params }) {
  const { bookingId } = await params;

  return (
    <div className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
      <BookingPayment bookingId={bookingId} />
    </div>
  );
}
