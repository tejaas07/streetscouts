import React from "react";
import { SidebarProvider } from "@/components/ui/sidebar";
import DasboardSidebar from "@/components/DasboardSidebar";

const layout = ({ children }) => {
  return (
    <div>
      <SidebarProvider>
        <DasboardSidebar />
        {children}
      </SidebarProvider>
    </div>
  );
};

export default layout;
