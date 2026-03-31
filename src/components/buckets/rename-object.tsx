"use client";
import React from "react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Loader2, Edit } from "lucide-react";

const MAX_NAME_LENGTH = 50;

interface RenameObjectDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    originalName: string;
    onConfirm: (newName: string) => void;
    isRenaming: boolean;
}

export const RenameObjectDialog: React.FC<RenameObjectDialogProps> = ({
    open,
    onOpenChange,
    originalName,
    onConfirm,
    isRenaming,
}) => {
    const lastDot = originalName.lastIndexOf(".");
    const baseName =
        lastDot > 0 ? originalName.slice(0, lastDot) : originalName;
    const extension =
        lastDot > 0 ? originalName.slice(lastDot) : "";

    const [name, setName] = React.useState(baseName);

    React.useEffect(() => {
        if (open) setName(baseName);
    }, [open, baseName]);

     const atLimit = name.length >= MAX_NAME_LENGTH;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className='sm:max-w-md [&>button]:cursor-pointer'>
                {/* Icon */}
                <div className='flex justify-center mb-4'>
                    <div className='w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center'>
                        <Edit className='w-8 h-8 text-blue-600' />
                    </div>
                </div>

                {/* Header */}
                <DialogHeader>
                    <DialogTitle className='text-center text-xl font-semibold'>
                        Rename File
                    </DialogTitle>
                    <DialogDescription className='text-center text-base text-gray-600'>
                        Enter a new name for this file.
                    </DialogDescription>
                </DialogHeader>

                {/* Input */}
                <div className=''>
                    <label className='text-base font-medium text-gray-700'>
                        File name
                    </label>

                    <div className='flex items-center mt-2'>
                        <Input
                            value={name}
                            onChange={e => setName(e.target.value)}
                            autoFocus
                            maxLength={MAX_NAME_LENGTH}
                            className='rounded-r-none'
                        />
                        {extension && (
                            <span className='px-3 h-11 flex items-center border border-l-0 border-gray-300 rounded-r-md bg-gray-50 text-sm text-gray-500'>
                                {extension}
                            </span>
                        )}
                    </div>

                     {atLimit && (
                        <p className='text-xs text-red-500 mt-2'>
                            File name cannot exceed {MAX_NAME_LENGTH} characters
                        </p>
                    )}
                </div>

                {/* Footer */}
                <DialogFooter className='mt-6 gap-3'>
                    <Button
                        variant='outline'
                        onClick={() => onOpenChange(false)}
                        disabled={isRenaming}
                        className='flex-1 h-11 rounded-lg border-2 hover:bg-gray-50 font-medium cursor-pointer'
                    >
                        Cancel
                    </Button>

                    <Button
                        onClick={() => {
                            if (!name.trim()) return;
                            onConfirm(`${name}${extension}`);
                        }}
                        disabled={isRenaming || !name.trim()}
                        className='flex-1 h-11 rounded-lg font-medium bg-blue-600 hover:bg-blue-700 text-white cursor-pointer'
                    >
                        {isRenaming ? (
                            <>
                                <Loader2 className='w-4 h-4 mr-2 animate-spin' />
                                Renaming...
                            </>
                        ) : (
                            "Rename"
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
