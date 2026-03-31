// "use client";

// import type { LucideIcon } from "lucide-react";
// import Link from "next/link";
// import {
//     SidebarGroup,
//     SidebarGroupLabel,
//     SidebarMenu,
//     SidebarMenuButton,
//     SidebarMenuItem,
// } from "@/components/ui/sidebar";

// export function Users({
//     items,
// }: {
//     items: {
//         name: string;
//         url: string;
//         icon: LucideIcon;
//         isActive?: boolean;
//     }[];
// }) {
//     return (
//         <SidebarGroup>
//             <SidebarGroupLabel>Users</SidebarGroupLabel>
//             <SidebarMenu>
//                 {items.map(item => (
//                     <SidebarMenuItem key={item.name}>
//                         <SidebarMenuButton
//                             asChild
//                             className={
//                                 item.isActive
//                                     ? "bg-accent text-accent-foreground"
//                                     : ""
//                             }
//                         >
//                             <Link href={item.url}>
//                                 <item.icon />
//                                 <span>{item.name}</span>
//                             </Link>
//                         </SidebarMenuButton>
//                     </SidebarMenuItem>
//                 ))}
//             </SidebarMenu>
//         </SidebarGroup>
//     );
// }
