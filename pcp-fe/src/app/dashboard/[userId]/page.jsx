import EditUserData from "@/components/EditUserData";
import React from "react";

const page = async ({ params }) => {
  const { userId } = await params;

  return (
    <>
      {userId}
      <EditUserData userId={userId} />
    </>
  );
};

export default page;
