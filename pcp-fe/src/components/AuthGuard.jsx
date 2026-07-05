"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { getStoredAuthSession } from "@/lib/authSession";

const PUBLIC_ROUTES = ["/", "/login"];

export default function AuthGuard({ children }) {
  const router = useRouter();
  const pathname = usePathname();

  const isPublicRoute = PUBLIC_ROUTES.includes(pathname);

  const session = typeof window !== "undefined" ? getStoredAuthSession() : null;

  const isAuthenticated = !!session?.token;

  useEffect(() => {
    if (!isPublicRoute && !isAuthenticated) {
      router.replace("/login");
    }
  }, [isPublicRoute, isAuthenticated, router]);

  if (!isPublicRoute && !isAuthenticated) {
    return null;
  }

  return children;
}
