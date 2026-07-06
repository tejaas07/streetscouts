import React from "react";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import DasboardSidebar from "@/components/DasboardSidebar";

const layout = ({ children }) => {
  return (
    <>
      <SidebarProvider>
        <DasboardSidebar />
        <SidebarTrigger className="-ml-1" />
        {children}
      </SidebarProvider>
    </>
  );
};

export default layout;
