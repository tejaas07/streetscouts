"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getStoredAuthSession } from "@/lib/authSession";

export default function RoleGuard({ allowedRoles, children }) {
  const router = useRouter();
  const session =
    typeof window !== "undefined" ? getStoredAuthSession() : null;
  const userRoles = session?.user?.roles ?? [];
  const hasAccess = allowedRoles.some((role) => userRoles.includes(role));

  useEffect(() => {
    if (!hasAccess) {
      router.replace("/dashboard");
    }
  }, [hasAccess, router]);

  if (!hasAccess) return null;

  return children;
}
