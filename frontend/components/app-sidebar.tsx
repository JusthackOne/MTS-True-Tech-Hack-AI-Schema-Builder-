"use client";

import type { User } from "next-auth";
import { useRouter } from "next/navigation";

import { PlusIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Sidebar, SidebarContent, SidebarHeader, SidebarMenu, useSidebar } from "@/components/ui/sidebar";
import Link from "next/link";
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip";
import { FolderList } from "@/app/(chat)/chat/components/FolderList";
import { useState } from "react";
import { CreateFolderDialog } from "@/app/(chat)/chat/components/CreateFolderDialog";

export function AppSidebar({ user }: { user: User | undefined }) {
  const router = useRouter();
  const { setOpenMobile } = useSidebar();
  const [open, setOpen] = useState(false);
  return (
    <Sidebar className="group-data-[side=left]:border-r-0">
      <SidebarHeader>
        <SidebarMenu>
          <div className="flex flex-row justify-between items-center">
            <Link
              href="/"
              onClick={() => {
                setOpenMobile(false);
              }}
              className="flex flex-row gap-3 items-center"
            >
              <span className="text-lg font-semibold px-2 hover:bg-muted rounded-md cursor-pointer">
                AI SCHEMA BUILDER
              </span>
            </Link>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" type="button" className="p-2 h-fit" onClick={() => setOpen(true)}>
                  <PlusIcon />
                </Button>
              </TooltipTrigger>
              <TooltipContent align="end">Новая папка</TooltipContent>
            </Tooltip>

            <CreateFolderDialog open={open} onClose={() => setOpen(false)} />
          </div>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <aside className="border-r p-2 overflow-y-auto">
          <FolderList />
        </aside>

        {/* <SidebarHistory user={user} /> */}
      </SidebarContent>
      {/* <SidebarFooter>{user && <SidebarUserNav user={user} />}</SidebarFooter> */}
    </Sidebar>
  );
}
