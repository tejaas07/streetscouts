<<<<<<< Updated upstream
import OfferManagement from "@/components/OfferManagement";

export default function OffersPage() {
  return (
    <main className="w-full flex-1 p-6 md:p-8">
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <header className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">My Offers</h1>
          <p className="text-sm text-muted-foreground">
            Publish availability offers for your stations and track their status.
          </p>
        </header>
        <OfferManagement />
      </div>
    </main>
  );
=======
import { OffersBrowser } from "@/components/OffersBrowser";

export default function OffersPage() {
  return <OffersBrowser />;
>>>>>>> Stashed changes
}
