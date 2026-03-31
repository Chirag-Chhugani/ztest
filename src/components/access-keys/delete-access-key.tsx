// "use client";

// import React, { useState, useCallback } from "react";
// import {
//     Dialog,
//     DialogContent,
//     DialogHeader,
//     DialogTitle,
//     DialogDescription,
//     DialogFooter,
// } from "@/components/ui/dialog";
// import { Button } from "@/components/ui/button";
// import { Trash2, Loader2 } from "lucide-react";
// import { toast } from "sonner";
// import { deleteAccessKey } from "@/lib/api";

// // ============ TYPE DEFINITIONS ============

// interface DeleteAccessKeyProps {
//     open: boolean;
//     onOpenChange: (open: boolean) => void;
//     accessKey: string | null;
//     token?: string;
//     onSuccess: () => void;
// }

// interface ErrorWithMessage {
//     message?: string;
//     error?: string;
// }

// interface ParsedErrorResponse {
//     error?: string;
//     message?: string;
// }

// // ============ HELPER FUNCTIONS ============

// function isErrorWithMessage(error: unknown): error is ErrorWithMessage {
//     return (
//         typeof error === "object" &&
//         error !== null &&
//         ("error" in error || "message" in error)
//     );
// }

// function getErrorMessage(error: unknown): string {
//     // Check if it's a standard Error
//     if (error instanceof Error) {
//         try {
//             const parsed = JSON.parse(error.message) as ParsedErrorResponse;
//             return (
//                 parsed?.error ||
//                 parsed?.message ||
//                 error.message ||
//                 "Failed to delete access key"
//             );
//         } catch {
//             return error.message || "Failed to delete access key";
//         }
//     }

//     // Check if it's an object with error/message properties
//     if (isErrorWithMessage(error)) {
//         return error.error || error.message || "Failed to delete access key";
//     }

//     // Fallback
//     return "Failed to delete access key";
// }

// // ============ COMPONENT ============

// export default function DeleteAccessKey({
//     open,
//     onOpenChange,
//     accessKey,
//     onSuccess,
// }: DeleteAccessKeyProps) {
//     const [isDeleting, setIsDeleting] = useState(false);

//     const handleDelete = useCallback(async () => {
//         if (!accessKey) return;
//         setIsDeleting(true);

//         try {
//             await deleteAccessKey(accessKey);
//             toast.success(`Access key '${accessKey}' deleted successfully.`);
//             onSuccess();
//             onOpenChange(false);
//         } catch (error) {
//             const message = getErrorMessage(error);
//             toast.error(message);

//             // ✅ Auto-close if it's the "cannot delete root key" backend message
//             if (
//                 typeof message === "string" &&
//                 message
//                     .toLowerCase()
//                     .includes("cannot delete the only root access key")
//             ) {
//                 onOpenChange(false);
//             }
//         } finally {
//             setIsDeleting(false);
//         }
//     }, [accessKey, onSuccess, onOpenChange]);

//     return (
//             <Dialog open={open} onOpenChange={onOpenChange}>
//                 <DialogContent
//                     className='[&>button]:cursor-pointer
//                         sm:max-w-xl w-[92%] 
//                         rounded-2xl 
//                         px-4 py-6 sm:p-8
//                         transition-all duration-300 
//                         max-h-[90vh] overflow-y-auto
//                     '
//                 >
//                     {/* Icon */}
//                     <div className='flex justify-center mb-4 sm:mb-6'>
//                         <div className='w-20 h-20 rounded-full bg-linear-to-br from-red-500 to-pink-600 flex items-center justify-center shadow-lg'>
//                             <Trash2 className='w-10 h-10 text-white' />
//                         </div>
//                     </div>

//                     {/* Header */}
//                     <DialogHeader>
//                         <DialogTitle className='text-center text-xl sm:text-2xl font-semibold text-gray-900'>
//                             Delete Access Key
//                         </DialogTitle>
//                         <DialogDescription className='text-center text-gray-700 mt-3 leading-relaxed text-sm sm:text-base'>
//                             Are you sure you want to delete{" "}
//                             <span className='font-semibold text-gray-900 break-all'>
//                                 &ldquo;{accessKey || "Access Key"}&rdquo;
//                             </span>
//                             ? <br className='hidden sm:block' />
//                             This action cannot be undone.
//                         </DialogDescription>
//                     </DialogHeader>

//                     {/* Footer Buttons */}
//                     <DialogFooter className='mt-8 flex flex-col sm:flex-row justify-between gap-3 px-2'>
//                         <Button
//                             type='button'
//                             variant='outline'
//                             onClick={() => onOpenChange(false)}
//                             disabled={isDeleting}
//                             className='cursor-pointer
//                                 flex-1 h-11 sm:h-12 
//                                 rounded-xl text-base font-semibold 
//                                 border-2 hover:bg-gray-50 
//                                 transition-all duration-200
//                             '
//                         >
//                             Cancel
//                         </Button>
//                         <Button
//                             type='button'
//                             onClick={handleDelete}
//                             disabled={isDeleting}
//                             className='cursor-pointer
//                                 flex-1 h-11 sm:h-12 
//                                 rounded-xl text-base font-semibold 
//                                 bg-red-600 hover:bg-red-700 text-white 
//                                 transition-all duration-200
//                             '
//                         >
//                             {isDeleting ? (
//                                 <>
//                                     <Loader2 className='mr-2 h-5 w-5 animate-spin' />
//                                     Deleting...
//                                 </>
//                             ) : (
//                                 <>
//                                     <Trash2 className='mr-2 h-5 w-5' />
//                                     Delete
//                                 </>
//                             )}
//                         </Button>
//                     </DialogFooter>
//                 </DialogContent>
//             </Dialog>
        
