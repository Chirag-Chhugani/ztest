"use client";

import React, { useMemo } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import {
    Sidebar,
    SidebarContent,
    SidebarGroup,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuItem,
    SidebarMenuButton,
    useSidebar,
    SidebarTrigger,
    SidebarRail,
} from "@/components/ui/sidebar";

import {
    Users,
    CreditCard,
    FileText,
    LifeBuoy,
    Menu,
    ChevronRight,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";
import { ROUTES } from "@/config/routes";

const data = {
    Users: [
        { title: "Users", url: "/users", icon: Users, color: "text-blue-800" },
    ],
    Subusers: [
        { title: "Subusers", url: "/subusers", icon: Users, color: "text-blue-800" },
    ],
    Account: [
        { title: "Billing", url: "/billing", icon: CreditCard, color: "text-blue-800" },
        { title: "Docs", url: "https://docs.zata.ai/", icon: FileText, color: "text-blue-800" },
        { title: "Support", url: "https://zataai.freshdesk.com/support/home", icon: LifeBuoy, color: "text-blue-800" },
    ],
} as const;

type NavItem = { title: string; url: string; icon: LucideIcon; color: string };

function SidebarContentComponent() {
    const pathname = usePathname();
    const { state } = useSidebar();
    const isCollapsed = state === "collapsed";

    const { manageItems, userItems, accountItems , subuserItems } = useMemo(() => {
        const markActive = <T extends { url: string }>(arr: readonly T[]) =>
            arr.map((item) => ({
                ...item,
                isActive:
                    pathname === item.url ||
                    (item.url !== "/" && pathname.startsWith(item.url)),
            }));

        const manageBase: NavItem[] = ROUTES.filter((r) => r.section === "Manage")
            .map((r) => ({
                title: r.title,
                url: r.path,
                icon: r.icon as LucideIcon,
                color: "text-blue-800",
            }));

        return {
            manageItems: markActive(manageBase),
            userItems: markActive(data.Users),
            accountItems: markActive(data.Account),
            subuserItems: markActive(data.Subusers),
        };
    }, [pathname]);

    const iconSize = 20;

    // 🌟 FINAL TYPO FOR SECTION HEADERS
    const sectionTitle = `
        px-2
        text-[20px]
        font-semibold
        leading-[100%]
        tracking-[0]
        text-[#20232C]
        mb-2
    `;

    return (
        <SidebarContent className="space-y-4 py-4">

            {/* Menu + Toggle */}
            <div className={`flex items-center px-2 group ${isCollapsed ? "justify-center" : "justify-between"}`}>
                {!isCollapsed && (
                    <SidebarGroupLabel className={sectionTitle}>
                        Menu
                    </SidebarGroupLabel>
                )}

                <SidebarTrigger
                    className="
                        cursor-pointer flex h-8 w-8 items-center justify-center rounded-lg
                        outline-none ring-sidebar-ring transition-all duration-200
                        hover:bg-gradient-to-r hover:from-blue-500/10 hover:to-purple-500/10
                        hover:text-blue-600 dark:hover:text-blue-400
                        focus-visible:ring-2 active:scale-95
                        border border-transparent hover:border-blue-500/20
                    "
                >
                    <Menu size={18} className="transition-transform group-hover:rotate-180 duration-300" />
                </SidebarTrigger>
            </div>

            {/* Manage */}
            <SidebarGroup>
                {!isCollapsed && (
                    <SidebarGroupLabel className={sectionTitle}>Manage</SidebarGroupLabel>
                )}

                <SidebarMenu className="space-y-1">
                    {manageItems.map((item) => (
                        <SidebarMenuItem key={item.title}>
                            <SidebarMenuButton
                                asChild
                                tooltip={item.title}
                                isActive={item.isActive}
                                className={`
                                    group/item relative overflow-hidden transition-all duration-200
                                    hover:bg-gradient-to-r hover:from-blue-500/10 hover:to-purple-500/10
                                    ${
                                        item.isActive
                                            ? "bg-gradient-to-r from-blue-500/15 to-purple-500/15 border-l-2 border-blue-500 shadow-sm"
                                            : "hover:border-l-2 hover:border-blue-400/50"
                                    }
                                    ${isCollapsed ? "justify-center px-0" : ""}
                                `}
                            >
                                <Link
                                    href={item.url}
                                    className={`flex items-center rounded-lg w-full ${
                                        isCollapsed ? "justify-center px-0 py-2.5" : "gap-3 px-3 py-2.5"
                                    }`}
                                >
                                    <item.icon
                                        size={iconSize}
                                        className={`${item.color} transition-transform duration-200 group-hover/item:scale-110`}
                                    />

                                    {!isCollapsed && (
                                        <>
                                            <span className="font-medium text-sm flex-1">{item.title}</span>
                                            {item.isActive && (
                                                <ChevronRight size={16} className="text-blue-500 animate-pulse" />
                                            )}
                                        </>
                                    )}
                                </Link>
                            </SidebarMenuButton>
                        </SidebarMenuItem>
                    ))}
                </SidebarMenu>
            </SidebarGroup>

            {/* Users */}
            {/* <SidebarGroup>
                {!isCollapsed && (
                    <SidebarGroupLabel className={sectionTitle}>Users</SidebarGroupLabel>
                )}

                <SidebarMenu className="space-y-1">
                    {userItems.map((item) => (
                        <SidebarMenuItem key={item.title}>
                            <SidebarMenuButton
                                asChild
                                tooltip={item.title}
                                isActive={item.isActive}
                                className={`
                                    group/item relative overflow-hidden transition-all duration-200
                                    hover:bg-gradient-to-r hover:from-indigo-500/10 hover:to-purple-500/10
                                    ${
                                        item.isActive
                                            ? "bg-gradient-to-r from-indigo-500/15 to-purple-500/15 border-l-2 border-indigo-500 shadow-sm"
                                            : "hover:border-l-2 hover:border-indigo-400/50"
                                    }
                                    ${isCollapsed ? "justify-center px-0" : ""}
                                `}
                            >
                                <Link
                                    href={item.url}
                                    className={`flex items-center rounded-lg w-full ${
                                        isCollapsed ? "justify-center px-0 py-2.5" : "gap-3 px-3 py-2.5"
                                    }`}
                                >
                                    <item.icon
                                        size={iconSize}
                                        className={`${item.color} transition-transform duration-200 group-hover/item:scale-110`}
                                    />

                                    {!isCollapsed && (
                                        <>
                                            <span className="font-medium text-sm flex-1">{item.title}</span>
                                            {item.isActive && (
                                                <ChevronRight size={16} className="text-indigo-500 animate-pulse" />
                                            )}
                                        </>
                                    )}
                                </Link>
                            </SidebarMenuButton>
                        </SidebarMenuItem>
                    ))}
                </SidebarMenu>
            </SidebarGroup> */}
            

            {/* Subusers */}
<SidebarGroup>
  {!isCollapsed && (
    <SidebarGroupLabel className={sectionTitle}>
      Subusers
    </SidebarGroupLabel>
  )}

  <SidebarMenu className="space-y-1">
    {subuserItems.map((item) => (
      <SidebarMenuItem key={item.title}>
        <SidebarMenuButton
          asChild
          tooltip={item.title}
          isActive={item.isActive}
          className={`
            group/item relative overflow-hidden transition-all duration-200
            hover:bg-gradient-to-r hover:from-blue-500/10 hover:to-purple-500/10
            ${
              item.isActive
                ? "bg-gradient-to-r from-blue-500/15 to-purple-500/15 border-l-2 border-blue-500 shadow-sm"
                : "hover:border-l-2 hover:border-blue-400/50"
            }
            ${isCollapsed ? "justify-center px-0" : ""}
          `}
        >
          <Link
            href={item.url}
            className={`flex items-center rounded-lg w-full ${
              isCollapsed
                ? "justify-center px-0 py-2.5"
                : "gap-3 px-3 py-2.5"
            }`}
          >
            <item.icon
              size={iconSize}
              className={`${item.color} transition-transform duration-200 group-hover/item:scale-110`}
            />

            {!isCollapsed && (
              <>
                <span className="font-medium text-sm flex-1">
                  {item.title}
                </span>
                {item.isActive && (
                  <ChevronRight
                    size={16}
                    className="text-blue-500 animate-pulse"
                  />
                )}
              </>
            )}
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
    ))}
  </SidebarMenu>
</SidebarGroup>

            



            {/* Account */}
            <SidebarGroup>
                {!isCollapsed && (
                    <SidebarGroupLabel className={sectionTitle}>Account</SidebarGroupLabel>
                )}

                <SidebarMenu className="space-y-1">
                    {accountItems.map((item) => (
                        <SidebarMenuItem key={item.title}>
                            <SidebarMenuButton
                                asChild
                                tooltip={item.title}
                                className={`
                                    group/item relative overflow-hidden transition-all duration-200
                                    hover:bg-gradient-to-r hover:from-emerald-500/10 hover:to-teal-500/10
                                    ${
                                        item.isActive
                                            ? "bg-gradient-to-r from-emerald-500/15 to-teal-500/15 border-l-2 border-emerald-500 shadow-sm"
                                            : "hover:border-l-2 hover:border-emerald-400/50"
                                    }
                                    ${isCollapsed ? "justify-center px-0" : ""}
                                `}
                            >
                                <Link
                                    href={item.url}
                                    target={item.url.startsWith("http") ? "_blank" : undefined}
                                    rel={item.url.startsWith("http") ? "noopener noreferrer" : undefined}
                                    className={`flex items-center rounded-lg w-full ${
                                        isCollapsed ? "justify-center px-0 py-2.5" : "gap-3 px-3 py-2.5"
                                    }`}
                                >
                                    <item.icon
                                        size={iconSize}
                                        className={`${item.color} transition-transform duration-200 group-hover/item:scale-110`}
                                    />

                                    {!isCollapsed && (
                                        <>
                                            <span className="font-medium text-sm flex-1">{item.title}</span>
                                            {item.isActive && (
                                                <ChevronRight size={16} className="text-emerald-500 animate-pulse" />
                                            )}
                                        </>
                                    )}
                                </Link>
                            </SidebarMenuButton>
                        </SidebarMenuItem>
                    ))}
                </SidebarMenu>
            </SidebarGroup>

        </SidebarContent>
    );
}

export function AppSidebar(props: React.ComponentProps<typeof Sidebar>) {
    return (
        <Sidebar
            collapsible="icon"
            className="pt-0 h-[calc(100vh-60px)] md:fixed md:top-[60px] md:left-0 top-0 left-0"
            {...props}
        >
            <SidebarContentComponent />
            <SidebarRail />
        </Sidebar>
    );
}
