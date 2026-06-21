import Link from "next/link";
import { SignupForm } from "@/components/SignUp";

export default function Home() {
  return (
    <div className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-3xl space-y-8">
        <div className="flex flex-col gap-4 rounded-3xl border border-border bg-background p-6 shadow-sm">
          <div>
            <h1 className="text-3xl font-semibold">StreetScouts</h1>
            <p className="text-sm text-muted-foreground">Create an account or jump directly to station search and booking.</p>
          </div>
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="text-sm text-muted-foreground">
              Existing users can go to the search page to find and reserve a charging slot.
            </div>
            <Link href="/search-booking" className="inline-flex rounded-lg bg-primary px-4 py-2 text-white hover:bg-primary/90">
              Search and Book
            </Link>
          </div>
        </div>
        <div className="w-full max-w-sm">
          <SignupForm />
        </div>
      </div>
    </div>
  );
}