//     );
// }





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
import { Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { deleteUserKey } from "@/lib/api";

// ============ TYPE DEFINITIONS ============

interface DeleteAccessKeyProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    accessKey: string | null;
    keyId: string | null; // Added keyId prop
    userId: string; // Added userId prop
    onSuccess: () => void;
}

interface ErrorWithMessage {
    message?: string;
    error?: string;
}

interface ParsedErrorResponse {
    error?: string;
    message?: string;
}

// ============ HELPER FUNCTIONS ============

function isErrorWithMessage(error: unknown): error is ErrorWithMessage {
    return (
        typeof error === "object" &&
        error !== null &&
        ("error" in error || "message" in error)
    );
}

function getErrorMessage(error: unknown): string {
    // Check if it's a standard Error
    if (error instanceof Error) {
        try {
            const parsed = JSON.parse(error.message) as ParsedErrorResponse;
            return (
                parsed?.error ||
                parsed?.message ||
                error.message ||
                "Failed to delete access key"
            );
        } catch {
            return error.message || "Failed to delete access key";
        }
    }

    // Check if it's an object with error/message properties
    if (isErrorWithMessage(error)) {
        return error.error || error.message || "Failed to delete access key";
    }

    // Fallback
    return "Failed to delete access key";
}


function isLastRootKeyError(message: string) {
  return message.toLowerCase().includes("cannot delete the last key");
}




// ============ COMPONENT ============

export default function DeleteAccessKey({
    open,
    onOpenChange,
    accessKey,
    keyId,
    userId,
    onSuccess,
}: DeleteAccessKeyProps) {
    const [isDeleting, setIsDeleting] = useState(false);

    const handleDelete = useCallback(async () => {
        if (!accessKey || !keyId || !userId) return;
        setIsDeleting(true);

        try {
            await deleteUserKey(userId, keyId);
            toast.success(`Access key '${accessKey}' deleted successfully.`);
            onSuccess();
            onOpenChange(false);
        } catch (error) {
             const rawMessage = getErrorMessage(error);

  if (isLastRootKeyError(rawMessage)) {
    toast.error(
      "Cannot delete the last Root key. At least one Root key must remain."
    );

    // ✅ Auto-close modal
    onOpenChange(false);
    return;
  }

  // Default error handling
  toast.error(rawMessage);
        } finally {
            setIsDeleting(false);
        }
    }, [accessKey, keyId, userId, onSuccess, onOpenChange]);

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                className='[&>button]:cursor-pointer
                    sm:max-w-xl w-[92%] 
                    rounded-2xl 
                    px-4 py-6 sm:p-8
                    transition-all duration-300 
                    max-h-[90vh] overflow-y-auto
                '
            >
                {/* Icon */}
                <div className='flex justify-center mb-4 sm:mb-6'>
                    <div className='w-20 h-20 rounded-full bg-gradient-to-br from-red-500 to-pink-600 flex items-center justify-center shadow-lg'>
                        <Trash2 className='w-10 h-10 text-white' />
                    </div>
                </div>

                {/* Header */}
                <DialogHeader>
                    <DialogTitle className='text-center text-xl sm:text-2xl font-semibold text-gray-900'>
                        Delete Access Key
                    </DialogTitle>
                    <DialogDescription className='text-center text-gray-700 mt-3 leading-relaxed text-sm sm:text-base'>
                        Are you sure you want to delete{" "}
                        <span className='font-semibold text-gray-900 break-all'>
                            &ldquo;{accessKey || "Access Key"}&rdquo;
                        </span>
                        ? <br className='hidden sm:block' />
                        This action cannot be undone.
                    </DialogDescription>
                </DialogHeader>

                {/* Footer Buttons */}
                <DialogFooter className='mt-8 flex flex-col sm:flex-row justify-between gap-3 px-2'>
                    <Button
                        type='button'
                        variant='outline'
                        onClick={() => onOpenChange(false)}
                        disabled={isDeleting}
                        className='cursor-pointer
                            flex-1 h-11 sm:h-12 
                            rounded-xl text-base font-semibold 
                            border-2 hover:bg-gray-50 
                            transition-all duration-200
                        '
                    >
                        Cancel
                    </Button>
                    <Button
                        type='button'
                        onClick={handleDelete}
                        disabled={isDeleting}
                        className='cursor-pointer
                            flex-1 h-11 sm:h-12 
                            rounded-xl text-base font-semibold 
                            bg-red-600 hover:bg-red-700 text-white 
                            transition-all duration-200
                        '
                    >
                        {isDeleting ? (
                            <>
                                <Loader2 className='mr-2 h-5 w-5 animate-spin' />
                                Deleting...
                            </>
                        ) : (
                            <>
                                <Trash2 className='mr-2 h-5 w-5' />
                                Delete
                            </>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}