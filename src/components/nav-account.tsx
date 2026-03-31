// "use client";

// import Link from "next/link";
// import type { LucideIcon } from "lucide-react";

// import {
//     SidebarGroup,
//     SidebarGroupLabel,
//     SidebarMenu,
//     SidebarMenuButton,
//     SidebarMenuItem,
// } from "@/components/ui/sidebar";

// export function Account({
//     items,
// }: {
//     items: {
//         title: string;
//         url: string;
//         icon?: LucideIcon;
//         isActive?: boolean;
//     }[];
// }) {
//     return (
//         <SidebarGroup>
//             <SidebarGroupLabel>Account</SidebarGroupLabel>
//             <SidebarMenu>
//                 {items.map(item => (
//                     <SidebarMenuItem key={item.title}>
//                         <SidebarMenuButton
//                             asChild
//                             tooltip={item.title}
//                             className={
//                                 item.isActive
//                                     ? "bg-accent text-accent-foreground"
//                                     : ""
//                             }
//                         >
//                             {item.url.startsWith("http") ? (
//                                 <Link
//                                     href={item.url}
//                                     target='_blank'
//                                     rel='noopener noreferrer'
//                                 >
//                                     {item.icon && <item.icon />}
//                                     <span>{item.title}</span>
//                                 </Link>
//                             ) : (
//                                 <Link href={item.url}>
//                                     {item.icon && <item.icon />}
//                                     <span>{item.title}</span>
//                                 </Link>
//                             )}
//                         </SidebarMenuButton>
//                     </SidebarMenuItem>
//                 ))}
//             </SidebarMenu>
//         </SidebarGroup>
//     );
// }
