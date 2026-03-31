"use client";

import React, { useState, useCallback } from "react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { KeyRound, Shield, Users, Loader2, FileDown } from "lucide-react";
import { toast } from "sonner";
import { createUserKey } from "@/lib/api";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { useSubusers } from "@/hooks/use-subusers";


interface Subuser {
    KC_id: string;
    username: string;
}

function isRootKeyLimitError(message: string) {
    return message.toLowerCase().includes("key limit reached");
}

function isKeyLimitError(message: string) {
    return message.toLowerCase().includes("key limit reached");
}

function isSuspendedSubuserError(message: string) {
    return message
        .toLowerCase()
        .includes("cannot create keys for suspended subuser");
}



export default function CreateAccessKey({
    open,
    onOpenChange,
    userId,
    onSuccess,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    userId: string;
    onSuccess: () => void;
}) {


    const {
        data: subusersData,
        isLoading: subusersLoading,
    } = useSubusers({ userId });

    const subusers = subusersData?.subusers ?? [];


    const [selectedType, setSelectedType] = useState<"root" | "sub" | null>(null);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [selectedSubUser, setSelectedSubUser] = useState("");
    const [selectedRegion, setSelectedRegion] = useState<string>("idr01");

    const handleClose = useCallback(() => {
        if (!isLoading) {
            setSelectedType(null);
            setSelectedSubUser("");
            setSelectedRegion("idr01");
            setConfirmOpen(false);
            onOpenChange(false);
        }
    }, [isLoading, onOpenChange]);

    const handleSelectType = (type: "root" | "sub") => {
        onOpenChange(false);
        setSelectedType(type);
        setTimeout(() => setConfirmOpen(true), 150);
    };

    const handleGenerateKey = useCallback(async () => {
        if (!selectedType) {
            toast.error("Please select a user type first");
            return;
        }
        if (selectedType === "sub" && !selectedSubUser) {
            toast.error("Please select a sub-user first");
            return;
        }

        setIsLoading(true);
        try {
            // Use selectedSubUser KC_id if sub user is selected, otherwise use parent userId
            const targetUserId = selectedType === "sub" ? selectedSubUser : userId;

            const res = await createUserKey(targetUserId, {
                region: selectedRegion,
            });

            if (!res || !res.credentials || !res.credentials.accessKey || !res.credentials.secretKey) {
                toast.error("Key generation failed");
                return;
            }

            // Get region name for display
            const regionName = selectedRegion === "idr01" ? "Indore" : "Bombay";

            // Get username for file content
            const userName = selectedType === "root"
                ? "Root User"
                : subusers.find(s => s.KC_id === selectedSubUser)?.username || "Sub User";

            // Auto-download key file
            const fileContent = `Service URL: https://${res.region}.zata.ai\nAccess Key: ${res.credentials.accessKey}\nSecret Key: ${res.credentials.secretKey}\nRegion: ${regionName} (${res.region})\nUser: ${userName}`;

            const blob = new Blob([fileContent], { type: "text/plain" });
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = `zata-access-key-${selectedType}-${res.region}-${new Date()
                .toISOString()
                .slice(0, 19)
                .replace(/[:T]/g, "-")}.txt`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);

            toast.success(
                `Access key created successfully for ${userName} in ${regionName}`
            );

            setConfirmOpen(false);
            setSelectedType(null);
            setSelectedSubUser("");
            setSelectedRegion("idr01");
            onSuccess();
            onOpenChange(false);
        } catch (err: unknown) {
            const message =
                err instanceof Error
                    ? err.message
                    : "Failed to create access key";
            if (
                selectedType === "root" &&
                isKeyLimitError(message)
            ) {
                toast.error(
                    "Root access key limit reached. You can create a maximum of 2 root keys."
                );

                setConfirmOpen(false);
                setSelectedType(null);
                setSelectedSubUser("");
                setSelectedRegion("idr01");
                onOpenChange(false);
                return;
            }

            // 🔒 SUB USER: limit 1
            if (
                selectedType === "sub" &&
                isKeyLimitError(message)
            ) {
                toast.error(
                    "Sub-user access key limit reached. Only one access key is allowed per sub-user."
                );

                setConfirmOpen(false);
                setSelectedType(null);
                setSelectedSubUser("");
                setSelectedRegion("idr01");
                onOpenChange(false);
                return;
            }

            // 🚫 Suspended sub-user
            if (
                selectedType === "sub" &&
                isSuspendedSubuserError(message)
            ) {
                toast.error(
                    "Cannot create access key for a suspended sub-user. Please activate the sub-user first."
                );

                // Auto-close + reset
                setConfirmOpen(false);
                setSelectedType(null);
                setSelectedSubUser("");
                setSelectedRegion("idr01");
                onOpenChange(false);
                return;
            }

            toast.error(message);
        }
        finally {
            setIsLoading(false);
        }
    }, [selectedType, userId, selectedSubUser, selectedRegion, subusers, onSuccess, onOpenChange]);

    return (
        <>
            {/* --- STEP 1: TYPE SELECTION --- */}
            <Dialog open={open} onOpenChange={handleClose}>
                <DialogContent className='sm:max-w-xl w-[90%] sm:w-full p-6 sm:p-8 md:p-10 [&>button]:cursor-pointer'>
                    <div className='flex justify-center mb-4 sm:mb-6'>
                        <div className='w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg'>
                            <KeyRound className='w-8 h-8 sm:w-10 sm:h-10 text-white' />
                        </div>
                    </div>

                    <DialogHeader>
                        <DialogTitle className='text-center text-xl sm:text-2xl font-semibold'>
                            Create Access Key
                        </DialogTitle>
                        <DialogDescription className='text-center font-normal text-gray-600 text-sm sm:text-base'>
                            Select the user type for which you want to create the access key.
                        </DialogDescription>
                    </DialogHeader>

                    <div className='mt-6 sm:mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6'>
                        {/* Root User Card */}
                        <button
                            type='button'
                            onClick={() => handleSelectType("root")}
                            className={`cursor-pointer flex flex-col items-center justify-center p-5 sm:p-6 rounded-xl border-2 transition-all ${selectedType === "root"
                                ? "border-blue-600 bg-blue-50 shadow-md"
                                : "border-gray-200 hover:border-blue-400 hover:bg-blue-50"
                                }`}
                        >
                            <div className='w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-blue-600 flex items-center justify-center mb-3'>
                                <Shield className='w-6 h-6 sm:w-7 sm:h-7 text-white' />
                            </div>
                            <p className='font-semibold text-gray-800 text-lg sm:text-xl'>
                                Root User
                            </p>
                            <p className='text-sm text-gray-600 mt-1 text-center'>
                                Full administrative access
                            </p>
                        </button>

                        {/* Sub User Card */}
                        <button
                            type='button'
                            onClick={() => handleSelectType("sub")}
                            className={`cursor-pointer flex flex-col items-center justify-center p-5 sm:p-6 rounded-xl border-2 transition-all ${selectedType === "sub"
                                ? "border-blue-600 bg-blue-50 shadow-md"
                                : "border-gray-200 hover:border-blue-400 hover:bg-blue-50"
                                }`}
                        >
                            <div className='w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-indigo-600 flex items-center justify-center mb-3'>
                                <Users className='w-6 h-6 sm:w-7 sm:h-7 text-white' />
                            </div>
                            <p className='font-semibold text-gray-800 text-lg sm:text-xl'>
                                Sub User
                            </p>
                            <p className='text-sm text-gray-600 mt-1 text-center'>
                                Limited user-level access
                            </p>
                        </button>
                    </div>

                    {/* Region Selection */}
                    <div className='mt-6 space-y-2'>
                        <Label htmlFor='region-step1' className='text-sm font-semibold text-gray-800'>
                            Select Region (Optional)
                        </Label>
                        <Select value={selectedRegion} onValueChange={setSelectedRegion}>
                            <SelectTrigger id='region-step1' className='w-full h-11 sm:h-12'>
                                <SelectValue placeholder='Select a region' />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value='idr01'>Indore</SelectItem>
                                {/* <SelectItem value='idr01'>IDR01 - Indore (Default)</SelectItem> */}
                                {/* <SelectItem value='bom01'>BOM01 - Bombay</SelectItem> */}
                            </SelectContent>
                        </Select>
                    </div>

                    <DialogFooter className='mt-8'>
                        <Button
                            variant='outline'
                            onClick={handleClose}
                            className='cursor-pointer w-full h-11 sm:h-12 rounded-xl font-semibold border-2 hover:bg-gray-50 text-sm sm:text-base'
                        >
                            Cancel
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* --- STEP 2: CONFIRMATION --- */}
            <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
                <DialogContent className='sm:max-w-xl w-[90%] sm:w-full p-6 sm:p-8 md:p-10 [&>button]:cursor-pointer'>
                    <DialogHeader>
                        <DialogTitle className='text-lg sm:text-xl font-semibold text-center text-gray-900'>
                            Important Note
                        </DialogTitle>
                        <DialogDescription className='text-center text-gray-700 mt-3 leading-relaxed text-sm sm:text-base'>
                            <span className='font-semibold text-red-600'>
                                Note:
                            </span>{" "}
                            Get your key file, which includes both your secret
                            and new access keys, right now. You will not be able
                            to get your secret access key back if you do not
                            download the key file right away.
                        </DialogDescription>
                    </DialogHeader>

                    {selectedType === "sub" && (
                        <div className='mt-6'>
                            <label
                                htmlFor='subUserSelect'
                                className='block text-sm font-semibold text-gray-800 mb-2'
                            >
                                Select Sub User
                            </label>

                            <Select value={selectedSubUser} onValueChange={setSelectedSubUser}>
                                <SelectTrigger id="subUserSelect" className="w-full h-11 sm:h-12">
                                    <SelectValue placeholder="-- Select a Sub User --" />
                                </SelectTrigger>
                                <SelectContent>
                                    {subusersLoading ? (
                                        <SelectItem value="loading" disabled>
                                            Loading sub-users...
                                        </SelectItem>
                                    ) : subusers.length === 0 ? (
                                        <SelectItem value="no-subusers" disabled>
                                            No sub-users available
                                        </SelectItem>
                                    ) : (
                                        subusers.map(subuser => (
                                            <SelectItem
                                                key={subuser.KC_id}
                                                value={subuser.KC_id}
                                            >
                                                {subuser.username}
                                            </SelectItem>
                                        ))
                                    )}
                                </SelectContent>
                            </Select>

                        </div>
                    )}

                    <DialogFooter className='mt-8 flex flex-col sm:flex-row justify-between gap-3 px-2'>
                        <Button
                            type='button'
                            variant='outline'
                            onClick={() => setConfirmOpen(false)}
                            disabled={isLoading}
                            className='cursor-pointer w-full sm:flex-1 h-11 sm:h-12 rounded-xl text-sm sm:text-base font-semibold border-2 hover:bg-gray-50'
                        >
                            Cancel
                        </Button>
                        <Button
                            type='button'
                            onClick={handleGenerateKey}
                            disabled={isLoading || (selectedType === "sub" && !selectedSubUser)}
                            className='cursor-pointer w-full sm:flex-1 h-11 sm:h-12 rounded-xl text-sm sm:text-base font-semibold bg-blue-600 hover:bg-blue-700 text-white'
                        >
                            {isLoading ? (
                                <>
                                    <Loader2 className='mr-2 h-5 w-5 animate-spin' />
                                    Generating...
                                </>
                            ) : (
                                <>
                                    <FileDown className='mr-2 h-5 w-5' />
                                    Generate Key
                                </>
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}