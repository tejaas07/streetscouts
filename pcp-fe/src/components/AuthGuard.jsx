"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

const PUBLIC_ROUTES = ["/login", "/"];

export default function AuthGuard({ children }) {
  const router = useRouter();
  const pathname = usePathname();

  const isPublicRoute = PUBLIC_ROUTES.includes(pathname);

  useEffect(() => {
    if (isPublicRoute) return;

    const token = localStorage.getItem("token");

    if (!token) {
      router.replace("/login");
    }
  }, [pathname, isPublicRoute, router]);

  // Always render public pages
  if (isPublicRoute) {
    return children;
  }

  // Prevent protected pages from flashing
  const token =
    typeof window !== "undefined" ? localStorage.getItem("token") : null;

  if (!token) {
    return null;
  }

  return children;
}
