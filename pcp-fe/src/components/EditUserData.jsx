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
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Profile */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-5">
            <Avatar className="h-20 w-20">
              <AvatarFallback className="text-2xl">{initials}</AvatarFallback>
            </Avatar>

            <div className="space-y-2">
              <CardTitle className="text-3xl">{user.name}</CardTitle>
              <CardDescription>{user.email}</CardDescription>

              <div className="flex flex-wrap gap-2">
                {user.roles.map((role) => (
                  <Badge
                    key={role}
                    variant={role === "DRIVER" ? "secondary" : "default"}
                    className="flex items-center gap-2 px-3 py-1"
                  >
                    {role === "DRIVER" ? (
                      <FaCar size={12} />
                    ) : (
                      <FaChargingStation size={12} />
                    )}

                    {role.replace("_", " ")}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        </CardHeader>

        <Separator />

        <CardContent className="grid gap-6 py-6 sm:grid-cols-2">
          <div className="flex items-start gap-3 rounded-lg border p-4">
            <FaUser className="mt-1 text-muted-foreground" />

            <div>
              <p className="text-sm text-muted-foreground">Name</p>

              <p className="font-medium">{user.name}</p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-lg border p-4">
            <FaEnvelope className="mt-1 text-muted-foreground" />

            <div>
              <p className="text-sm text-muted-foreground">Email</p>

              <p className="font-medium">{user.email}</p>
            </div>
          </div>
        </CardContent>

        <CardFooter className="text-xs text-muted-foreground flex items-center gap-2">
          <FaIdCard />
          {user.id}
        </CardFooter>
      </Card>

      {/* Role Upgrade */}
      {missingRole ? (
        <Card className="border-primary">
          <CardHeader>
            <CardTitle>Add another role</CardTitle>

            <CardDescription>
              Unlock more features by enabling the remaining role on your
              account.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <div className="rounded-lg border bg-muted/40 p-5">
              <div className="flex items-center gap-3 mb-3">
                {missingRole === "STATION_OWNER" ? (
                  <FaChargingStation size={22} className="text-primary" />
                ) : (
                  <FaCar size={22} className="text-primary" />
                )}

                <h4 className="text-lg font-semibold">
                  {missingRole === "STATION_OWNER"
                    ? "Become a Station Owner"
                    : "Become a Driver"}
                </h4>
              </div>

              <p className="text-sm text-muted-foreground mb-5">
                {missingRole === "STATION_OWNER"
                  ? "Manage charging stations, receive bookings, and earn money."
                  : "Search, reserve, and charge at stations across the platform."}
              </p>

              <Button onClick={() => handleAddRole(missingRole)}>
                {missingRole === "STATION_OWNER"
                  ? "Add Station Owner Role"
                  : "Add Driver Role"}
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-green-500">
          <CardContent className="flex items-center gap-4 py-8">
            <FaCircleCheck size={32} className="text-green-600" />

            <div>
              <h3 className="font-semibold text-lg">All roles enabled</h3>

              <p className="text-sm text-muted-foreground">
                Your account already has access to all platform features.
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default EditUserData;
