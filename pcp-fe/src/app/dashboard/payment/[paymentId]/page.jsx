"use client";
import CreatePayment from "@/components/CreatePayment";
import RoleGuard from "@/components/RoleGuard";

const page = () => {
  return (
    <RoleGuard allowedRoles={["DRIVER"]}>
      <CreatePayment />
    </RoleGuard>
  );
};

export default page;
