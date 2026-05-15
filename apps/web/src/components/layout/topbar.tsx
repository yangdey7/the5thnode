"use client";

import { Menu, Search } from "lucide-react";

import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { NotificationDropdown, NotificationTrigger } from "@/components/layout/notification-dropdown";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dropdown } from "@/components/ui/dropdown";
import { Input } from "@/components/ui/input";
import { roleLabels } from "@/constants/roles";
import type { Role, User } from "@/types";

type TopbarProps = {
  role: Role;
  user: User;
  title: string;
  onMenuClick: () => void;
};

export function Topbar({ role, user, title, onMenuClick }: TopbarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="flex h-20 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-4">
          <Button type="button" variant="outline" size="icon" className="lg:hidden" aria-label="Open navigation" onClick={onMenuClick}>
            <Menu className="h-4 w-4" aria-hidden="true" />
          </Button>
          <div className="min-w-0">
            <Breadcrumbs roleLabel={roleLabels[role]} current={title} />
            <h1 className="mt-1 truncate text-[28px] font-semibold tracking-normal text-slate-950 sm:text-4xl">{title}</h1>
          </div>
        </div>

        <div className="flex min-w-0 items-center gap-3">
          <label className="relative hidden w-72 xl:block">
            <span className="sr-only">Search DrukCred</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <Input className="h-10 pl-9" placeholder="Search credentials, people..." />
          </label>
          <Dropdown trigger={<NotificationTrigger />}>
            <NotificationDropdown />
          </Dropdown>
          <Badge variant="outline" className="hidden bg-white text-primary md:inline-flex">
            {roleLabels[role]}
          </Badge>
          <Avatar name={user.name} />
        </div>
      </div>
    </header>
  );
}
