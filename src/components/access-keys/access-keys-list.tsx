"use client";

import { useState, useEffect } from "react";
import {
    Table,
    TableHeader,
    TableRow,
    TableHead,
    TableBody,
    TableCell,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import CreateAccessKey from "./create-access-key";
import DeleteAccessKey from "./delete-access-key";
import { Copy, Trash2, Key, RefreshCw, Power } from "lucide-react";
import { toast } from "sonner";
import { getUserKeys, type UserKeysResponse, type UserKey } from "@/lib/api";
import ToggleAccessKey from "./toggle-access-key";
import RotateAccessKey from "./rotate-access-key";

interface AccessKeysListProps {
    userId: string; // KC_id of the parent user
}

export default function AccessKeysList({ userId }: AccessKeysListProps) {
    const [keysData, setKeysData] = useState<UserKeysResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [type, setType] = useState<"all" | "root" | "sub">("all");
    const [rotateModalOpen, setRotateModalOpen] = useState(false);
    const [toggleModalOpen, setToggleModalOpen] = useState(false);
    const [toggleKeyData, setToggleKeyData] = useState<UserKey | null>(null);
    const [createAccessKeyOpen, setCreateAccessKeyOpen] = useState(false);
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const [selectedAccessKey, setSelectedAccessKey] = useState<{
        accessKey: string;
        keyId: string;
        ownerId: string;
    } | null>(null);

    useEffect(() => {
        const handler = () => setCreateAccessKeyOpen(true);
        window.addEventListener("open-create-access-key", handler);
        return () =>
            window.removeEventListener("open-create-access-key", handler);
    }, []);

    useEffect(() => {
        fetchAccessKeys();
    }, [userId]);

    const fetchAccessKeys = async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await getUserKeys(userId);
            setKeysData(data);
        } catch (err) {
            const message =
                err instanceof Error
                    ? err.message
                    : "Failed to fetch access keys";
            setError(message);
            console.error("Error fetching access keys:", err);
        } finally {
            setLoading(false);
        }
    };

    const handleRotateKey = (key: UserKey) => {
        setToggleKeyData(key);
        setRotateModalOpen(true);
    };

    const handleToggleKey = (key: UserKey) => {
        setToggleKeyData(key);
        setToggleModalOpen(true);
    };

    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text);
        toast.success("Copied to clipboard!");
    };

    const accessKeys = keysData?.keys || [];
    const totalKeys = keysData?.limits.current || 0;
    const maxKeys = keysData?.limits.max || 0;
    const userType = keysData?.user_type || "user";

    // Filter keys by type
    const filteredKeys =
        type === "all"
            ? accessKeys
            : type === "root"
                ? accessKeys.filter(k => k.owner_type === "parent")
                : accessKeys.filter(k => k.owner_type === "subuser");

    // Count keys by type
    const rootKeysCount = accessKeys.filter(
        k => k.owner_type === "parent"
    ).length;
    const subKeysCount = accessKeys.filter(
        k => k.owner_type === "subuser"
    ).length;

    // Check if a root key is the last active root key (blocks all actions)
    const isLastActiveRootKey = (key: UserKey): boolean => {
        if (key.owner_type !== "parent" || key.status !== "active") return false;
        const activeRootKeys = accessKeys.filter(
            k => k.owner_type === "parent" && k.status === "active"
        );
        return activeRootKeys.length <= 1;
    };

    // Check if a key is the only key for its owner (blocks delete for subusers)
    const isOnlyKeyForOwner = (key: UserKey): boolean => {
        const ownerKeys = accessKeys.filter(k => k.owner_id === key.owner_id);
        return ownerKeys.length <= 1;
    };

    if (loading) {
        return (
            <div className='space-y-4 sm:space-y-5 px-2 sm:px-0'>
                {/* ================= Stats Cards ================= */}
                <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3'>
                    {[1, 2, 3].map(i => (
                        <Card
                            key={i}
                            className={`border border-gray-200 shadow-sm rounded-xl ${i === 3 ? "sm:col-span-2 lg:col-span-1" : ""
                                }`}
                        >
                            <CardContent className='p-4 sm:p-3 flex items-center justify-between'>
                                <div className='pl-2 sm:pl-4 space-y-1.5'>
                                    <Skeleton className='h-4 sm:h-[18px] w-24' />
                                    <Skeleton className='h-5 sm:h-6 w-12' />
                                </div>
                                <Skeleton className='h-7 w-7 sm:h-8 sm:w-8 rounded-full mr-3 sm:mr-5' />
                            </CardContent>
                        </Card>
                    ))}
                </div>

                {/* ================= Filter Tabs ================= */}
                <div className='flex items-center gap-0.5 bg-gray-100 p-1.5 rounded-full shadow-inner w-full sm:w-fit overflow-x-auto'>
                    {[1, 2, 3].map(i => (
                        <Skeleton
                            key={i}
                            className='flex-1 sm:w-32 md:w-40 h-9 rounded-full'
                        />
                    ))}
                </div>

                {/* ================= Desktop Table Skeleton ================= */}
                <div className='hidden lg:block bg-card border border-border rounded-lg overflow-hidden'>
                    <div className='overflow-x-auto'>
                        <Table className='w-full border-collapse'>
                            <TableHeader>
                                <TableRow className='bg-gray-50 border-b border-gray-200'>
                                    <TableHead className='py-3 px-6 w-[16%]'>
                                        <Skeleton className='h-4 w-16' />
                                    </TableHead>
                                    <TableHead className='py-3 px-16 w-[30%]'>
                                        <Skeleton className='h-4 w-24' />
                                    </TableHead>
                                    <TableHead className='py-3 px-6 w-[13%]'>
                                        <Skeleton className='h-4 w-16' />
                                    </TableHead>
                                    <TableHead className='py-3 px-6 w-[13%]'>
                                        <Skeleton className='h-4 w-12' />
                                    </TableHead>
                                    <TableHead className='py-3 px-6 w-[13%]'>
                                        <Skeleton className='h-4 w-16' />
                                    </TableHead>
                                    <TableHead className='py-3 px-6 w-[15%] text-right'>
                                        <Skeleton className='h-4 w-16 ml-auto' />
                                    </TableHead>
                                </TableRow>
                            </TableHeader>

                            <TableBody>
                                {[1, 2, 3, 4, 5].map(i => (
                                    <TableRow
                                        key={i}
                                        className='border-b border-gray-100'
                                    >
                                        <TableCell className='py-4 px-6'>
                                            <Skeleton className='h-5 w-24' />
                                        </TableCell>

                                        <TableCell className='py-4 px-16'>
                                            <div className='flex items-center gap-2'>
                                                <Skeleton className='h-9 flex-1 rounded-md' />
                                                <Skeleton className='h-8 w-8 rounded-md' />
                                            </div>
                                        </TableCell>

                                        <TableCell className='py-4 px-6'>
                                            <Skeleton className='h-5 w-16' />
                                        </TableCell>

                                        <TableCell className='py-4 px-6'>
                                            <Skeleton className='h-6 w-14 rounded-md' />
                                        </TableCell>

                                        <TableCell className='py-4 px-6'>
                                            <Skeleton className='h-6 w-16 rounded-md' />
                                        </TableCell>

                                        <TableCell className='py-4 px-6 text-right'>
                                            <div className='flex items-center justify-end -space-x-3.5'>
                                                <Skeleton className='h-7 w-7 rounded-full' />
                                                <Skeleton className='h-7 w-7 rounded-full' />
                                                <Skeleton className='h-7 w-7 rounded-full' />
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </div>

                {/* ================= Mobile / Tablet Card Skeleton ================= */}
                <div className='lg:hidden space-y-3'>
                    {[1, 2, 3].map(i => (
                        <Card
                            key={i}
                            className='border border-gray-200 rounded-lg'
                        >
                            <CardContent className='p-4 space-y-3'>
                                <div className='flex items-center justify-between'>
                                    <Skeleton className='h-5 w-32' />
                                    <div className='flex items-center -space-x-3.5'>
                                        <Skeleton className='h-7 w-7 rounded-full' />
                                        <Skeleton className='h-7 w-7 rounded-full' />
                                        <Skeleton className='h-7 w-7 rounded-full' />
                                    </div>
                                </div>

                                <div className='flex gap-2 flex-wrap'>
                                    <Skeleton className='h-6 w-16 rounded-md' />
                                    <Skeleton className='h-6 w-20 rounded-md' />
                                    <Skeleton className='h-6 w-16 rounded-md' />
                                </div>

                                <div className='space-y-1'>
                                    <Skeleton className='h-3 w-24' />
                                    <div className='flex items-center gap-2'>
                                        <Skeleton className='h-9 flex-1 rounded-md' />
                                        <Skeleton className='h-8 w-8 rounded-md' />
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className='text-center py-10 text-destructive'>
                {error}
                <div className='mt-3'>
                    <Button variant='outline' onClick={fetchAccessKeys}>
                        Retry
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className='space-y-4 sm:space-y-5 px-2 sm:px-0'>
            {/* Stats Cards */}
            <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3'>
                {/* Total Keys */}
                <Card className='border border-gray-200 shadow-sm hover:shadow-md transition-all duration-200 rounded-xl'>
                    <CardContent className='p-4 sm:p-3 flex items-center justify-between'>
                        <div className='pl-2 sm:pl-4'>
                            <p className='text-sm sm:text-[18px] font-medium text-[#8B909A] mb-0.5 tracking-wide'>
                                Total Keys
                            </p>
                            <p className='text-xl sm:text-2xl font-semibold text-gray-900 leading-tight'>
                                {accessKeys.length}
                            </p>
                        </div>
                        <Key className='h-7 w-7 sm:h-8 sm:w-8 text-gray-800 opacity-90 mr-3 sm:mr-5' />
                    </CardContent>
                </Card>

                {/* Root Keys */}
                <Card className='border border-gray-200 shadow-sm hover:shadow-md transition-all duration-200 rounded-xl'>
                    <CardContent className='p-4 sm:p-3 flex items-center justify-between'>
                        <div className='pl-2 sm:pl-4'>
                            <p className='text-sm sm:text-[18px] font-medium text-[#8B909A] mb-0.5 tracking-wide'>
                                Root Keys
                            </p>
                            <p className='text-xl sm:text-2xl font-semibold text-gray-900 leading-tight'>
                                {rootKeysCount}
                            </p>
                        </div>
                        <Key className='h-7 w-7 sm:h-8 sm:w-8 text-amber-500 opacity-90 mr-3 sm:mr-5' />
                    </CardContent>
                </Card>

                {/* Sub-user Keys */}
                <Card className='border border-gray-200 shadow-sm hover:shadow-md transition-all duration-200 rounded-xl sm:col-span-2 lg:col-span-1'>
                    <CardContent className='p-4 sm:p-3 flex items-center justify-between'>
                        <div className='pl-2 sm:pl-4'>
                            <p className='text-sm sm:text-[18px] font-medium text-[#8B909A] mb-0.5 tracking-wide'>
                                Sub-user Keys
                            </p>
                            <p className='text-xl sm:text-2xl font-semibold text-gray-900 leading-tight'>
                                {subKeysCount}
                            </p>
                        </div>
                        <Key className='h-7 w-7 sm:h-8 sm:w-8 text-blue-500 opacity-90 mr-3 sm:mr-5' />
                    </CardContent>
                </Card>
            </div>

            {/* Filter Tabs */}
            <div className='flex items-center justify-start gap-0.5 bg-gray-100 p-1.5 rounded-full shadow-inner w-full sm:w-fit overflow-x-auto'>
                <Button
                    variant='ghost'
                    onClick={() => setType("all")}
                    className={`cursor-pointer flex-1 sm:w-32 md:w-40 py-2 !text-[#5B5B5B] text-sm sm:text-base font-semibold rounded-full transition-all duration-200 whitespace-nowrap ${type === "all"
                        ? "bg-white shadow text-gray-900"
                        : "bg-transparent text-gray-700 hover:bg-white/80"
                        }`}
                >
                    All Keys
                </Button>

                <Button
                    variant='ghost'
                    onClick={() => setType("root")}
                    className={`cursor-pointer flex-1 sm:w-32 md:w-40 py-2 !text-[#5B5B5B] text-sm sm:text-base font-semibold rounded-full transition-all duration-200 whitespace-nowrap ${type === "root"
                        ? "bg-white shadow text-gray-900"
                        : "bg-transparent text-gray-700 hover:bg-white/80"
                        }`}
                >
                    Root Keys
                </Button>

                <Button
                    variant='ghost'
                    onClick={() => setType("sub")}
                    className={`cursor-pointer flex-1 sm:w-32 md:w-40 py-2 !text-[#5B5B5B] text-sm sm:text-base font-semibold rounded-full transition-all duration-200 whitespace-nowrap ${type === "sub"
                        ? "bg-white shadow text-gray-900"
                        : "bg-transparent text-gray-700 hover:bg-white/80"
                        }`}
                >
                    Sub-user Keys
                </Button>
            </div>

            {/* Table - Desktop */}

            <div className='hidden lg:block bg-card border border-border rounded-lg overflow-hidden'>
                <div className='overflow-x-auto'>
                    <Table className='w-full border-collapse'>
                        <TableHeader>
                            <TableRow className='bg-gray-50 border-b border-gray-200'>
                                <TableHead className='py-3 px-6 text-left text-sm sm:text-base font-semibold leading-none tracking-normal text-[#23272E] uppercase w-[16%]'>
                                    Name
                                </TableHead>
                                <TableHead className='py-3 px-16 text-left text-sm sm:text-base font-semibold leading-none tracking-normal text-[#23272E] uppercase w-[30%]'>
                                    Access Key
                                </TableHead>
                                <TableHead className='py-3 px-6 text-left text-sm sm:text-base font-semibold leading-none tracking-normal text-[#23272E] uppercase w-[13%]'>
                                    Region
                                </TableHead>
                                <TableHead className='py-3 px-6 text-left text-sm sm:text-base font-semibold leading-none tracking-normal text-[#23272E] uppercase w-[13%]'>
                                    Type
                                </TableHead>
                                <TableHead className='py-3 px-6 text-left text-sm sm:text-base font-semibold leading-none tracking-normal text-[#23272E] uppercase w-[13%]'>
                                    Status
                                </TableHead>
                                <TableHead className='py-3 px-6 text-right text-sm sm:text-base font-semibold leading-none tracking-normal text-[#23272E] uppercase w-[15%]'>
                                    Actions
                                </TableHead>
                            </TableRow>
                        </TableHeader>

                        <TableBody>
                            {filteredKeys.length === 0 ? (
                                <TableRow>
                                    <TableCell
                                        colSpan={6}
                                        className='text-center py-12'
                                    >
                                        <div className='flex flex-col items-center justify-center space-y-3'>
                                            <p className='font-medium text-sm sm:text-base leading-[21.33px] tracking-normal text-[#5B5B5B] truncate'>
                                                No {type === "all" ? "" : type}{" "}
                                                access keys found
                                            </p>
                                            <Button
                                                className='cursor-pointer'
                                                onClick={() =>
                                                    setCreateAccessKeyOpen(true)
                                                }
                                                variant='outline'
                                            >
                                                <p className='font-medium text-sm sm:text-base leading-[21.33px] tracking-normal text-[#5B5B5B]'>
                                                    Create your first key
                                                </p>
                                            </Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredKeys.map(key => (
                                    <TableRow
                                        key={key.id}
                                        className='hover:bg-muted/50 border-b border-gray-100'
                                    >
                                        {/* NAME CELL */}
                                        <TableCell className='py-4 px-6 align-middle'>
                                            <p className='font-semibold text-sm sm:text-base leading-[21.33px] tracking-normal text-[#5B5B5B] align-middle truncate'>
                                                {key.owner_type === "subuser" &&
                                                    key.owner_username
                                                    ? key.owner_username
                                                    : "Root User"}
                                            </p>
                                        </TableCell>

                                        {/* ACCESS KEY */}
                                        <TableCell className='py-4 px-6 align-middle'>
                                            <div className='flex items-center gap-2 group'>
                                                <code className='text-xs text-[#1F2329] bg-gray-50 border border-gray-200 px-3 py-2 rounded-md font-medium tracking-tight shadow-sm'>
                                                    {key.access_key}
                                                </code>
                                                <Button
                                                    variant='ghost'
                                                    size='icon'
                                                    className='cursor-pointer h-8 w-8 hover:bg-blue-50 hover:text-blue-600 flex-shrink-0 transition-all duration-200 opacity-0 group-hover:opacity-100'
                                                    onClick={() =>
                                                        copyToClipboard(
                                                            key.access_key
                                                        )
                                                    }
                                                >
                                                    <Copy className='h-4 w-4' />
                                                </Button>
                                            </div>
                                        </TableCell>

                                        {/* REGION */}
                                        <TableCell className='py-4 px-6 align-middle'>
                                            <p className='text-sm sm:text-base text-gray-600'>
                                                {key.region === "idr01"
                                                    ? "Indore"
                                                    : key.region === "bom01"
                                                        ? "Bombay"
                                                        : key.region}
                                            </p>
                                        </TableCell>

                                        {/* TYPE */}
                                        <TableCell className='py-4 px-6 align-middle'>
                                            <Badge
                                                className={`font-medium text-white px-3 py-1 rounded-md text-xs ${key.owner_type === "parent"
                                                    ? "bg-amber-500"
                                                    : "bg-blue-600"
                                                    }`}
                                            >
                                                {key.owner_type === "parent"
                                                    ? "Root"
                                                    : "Sub"}
                                            </Badge>
                                        </TableCell>

                                        {/* STATUS */}

                                        <TableCell className='py-4 px-6 align-middle'>
                                            <Badge
                                                className={`font-medium text-white px-3 py-1 rounded-md text-xs ${key.status === "active"
                                                    ? "bg-emerald-500"
                                                    : "bg-red-500"
                                                    }`}
                                            >
                                                {key.status === "active"
                                                    ? "Active"
                                                    : "Inactive"}
                                            </Badge>
                                        </TableCell>

                                        {/* ACTIONS */}
                                        <TableCell className='py-4 px-6 text-right align-middle'>
                                            <div className='flex items-center justify-end gap-1 -space-x-3.5'>
                                                {/* Toggle Active / Inactive */}
                                                <Button
                                                    variant='ghost'
                                                    size='icon'
                                                    onClick={() => {
                                                        handleToggleKey(key);
                                                    }}
                                                    disabled={isLastActiveRootKey(key)}
                                                    className={`h-7 w-7 sm:h-8 sm:w-8 p-0 ${isLastActiveRootKey(key)
                                                        ? "opacity-40 cursor-not-allowed"
                                                        : `cursor-pointer ${key.status === "active"
                                                            ? "text-orange-600 hover:text-orange-700 hover:bg-transparent"
                                                            : "text-emerald-600 hover:text-emerald-700 hover:bg-transparent"
                                                        }`
                                                        }`}
                                                    title={isLastActiveRootKey(key)
                                                        ? 'Cannot deactivate — last active root key'
                                                        : key.status === 'active' ? 'Deactivate Key' : 'Activate Key'
                                                    }
                                                >
                                                    <Power className='h-4 w-4' />
                                                </Button>

                                                {/* Rotate Key */}
                                                <Button
                                                    variant='ghost'
                                                    size='icon'
                                                    onClick={() =>
                                                        handleRotateKey(key)
                                                    }
                                                    disabled={isLastActiveRootKey(key)}
                                                    className={`h-7 w-7 sm:h-8 sm:w-8 p-0 ${isLastActiveRootKey(key)
                                                        ? "opacity-40 cursor-not-allowed"
                                                        : "cursor-pointer text-blue-600 hover:text-blue-700 hover:bg-transparent"
                                                        }`}
                                                    title={isLastActiveRootKey(key)
                                                        ? 'Cannot rotate — last active root key'
                                                        : 'Rotate Key'
                                                    }
                                                >
                                                    <RefreshCw className='h-4 w-4' />
                                                </Button>

                                                {/* Delete */}
                                                <Button
                                                    variant='ghost'
                                                    size='icon'
                                                    onClick={() => {
                                                        setSelectedAccessKey({
                                                            accessKey:
                                                                key.access_key,
                                                            keyId: key.id,
                                                            ownerId:
                                                                key.owner_id,
                                                        });
                                                        setDeleteModalOpen(
                                                            true
                                                        );
                                                    }}
                                                    disabled={isLastActiveRootKey(key) || isOnlyKeyForOwner(key)}
                                                    className={`h-7 w-7 sm:h-8 sm:w-8 p-0 ${(isLastActiveRootKey(key) || isOnlyKeyForOwner(key))
                                                        ? "opacity-40 cursor-not-allowed"
                                                        : "cursor-pointer text-red-600 hover:text-red-700 hover:bg-transparent"
                                                        }`}
                                                    title={isLastActiveRootKey(key)
                                                        ? 'Cannot delete — last active root key'
                                                        : isOnlyKeyForOwner(key)
                                                            ? 'Cannot delete — only key for this user'
                                                            : 'Delete Key'
                                                    }
                                                >
                                                    <Trash2 className='h-4 w-4' />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </div>
            </div>

            {/* Card View - Mobile & Tablet */}
            <div className='lg:hidden space-y-3'>
                {filteredKeys.length === 0 ? (
                    <Card className='border border-gray-200 rounded-lg'>
                        <CardContent className='p-6 text-center'>
                            <div className='flex flex-col items-center justify-center space-y-3'>
                                <p className='text-muted-foreground'>
                                    No {type === "all" ? "" : type} access keys
                                    found
                                </p>
                                <Button
                                    onClick={() => setCreateAccessKeyOpen(true)}
                                    variant='outline'
                                    className='cursor-pointer'
                                >
                                    Create your first key
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                ) : (
                    filteredKeys.map(key => (
                        <Card
                            key={key.id}
                            className='border border-gray-200 rounded-lg'
                        >
                            <CardContent className='p-4 space-y-3'>
                                {/* Header Row */}
                                <div className='flex items-center justify-between'>
                                    <p className='font-semibold text-gray-900 text-sm'>
                                        {key.owner_type === "subuser" &&
                                            key.owner_username
                                            ? key.owner_username
                                            : "Root User"}
                                    </p>
                                    <div className='flex items-center gap-1 -space-x-3.5'>
                                        <Button
                                            variant='ghost'
                                            size='icon'
                                            onClick={() => {
                                                handleToggleKey(key);
                                            }}
                                            disabled={isLastActiveRootKey(key)}
                                            className={`h-7 w-7 sm:h-8 sm:w-8 p-0 ${isLastActiveRootKey(key)
                                                ? "opacity-40 cursor-not-allowed"
                                                : `cursor-pointer ${key.status === "active"
                                                    ? "text-orange-600 hover:text-orange-700 hover:bg-transparent"
                                                    : "text-emerald-600 hover:text-emerald-700 hover:bg-transparent"
                                                }`
                                                }`}
                                            title={isLastActiveRootKey(key)
                                                ? 'Cannot deactivate — last active root key'
                                                : key.status === 'active' ? 'Deactivate Key' : 'Activate Key'
                                            }
                                        >
                                            <Power className='h-4 w-4' />
                                        </Button>

                                        <Button
                                            variant='ghost'
                                            size='icon'
                                            onClick={() => handleRotateKey(key)}
                                            disabled={isLastActiveRootKey(key)}
                                            className={`h-7 w-7 sm:h-8 sm:w-8 p-0 ${isLastActiveRootKey(key)
                                                ? "opacity-40 cursor-not-allowed"
                                                : "cursor-pointer text-blue-600 hover:text-blue-700 hover:bg-transparent"
                                                }`}
                                            title={isLastActiveRootKey(key)
                                                ? 'Cannot rotate — last active root key'
                                                : 'Rotate Key'
                                            }
                                        >
                                            <RefreshCw className='h-4 w-4' />
                                        </Button>

                                        <Button
                                            variant='ghost'
                                            size='icon'
                                            onClick={() => {
                                                setSelectedAccessKey({
                                                    accessKey: key.access_key,
                                                    keyId: key.id,
                                                    ownerId: key.owner_id,
                                                });
                                                setDeleteModalOpen(true);
                                            }}
                                            disabled={isLastActiveRootKey(key) || isOnlyKeyForOwner(key)}
                                            className={`h-7 w-7 sm:h-8 sm:w-8 p-0 ${(isLastActiveRootKey(key) || isOnlyKeyForOwner(key))
                                                ? "opacity-40 cursor-not-allowed"
                                                : "cursor-pointer text-red-600 hover:text-red-700 hover:bg-transparent"
                                                }`}
                                            title={isLastActiveRootKey(key)
                                                ? 'Cannot delete — last active root key'
                                                : isOnlyKeyForOwner(key)
                                                    ? 'Cannot delete — only key for this user'
                                                    : 'Delete Key'
                                            }
                                        >
                                            <Trash2 className='h-4 w-4' />
                                        </Button>
                                    </div>
                                </div>

                                {/* Badges */}

                                <div className='flex gap-2 flex-wrap'>
                                    <Badge
                                        className={`font-medium text-white px-2.5 py-1 rounded-md text-xs ${key.owner_type === "parent"
                                            ? "bg-amber-500"
                                            : "bg-blue-600"
                                            }`}
                                    >
                                        {key.owner_type === "parent"
                                            ? "Root"
                                            : "Sub-user"}
                                    </Badge>
                                    <Badge
                                        className={`font-medium text-white px-2.5 py-1 rounded-md text-xs ${key.status === "active"
                                            ? "bg-emerald-500"
                                            : "bg-red-500"
                                            }`}
                                    >
                                        {key.status === "active"
                                            ? "Active"
                                            : "Inactive"}
                                    </Badge>
                                    <Badge className='font-medium text-white px-2.5 py-1 rounded-md text-xs bg-indigo-600'>
                                        {key.region === "idr01"
                                            ? "Indore"
                                            : key.region === "bom01"
                                                ? "Bombay"
                                                : key.region}
                                    </Badge>
                                </div>

                                {/* Access Key */}
                                <div className='space-y-1'>
                                    <p className='text-xs text-gray-500 font-medium'>
                                        ACCESS KEY
                                    </p>
                                    <div className='flex items-center gap-2'>
                                        <code className='text-xs bg-muted px-2.5 py-1.5 rounded font-mono flex-1 overflow-x-auto'>
                                            {key.access_key}
                                        </code>
                                        <Button
                                            variant='ghost'
                                            size='icon'
                                            className='h-8 w-8 hover:bg-muted flex-shrink-0'
                                            onClick={() =>
                                                copyToClipboard(key.access_key)
                                            }
                                            title='Copy Access Key'
                                        >
                                            <Copy className='h-3.5 w-3.5' />
                                        </Button>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))
                )}
            </div>

            <CreateAccessKey
                open={createAccessKeyOpen}
                onOpenChange={setCreateAccessKeyOpen}
                userId={userId}
                onSuccess={() => fetchAccessKeys()}
            />

            <DeleteAccessKey
                open={deleteModalOpen}
                onOpenChange={setDeleteModalOpen}
                accessKey={selectedAccessKey?.accessKey || null}
                keyId={selectedAccessKey?.keyId || null}
                userId={selectedAccessKey?.ownerId || userId}
                onSuccess={fetchAccessKeys}
            />

            <ToggleAccessKey
                open={toggleModalOpen}
                onOpenChange={setToggleModalOpen}
                keyData={toggleKeyData}
                onSuccess={fetchAccessKeys}
            />

            <RotateAccessKey
                open={rotateModalOpen}
                onOpenChange={open => {
                    setRotateModalOpen(open);
                    if (!open) setToggleKeyData(null);
                }}
                keyData={toggleKeyData}
                onSuccess={() => {
                    fetchAccessKeys();
                    setToggleKeyData(null);
                    setRotateModalOpen(false);
                }}
            />
        </div>
    );
}
