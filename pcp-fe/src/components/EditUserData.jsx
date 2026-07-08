"use client";
import { useEffect, useState } from "react";
import { getStoredAuthSession, updateStoredUser } from "@/lib/authSession";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { toggleRole } from "@/services/authService";
import {
  FaUser,
  FaEnvelope,
  FaCar,
  FaChargingStation,
  FaCircleCheck,
  FaIdCard,
} from "react-icons/fa6";

const EditUserData = ({ userId }) => {
  const [user, setUser] = useState(() => {
    if (typeof window === "undefined") return null;

    return getStoredAuthSession()?.user ?? null;
  });

  if (!user) {
    return (
      <div className="flex items-center justify-center py-20">
        <Card className="w-full max-w-md">
          <CardContent className="py-10 text-center text-muted-foreground">
            No user data found.
          </CardContent>
        </Card>
      </div>
    );
  }

  const ALL_ROLES = ["DRIVER", "STATION_OWNER"];

  const missingRole = ALL_ROLES.find((role) => !user.roles.includes(role));

  const initials = user.name
    ?.split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase();

  const handleAddRole = async (role) => {
    try {
      const updatedUser = await toggleRole(user.id, role);

      updateStoredUser(updatedUser);

      // Update the UI immediately
      setUser(updatedUser);
    } catch (err) {
      console.error(err);
    }
  };

  console.log(user);

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">My Profile</h1>
          <p className="text-muted-foreground">
            Manage your account information and platform roles.
          </p>
        </div>

        <Button variant="outline">Edit Profile</Button>
      </div>

      {/* Profile Card */}
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-5">
              <Avatar className="h-20 w-20">
                <AvatarFallback className="text-2xl">{initials}</AvatarFallback>
              </Avatar>

              <div>
                <CardTitle className="text-3xl">{user.name}</CardTitle>

                <CardDescription className="mt-1 text-base">
                  {user.email}
                </CardDescription>

                <div className="mt-4 flex flex-wrap gap-2">
                  {user.roles.map((role) => (
                    <Badge
                      key={role}
                      variant={role === "DRIVER" ? "secondary" : "default"}
                      className="rounded-full px-4 py-1 flex items-center gap-2"
                    >
                      {role === "DRIVER" ? (
                        <FaCar size={12} />
                      ) : (
                        <FaChargingStation size={12} />
                      )}

                      {role
                        .replace("_", " ")
                        .toLowerCase()
                        .replace(/\b\w/g, (c) => c.toUpperCase())}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-xl border bg-muted/40 px-5 py-4 text-right">
              <p className="text-sm text-muted-foreground">Member ID</p>

              <p className="mt-1 font-mono text-sm">{user.id}</p>
            </div>
          </div>
        </CardHeader>

        <Separator />

        <CardContent className="py-6">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border p-5 transition-colors hover:bg-muted/40">
              <div className="mb-4 flex items-center gap-3">
                <div className="rounded-lg bg-primary/10 p-2">
                  <FaUser className="text-primary" />
                </div>

                <span className="text-sm text-muted-foreground">Name</span>
              </div>

              <p className="text-lg font-semibold">{user.name}</p>
            </div>

            <div className="rounded-xl border p-5 transition-colors hover:bg-muted/40">
              <div className="mb-4 flex items-center gap-3">
                <div className="rounded-lg bg-primary/10 p-2">
                  <FaEnvelope className="text-primary" />
                </div>

                <span className="text-sm text-muted-foreground">Email</span>
              </div>

              <p className="break-all text-lg font-semibold">{user.email}</p>
            </div>

            <div className="rounded-xl border p-5 transition-colors hover:bg-muted/40">
              <div className="mb-4 flex items-center gap-3">
                <div className="rounded-lg bg-primary/10 p-2">
                  <FaIdCard className="text-primary" />
                </div>

                <span className="text-sm text-muted-foreground">
                  Active Roles
                </span>
              </div>

              <p className="text-lg font-semibold">{user.roles.length}</p>

              <p className="text-sm text-muted-foreground">
                {user.roles.length > 1 ? "Roles Enabled" : "Role Enabled"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Role Section */}
      {missingRole ? (
        <Card className="border-primary">
          <CardHeader>
            <CardTitle>Add Another Role</CardTitle>

            <CardDescription>
              Unlock additional features by enabling the remaining role.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <div className="rounded-xl border bg-muted/40 p-6">
              <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
                <div>
                  <div className="mb-4 flex items-center gap-3">
                    <div className="rounded-full bg-primary/10 p-3">
                      {missingRole === "STATION_OWNER" ? (
                        <FaChargingStation size={22} className="text-primary" />
                      ) : (
                        <FaCar size={22} className="text-primary" />
                      )}
                    </div>

                    <h3 className="text-xl font-semibold">
                      {missingRole === "STATION_OWNER"
                        ? "Become a Station Owner"
                        : "Become a Driver"}
                    </h3>
                  </div>

                  <p className="max-w-lg text-sm text-muted-foreground">
                    {missingRole === "STATION_OWNER"
                      ? "Create and manage charging stations, receive bookings, monitor usage, and earn money from your charging network."
                      : "Search nearby charging stations, make bookings, manage payments, and start charging sessions."}
                  </p>
                </div>

                <Button size="lg" onClick={() => handleAddRole(missingRole)}>
                  {missingRole === "STATION_OWNER"
                    ? "Enable Station Owner"
                    : "Enable Driver"}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-green-500 bg-green-500/5">
          <CardContent className="flex flex-col gap-4 py-8 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <FaCircleCheck size={36} className="text-green-600" />

              <div>
                <h3 className="text-xl font-semibold">
                  Account Fully Configured
                </h3>

                <p className="text-sm text-muted-foreground">
                  Both Driver and Station Owner roles are active. You have full
                  access to all platform features.
                </p>
              </div>
            </div>

            <Badge className="bg-green-600 px-4 py-1 text-white hover:bg-green-600">
              Active
            </Badge>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default EditUserData;
