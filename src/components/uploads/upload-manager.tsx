"use client";

import axios, { type AxiosError, type AxiosProgressEvent } from "axios";
import type React from "react";
import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import { uploadDB, type PersistedUpload } from "@/lib/upload-persistence-db";

type FileUploadStatus = "idle" | "uploading" | "paused" | "completed" | "error";

type UploadContextInfo = {
    userId: string;
    region: string;
    bucketName: string;
    prefix?: string;
};

export type ManagedUpload = UploadContextInfo & {
    id: string;
    file: File;
    progress: number;
    status: FileUploadStatus;
    mode?: "single" | "multipart";
    key?: string;
    uploadId?: string;
    error?: string;
    lastUpdated?: number;
};

type UploadPart = {
    partNumber: number;
    url: string;
    expiresAt?: number;
};

type UploadedPart = {
    ETag: string;
    PartNumber: number;
};

export type UploadPlanResponse = {
    mode: "single" | "multipart";
    url?: string;
    urlExpiresAt?: number;
    key: string;
    uploadId?: string;
    parts?: UploadPart[];
    partSize?: number;
    totalParts?: number;
    nextPartNumber?: number;
    completedParts?: UploadedPart[];
    planCreatedAt?: number;
};

type AxiosErrorResponse = {
    message?: string;
    code?: string;
    [key: string]: unknown;
};

const MAX_PART_RETRIES = 3;
const RETRY_BASE_DELAY_MS = 1_000;
const URL_EXPIRY_BUFFER_MS = 2 * 60 * 1000;
const PLAN_EXPIRY_MS = 15 * 60 * 1000;
const UPLOAD_SESSION_WARNING_DAYS = 6;
const UPLOAD_SESSION_MAX_DAYS = 7;

// ============================================================================
// UTILITY FUNCTIONS - User-Friendly Error Messages
// ============================================================================

const isAxiosError = (
    error: unknown
): error is AxiosError<AxiosErrorResponse> => axios.isAxiosError(error);

const getUserFriendlyErrorMessage = (
    error: unknown,
    isOnline?: boolean
): string => {
    if (isAxiosError(error)) {
        const status = error.response?.status;
        const code = error.response?.data?.code;
        const message = error.response?.data?.message;

        // Network errors
        if (!error.response || error.code === "ERR_NETWORK") {
            return "Network connection lost. Please check your internet connection and try again.";
        }

        if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
            return "Upload timed out. Your connection may be slow. Please try again.";
        }

        // Authentication/Authorization errors
        if (status === 401) {
            // If network was unstable, don't blame auth
            if (isOnline === false) {
                return "Network connection was interrupted. Please try again.";
            }

            return "Your session has expired. Please sign in again.";
        }

        if (status === 403) {
            return "You don't have permission to upload to this location. Please check your access rights.";
        }

        // Server errors
        if (status && status >= 500) {
            return "Server is experiencing issues. Please try again in a few moments.";
        }

        // Rate limiting
        if (status === 429) {
            return "Too many upload requests. Please wait a moment and try again.";
        }

        // Custom error codes
        if (code === "INVALID_UPLOAD_ID") {
            return "Upload session expired. Please start a new upload.";
        }

        if (code === "REGION_UNKNOWN") {
            return "The selected storage region is not available. Please contact support.";
        }

        if (code === "FILE_TOO_LARGE") {
            return "File is too large to upload. Please try a smaller file.";
        }

        if (code === "INSUFFICIENT_STORAGE") {
            return "Not enough storage space available. Please free up space and try again.";
        }

        if (code === "BUCKET_DELETING") {
            return "This bucket is currently being deleted. Uploads are temporarily disabled.";
        }

        // Client errors
        if (status === 400) {
            return (
                message ||
                "Invalid upload request. Please try uploading the file again."
            );
        }

        if (status === 404) {
            return "Upload destination not found. Please verify the upload location.";
        }

        // Use server message if available and user-friendly
        if (message && !message.includes("Error") && message.length < 100) {
            return message;
        }
    }

    if (error instanceof Error) {
        // Don't expose technical error messages
        if (error.message.includes("ETag")) {
            return "Upload verification failed. Please try again.";
        }
        if (error.message.includes("abort")) {
            return "Upload was cancelled.";
        }
        if (error.message.toLowerCase().includes("network")) {
            return "Network error occurred. Please check your connection.";
        }
    }

    return "Upload failed. Please try again.";
};

const isCanceledError = (error: unknown): boolean => {
    if (isAxiosError(error)) {
        return error.code === "ERR_CANCELED" || error.name === "CanceledError";
    }
    if (error instanceof Error) {
        return error.name === "CanceledError" || error.message === "canceled";
    }
    return false;
};

const isNetworkError = (error: unknown): boolean => {
    if (isAxiosError(error)) {
        return (
            !error.response ||
            error.code === "ECONNABORTED" ||
            error.code === "ERR_NETWORK" ||
            error.code === "ETIMEDOUT" ||
            error.message.includes("Network Error")
        );
    }
    return false;
};

const getETagFromHeaders = (headers: Record<string, unknown>): string => {
    const etag = (headers as { etag?: unknown }).etag;
    if (typeof etag === "string") return etag;
    throw new Error("ETag not found in response headers");
};

const sleep = (ms: number): Promise<void> =>
    new Promise(resolve => {
        setTimeout(resolve, ms);
    });

const isUrlExpired = (expiresAt?: number): boolean => {
    if (!expiresAt) return true;
    return Date.now() + URL_EXPIRY_BUFFER_MS >= expiresAt;
};

const isPlanExpired = (plan?: UploadPlanResponse): boolean => {
    if (!plan) return true;
    if (!plan.planCreatedAt) return true;
    return Date.now() - plan.planCreatedAt >= PLAN_EXPIRY_MS;
};

const validateUploadContext = (upload: Partial<ManagedUpload>): boolean => {
    return !!(upload.userId && upload.region && upload.bucketName);
};

const getUploadAgeInDays = (lastUpdated?: number): number => {
    if (!lastUpdated) return 0;
    return (Date.now() - lastUpdated) / (1000 * 60 * 60 * 24);
};

const formatUploadAge = (days: number): string => {
    if (days < 1) {
        const hours = Math.floor(days * 24);
        return hours === 1 ? "1 hour" : `${hours} hours`;
    }
    const roundedDays = Math.floor(days);
    return roundedDays === 1 ? "1 day" : `${roundedDays} days`;
};

// ============================================================================
// CONTEXT & HOOKS
// ============================================================================

type UploadManagerValue = {
    uploads: ManagedUpload[];
    incompleteUploadsCount: number;
    isRestoringUploads: boolean;
    isOnline: boolean;
    isSessionActive: boolean;
    addFiles: (args: UploadContextInfo & { files: FileList | File[] }) => void;
    startAll: () => void;
    startUpload: (id: string) => void;
    pauseUpload: (id: string) => void;
    resumeUpload: (id: string) => void;
    cancelUpload: (id: string) => void;
    restoreIncompleteUploads: () => Promise<void>;
    clearCompletedUploads: () => Promise<void>;
    initializeSession: (userId: string) => Promise<void>; // NEW: Initialize session
    endSession: () => Promise<void>;
};

const UploadManagerContext = createContext<UploadManagerValue | undefined>(
    undefined
);

export const useUploadManager = (): UploadManagerValue => {
    const ctx = useContext(UploadManagerContext);
    if (!ctx) {
        throw new Error(
            "useUploadManager must be used within UploadManagerProvider"
        );
    }
    return ctx;
};

// ============================================================================
// MAIN PROVIDER COMPONENT
// ============================================================================

export function UploadManagerProvider({
    children,
}: {
    children: React.ReactNode;
}): JSX.Element {
    const [uploads, setUploads] = useState<ManagedUpload[]>([]);
    const [incompleteUploadsCount, setIncompleteUploadsCount] = useState(0);
    const [isRestoringUploads, setIsRestoringUploads] = useState(false);
    const [isOnline, setIsOnline] = useState(
        typeof navigator !== "undefined" ? navigator.onLine : true
    );
    const [isSessionActive, setIsSessionActive] = useState(false);

    const abortersRef = useRef<Record<string, AbortController>>({});
    const lastPlansRef = useRef<Record<string, UploadPlanResponse>>({});
    const pendingPlansRef = useRef<Record<string, Promise<UploadPlanResponse>>>(
        {}
    );
    const partProgressRef = useRef<Record<string, number>>({});
    const hasCheckedIncompleteRef = useRef(false);
    const currentUserIdRef = useRef<string | null>(null);


    // ============================================================================
    // SESSION MANAGEMENT - NEW
    // ============================================================================

    const initializeSession = useCallback(async (userId: string): Promise<void> => {
        try {
            
            
            // Initialize session in IndexedDB
            await uploadDB.initSession(userId);
            
            currentUserIdRef.current = userId;
            setIsSessionActive(true);
            
            // Auto-restore incomplete uploads for this session
            await restoreIncompleteUploads();
            
           
        } catch (error) {
            console.error("Failed to initialize upload session:", error);
            setIsSessionActive(false);
        }
    }, []);

    const endSession = useCallback(async (): Promise<void> => {
        try {
          
            
            // Abort all active uploads
            Object.entries(abortersRef.current).forEach(([id, controller]) => {
              
                controller.abort();
            });
            abortersRef.current = {};
            
            // Clear all uploads from state
            setUploads([]);
            
            // End session in IndexedDB (cleans up incomplete uploads)
            await uploadDB.endSession();
            
            // Clear refs
            lastPlansRef.current = {};
            pendingPlansRef.current = {};
            partProgressRef.current = {};
            currentUserIdRef.current = null;
            
            setIsSessionActive(false);
            setIncompleteUploadsCount(0);
            hasCheckedIncompleteRef.current = false;
            
           
        } catch (error) {
            console.error("Failed to end upload session:", error);
        }
    }, []);

    // ============================================================================
    // PERSISTENCE HELPERS
    // ============================================================================

    const toPersistedUpload = useCallback(
        (upload: ManagedUpload): PersistedUpload => ({
            id: upload.id,
            fileName: upload.file.name,
            fileSize: upload.file.size,
            fileType: upload.file.type,
            fileLastModified: upload.file.lastModified,
            progress: upload.progress,
            status: upload.status,
            userId: upload.userId,
            region: upload.region,
            bucketName: upload.bucketName,
            prefix: upload.prefix,
            mode: upload.mode,
            key: upload.key,
            uploadId: upload.uploadId,
            error: upload.error,
            createdAt: Date.now(),
            updatedAt: Date.now(),
        }),
        []
    );

    const persistUpload = useCallback(
        async (upload: ManagedUpload): Promise<void> => {
            if (!isSessionActive) {
                console.warn("Cannot persist upload: No active session");
                return;
            }
            
            try {
                await uploadDB.saveUpload(toPersistedUpload(upload));
                await uploadDB.saveFile(upload.id, upload.file);
            } catch (error) {
                console.error("Failed to persist upload:", error);
            }
        },
        [toPersistedUpload, isSessionActive]
    );

    const persistPlan = useCallback(
        async (uploadId: string, plan: UploadPlanResponse): Promise<void> => {
            if (!isSessionActive) {
                console.warn("Cannot persist plan: No active session");
                return;
            }
            
            try {
                await uploadDB.savePlan(uploadId, plan);
            } catch (error) {
                console.error("Failed to persist plan:", error);
            }
        },
        [isSessionActive]
    );

    const updateUploadStatus = useCallback(
        (id: string, updates: Partial<ManagedUpload>): void => {
            setUploads(prev => {
                const updated = prev.map(u =>
                    u.id === id
                        ? { ...u, ...updates, lastUpdated: Date.now() }
                        : u
                );
                const upload = updated.find(u => u.id === id);
                if (upload && isSessionActive) {
                    void persistUpload(upload);
                }
                return updated;
            });
        },
        [persistUpload, isSessionActive]
    );

    // ============================================================================
    // FILE MANAGEMENT
    // ============================================================================

    // const addFiles = useCallback(
    //     (args: UploadContextInfo & { files: FileList | File[] }): void => {
    //         const { userId, region, bucketName, prefix, files } = args;

    //         if (!validateUploadContext({ userId, region, bucketName })) {
    //             throw new Error(
    //                 "Cannot add files: Missing required information (user, region, or storage location)."
    //             );
    //         }

    //         const arr = Array.from(files);
    //         const newUploads: ManagedUpload[] = arr.map(file => ({
    //             id: crypto.randomUUID(),
    //             file,
    //             progress: 0,
    //             status: "idle",
    //             userId,
    //             region,
    //             bucketName,
    //             prefix,
    //             lastUpdated: Date.now(),
    //         }));

    //         setUploads(prev => [...prev, ...newUploads]);

    //         newUploads.forEach(upload => {
    //             void persistUpload(upload);
    //         });
    //     },
    //     [persistUpload]
    // );

    const addFiles = useCallback(
        (args: UploadContextInfo & { files: FileList | File[] }): void => {
            if (!isSessionActive) {
                console.error("Cannot add files: No active session. Please log in.");
                throw new Error("Cannot add files: No active session. Please log in.");
            }

            const { userId, region, bucketName, prefix, files } = args;

            // Verify userId matches current session
            if (currentUserIdRef.current && userId !== currentUserIdRef.current) {
                console.error("User ID mismatch - session may have changed");
                throw new Error("Session mismatch. Please refresh and try again.");
            }

            if (!validateUploadContext({ userId, region, bucketName })) {
                throw new Error(
                    "Cannot add files: Missing required information (user, region, or storage location)."
                );
            }

            const arr = Array.from(files);
            const newUploads: ManagedUpload[] = arr.map(file => ({
                id: crypto.randomUUID(),
                file,
                progress: 0,
                status: "idle",
                userId,
                region,
                bucketName,
                prefix,
                lastUpdated: Date.now(),
            }));

            setUploads(prev => [...prev, ...newUploads]);

            newUploads.forEach(upload => {
                void persistUpload(upload);
            });
        },
        [persistUpload, isSessionActive]
    );

    // ============================================================================
    // PLAN MANAGEMENT WITH RACE CONDITION PREVENTION
    // ============================================================================

    const refreshPlanIfNeeded = useCallback(
        async (
            upload: ManagedUpload,
            currentPlan: UploadPlanResponse | undefined,
            controller: AbortController
        ): Promise<UploadPlanResponse> => {
            // Prevent race conditions
            const existingPromise = pendingPlansRef.current[upload.id];
            if (existingPromise) {
                return existingPromise;
            }

            const refreshPromise = (async () => {
                if (!validateUploadContext(upload)) {
                    throw new Error(
                        "Cannot proceed with upload: Missing required information."
                    );
                }

                const normalizedPrefix =
                    upload.prefix && upload.prefix.length > 0
                        ? upload.prefix.endsWith("/")
                            ? upload.prefix
                            : `${upload.prefix}/`
                        : "";

                const needsRefresh =
                    !currentPlan ||
                    isPlanExpired(currentPlan) ||
                    (currentPlan.mode === "single" &&
                        isUrlExpired(currentPlan.urlExpiresAt)) ||
                    (currentPlan.mode === "multipart" &&
                        currentPlan.parts?.some(p =>
                            isUrlExpired(p.expiresAt)
                        ));

                if (!needsRefresh && currentPlan) {
                    return currentPlan;
                }

                const planUrl = `/api/users/${encodeURIComponent(
                    upload.userId
                )}/regions/${encodeURIComponent(
                    upload.region
                )}/buckets/${encodeURIComponent(
                    upload.bucketName
                )}/objects/upload-plan`;

                const requestBody: Record<string, unknown> = {
                    key:
                        currentPlan?.key ||
                        `${normalizedPrefix}${upload.file.name}`,
                    size: upload.file.size,
                    contentType: upload.file.type || "application/octet-stream",
                    uploadId: currentPlan?.uploadId,
                    partSize: currentPlan?.partSize,
                    totalParts: currentPlan?.totalParts,
                    refreshUrls: true,
                    region: upload.region,
                    bucketName: upload.bucketName,
                };

                try {
                    const planRes = await axios.post<UploadPlanResponse>(
                        planUrl,
                        requestBody,
                        {
                            signal: controller.signal,
                            timeout: 30000,
                        }
                    );

                    const newPlan = planRes.data;
                    newPlan.planCreatedAt = Date.now();

                    if (
                        newPlan.mode === "multipart" &&
                        newPlan.completedParts &&
                        newPlan.totalParts
                    )
                        lastPlansRef.current[upload.id] = newPlan;
                    await persistPlan(upload.id, newPlan);

                    return newPlan;
                } catch (error: unknown) {
                    // Handle expired upload session
                    if (
                        isAxiosError(error) &&
                        error.response?.status === 400 &&
                        error.response?.data?.code === "INVALID_UPLOAD_ID"
                    ) {
                        const ageInDays = getUploadAgeInDays(
                            upload.lastUpdated
                        );
                        const errorMsg =
                            ageInDays > UPLOAD_SESSION_MAX_DAYS
                                ? `Your upload session expired after ${formatUploadAge(ageInDays)}. Please start a new upload.`
                                : "Your upload session has expired. Please start a new upload.";

                        updateUploadStatus(upload.id, {
                            status: "error",
                            error: errorMsg,
                            progress: 0,
                        });

                        await uploadDB.deleteUploadComplete(upload.id);
                        throw new Error(errorMsg);
                    }

                    // Handle region errors
                    if (
                        isAxiosError(error) &&
                        error.response?.status === 400 &&
                        error.response?.data?.code === "REGION_UNKNOWN"
                    ) {
                        const errorMsg =
                            "The selected storage region is not available. Please contact support.";
                        updateUploadStatus(upload.id, {
                            status: "error",
                            error: errorMsg,
                        });
                        throw new Error(errorMsg);
                    }

                    throw error;
                }
            })();

            pendingPlansRef.current[upload.id] = refreshPromise;

            try {
                return await refreshPromise;
            } finally {
                delete pendingPlansRef.current[upload.id];
            }
        },
        [persistPlan, updateUploadStatus]
    );

    // ============================================================================
    // SINGLE FILE UPLOAD
    // ============================================================================

    const uploadSingleFile = useCallback(
        async (
            upload: ManagedUpload,
            plan: UploadPlanResponse,
            controller: AbortController
        ): Promise<void> => {
            const { id, file } = upload;

            const freshPlan = await refreshPlanIfNeeded(
                upload,
                plan,
                controller
            );

            if (!freshPlan.url) {
                throw new Error(
                    "Upload URL is not available. Please try again."
                );
            }

            await axios.put(freshPlan.url, file, {
                headers: {
                    "Content-Type": file.type || "application/octet-stream",
                },
                onUploadProgress: (evt: AxiosProgressEvent) => {
                    const loaded = evt.loaded ?? 0;
                    const total = evt.total ?? file.size;
                    const progress = Math.round((loaded * 100) / total);
                    updateUploadStatus(id, { progress });
                },
                signal: controller.signal,
                timeout: 10 * 60 * 1000, // 10 minutes for large files
            });
        },
        [refreshPlanIfNeeded, updateUploadStatus]
    );

    // ============================================================================
    // MULTIPART UPLOAD ABORT
    // ============================================================================

    const abortMultipartUpload = useCallback(
        async (
            upload: ManagedUpload,
            plan: UploadPlanResponse
        ): Promise<void> => {
            if (plan.mode !== "multipart" || !plan.key || !plan.uploadId) {
                return;
            }

            const abortUrl = `/api/users/${encodeURIComponent(
                upload.userId
            )}/regions/${encodeURIComponent(
                upload.region
            )}/buckets/${encodeURIComponent(
                upload.bucketName
            )}/objects/multipart/abort`;

            try {
                await axios.post(abortUrl, {
                    key: plan.key,
                    uploadId: plan.uploadId,
                });
            } catch (error) {
                console.error("Failed to abort multipart upload:", error);
            }
        },
        []
    );

    // ============================================================================
    // MULTIPART FILE UPLOAD
    // ============================================================================

    const uploadMultipartFile = useCallback(
        async (
            upload: ManagedUpload,
            plan: UploadPlanResponse,
            controller: AbortController
        ): Promise<void> => {
            const { id, file, userId, region, bucketName } = upload;

            const partSize =
                plan.partSize && plan.partSize > 0 ? plan.partSize : undefined;
            if (!partSize) {
                throw new Error(
                    "Upload configuration is invalid. Please try again."
                );
            }

            const currentPlan = await refreshPlanIfNeeded(
                upload,
                plan,
                controller
            );

            const uploadedParts: UploadedPart[] = [
                ...(currentPlan.completedParts ?? []),
            ];

            const highestCompleted =
                uploadedParts.length > 0
                    ? Math.max(...uploadedParts.map(p => p.PartNumber))
                    : 0;

            const startPartNumber =
                currentPlan.nextPartNumber || highestCompleted + 1;

            let totalUploaded = (startPartNumber - 1) * partSize;
            if (totalUploaded > 0) {
                const clamped = Math.min(totalUploaded, file.size);
                const startingProgress = Math.round(
                    (clamped * 100) / file.size
                );
                updateUploadStatus(id, {
                    progress: Math.max(upload.progress, startingProgress),
                });
                totalUploaded = clamped;
            }

            const totalParts =
                currentPlan.totalParts || Math.ceil(file.size / partSize);

            const fetchPartUrl = async (
                partNumber: number
            ): Promise<UploadPart> => {
                const url = `/api/users/${encodeURIComponent(
                    userId
                )}/regions/${encodeURIComponent(region)}/buckets/${encodeURIComponent(
                    bucketName
                )}/objects/multipart/part-url`;

                const res = await axios.post<UploadPart>(
                    url,
                    {
                        key: currentPlan.key,
                        uploadId: currentPlan.uploadId ?? "",
                        partNumber,
                    },
                    {
                        signal: controller.signal,
                        timeout: 30000,
                    }
                );

                return res.data;
            };

            for (
                let partNumber = startPartNumber;
                partNumber <= totalParts;
                partNumber++
            ) {
                if (controller.signal.aborted) break;

                let part = await fetchPartUrl(partNumber);

                const start = (partNumber - 1) * partSize;
                const end = Math.min(start + partSize, file.size);
                const chunk = file.slice(start, end);

                let attempt = 0;
                const partKey = `${id}-${partNumber}`;
                partProgressRef.current[partKey] = 0;

                while (attempt < MAX_PART_RETRIES) {
                    try {
                        const resp = await axios.put(part.url, chunk, {
                            headers: {
                                "Content-Type": "application/octet-stream",
                            },
                            onUploadProgress: evt => {
                                const loaded = evt.loaded ?? 0;

                                // Track bytes, not %
                                partProgressRef.current[partKey] = loaded;

                                const inFlightBytes = Object.values(
                                    partProgressRef.current
                                ).reduce((a, b) => a + b, 0);

                                const cumulativeBytes =
                                    totalUploaded + inFlightBytes;

                                const progress = Math.round(
                                    (cumulativeBytes * 100) / file.size
                                );

                                updateUploadStatus(id, {
                                    progress: Math.min(progress, 100),
                                });
                            },

                            signal: controller.signal,
                            timeout: 15 * 60 * 1000, // 15 minutes per part
                        });

                        const eTag = getETagFromHeaders(
                            resp.headers as Record<string, unknown>
                        );

                        const existingIndex = uploadedParts.findIndex(
                            p => p.PartNumber === partNumber
                        );

                        if (existingIndex >= 0) {
                            uploadedParts[existingIndex] = {
                                ETag: eTag,
                                PartNumber: partNumber,
                            };
                        } else {
                            uploadedParts.push({
                                ETag: eTag,
                                PartNumber: partNumber,
                            });
                        }

                        totalUploaded += chunk.size;
                        delete partProgressRef.current[partKey];

                        const updatedPlan = {
                            ...currentPlan,
                            completedParts: uploadedParts,
                            nextPartNumber: partNumber + 1,
                        };

                        lastPlansRef.current[id] = updatedPlan;
                        await persistPlan(id, updatedPlan);
                        break;
                    } catch (err) {
                        if (isCanceledError(err)) throw err;

                        attempt++;

                        // Better error handling
                        if (isAxiosError(err)) {
                            const status = err.response?.status;

                            // Network errors or server errors - retry
                            if (
                                isNetworkError(err) ||
                                !status ||
                                status >= 500 ||
                                status === 429
                            ) {
                                console.log(
                                    `Retrying upload part ${partNumber}, attempt ${attempt}/${MAX_PART_RETRIES}`
                                );
                            }

                            // URL expired - refresh
                            if (status === 403 || status === 404) {
                                console.log(
                                    `Refreshing expired URL for part ${partNumber}`
                                );
                                part = await fetchPartUrl(partNumber);
                            }

                            // Client errors (except auth) - fail fast
                            if (
                                status &&
                                status >= 400 &&
                                status < 500 &&
                                status !== 403 &&
                                status !== 429
                            ) {
                                throw err;
                            }
                        }

                        if (attempt >= MAX_PART_RETRIES) {
                            throw err;
                        }

                        const delay = RETRY_BASE_DELAY_MS * 2 ** (attempt - 1);
                        await sleep(delay);
                    }
                }
            }

            const completeUrl = `/api/users/${encodeURIComponent(
                userId
            )}/regions/${encodeURIComponent(region)}/buckets/${encodeURIComponent(
                bucketName
            )}/objects/multipart/complete`;

            await axios.post(
                completeUrl,
                {
                    key: currentPlan.key,
                    uploadId: currentPlan.uploadId,
                    parts: uploadedParts,
                },
                {
                    signal: controller.signal,
                    timeout: 60000,
                }
            );
        },
        [persistPlan, refreshPlanIfNeeded, updateUploadStatus]
    );

    // ============================================================================
    // UPLOAD CONTROLS
    // ============================================================================

    const startUpload = useCallback(
        async (id: string): Promise<void> => {
            if (!isOnline) {
                updateUploadStatus(id, {
                    status: "paused",
                    error: "No internet connection. Please reconnect to resume upload.",
                });
                return;
            }

            if (abortersRef.current[id]) return;
            const upload = uploads.find(u => u.id === id);
            if (!upload) return;

            if (!validateUploadContext(upload)) {
                updateUploadStatus(id, {
                    status: "error",
                    error: "Cannot start upload: Missing required information. Please try adding the file again.",
                });
                return;
            }

            const controller = new AbortController();
            abortersRef.current[id] = controller;

            let completedSuccessfully = false;

            try {
                updateUploadStatus(id, {
                    status: "uploading",
                    error: undefined,
                });

                const existingPlan = lastPlansRef.current[id];
                const plan = await refreshPlanIfNeeded(
                    upload,
                    existingPlan,
                    controller
                );

                updateUploadStatus(id, {
                    mode: plan.mode,
                    key: plan.key,
                    uploadId: plan.uploadId,
                });

                if (plan.mode === "single") {
                    await uploadSingleFile(upload, plan, controller);
                } else if (plan.mode === "multipart") {
                    await uploadMultipartFile(upload, plan, controller);
                } else {
                    throw new Error(
                        "Upload mode is not supported. Please try again."
                    );
                }

                updateUploadStatus(id, {
                    progress: 100,
                    status: "completed",
                });

                completedSuccessfully = true;

                setTimeout(() => {
                    setUploads(prev => prev.filter(u => u.id !== id));
                }, 2000);

                await uploadDB.deleteUploadComplete(id);
            } catch (err: unknown) {
                if (!isCanceledError(err)) {
                    const errorMessage = getUserFriendlyErrorMessage(err);
                    updateUploadStatus(id, {
                        status: "error",
                        error: errorMessage,
                    });
                }
            } finally {
                delete abortersRef.current[id];

                if (completedSuccessfully) {
                    delete lastPlansRef.current[id];
                    await uploadDB.deletePlan(id);
                }
            }
        },
        [
            refreshPlanIfNeeded,
            uploadMultipartFile,
            uploadSingleFile,
            updateUploadStatus,
            uploads,
        ]
    );

    const startAll = useCallback((): void => {
        uploads
            .filter(u => u.status === "idle")
            .forEach(u => {
                void startUpload(u.id);
            });
    }, [startUpload, uploads]);

    const pauseUpload = useCallback(
        (id: string): void => {
            const controller = abortersRef.current[id];
            if (controller) {
                controller.abort();
            }

            setUploads(prev =>
                prev.map(upload => {
                    if (upload.id === id && upload.status === "uploading") {
                        const updated = {
                            ...upload,
                            status: "paused" as const,
                        };
                        void persistUpload(updated);
                        return updated;
                    }
                    return upload;
                })
            );
        },
        [persistUpload]
    );

    const resumeUpload = useCallback(
        (id: string): void => {
            if (!isOnline) {
                updateUploadStatus(id, {
                    status: "paused",
                    error: "No internet connection. Please reconnect to resume upload.",
                });
                return;
            }

            const upload = uploads.find(u => u.id === id);
            if (
                !upload ||
                (upload.status !== "paused" &&
                    upload.status !== "error" &&
                    upload.status !== "idle")
            ) {
                return;
            }

            const resetUpload: ManagedUpload = {
                ...upload,
                status: "idle",
                error: undefined,
            };

            setUploads(prev => prev.map(u => (u.id === id ? resetUpload : u)));
            void persistUpload(resetUpload);

            setTimeout(() => {
                void startUpload(id);
            }, 0);
        },
        [persistUpload, startUpload, uploads]
    );

    const cancelUpload = useCallback(
        (id: string): void => {
            const upload = uploads.find(u => u.id === id);
            if (!upload) return;

            const ctl = abortersRef.current[id];
            if (ctl) {
                ctl.abort();
            }
            delete abortersRef.current[id];

            const plan = lastPlansRef.current[id];
            if (plan && plan.mode === "multipart") {
                void abortMultipartUpload(upload, plan);
            }
            delete lastPlansRef.current[id];

            setUploads(prev => prev.filter(u => u.id !== id));

            void uploadDB.deleteUploadComplete(id);
        },
        [abortMultipartUpload, uploads]
    );

    const restoreIncompleteUploads = useCallback(async (): Promise<void> => {
        if (!isSessionActive) {
            console.warn("Cannot restore uploads: No active session");
            return;
        }

        setIsRestoringUploads(true);

        try {
            const incompleteUploads = await uploadDB.getIncompleteUploads();
            const restoredUploads: ManagedUpload[] = [];

            for (const persisted of incompleteUploads) {
                // Verify upload belongs to current user
                if (currentUserIdRef.current && persisted.userId !== currentUserIdRef.current) {
                    console.warn(
                        `Upload ${persisted.id} belongs to different user, skipping`
                    );
                    continue;
                }

                const file = await uploadDB.getFile(persisted.id);
                if (!file) {
                    console.warn(
                        `File not found for upload ${persisted.id}, cleaning up`
                    );
                    await uploadDB.deleteUploadComplete(persisted.id);
                    continue;
                }

                if (!validateUploadContext(persisted)) {
                    console.error(
                        `Cannot restore upload ${persisted.id} - missing required information`
                    );
                    await uploadDB.deleteUploadComplete(persisted.id);
                    continue;
                }

                if (
                    file.name !== persisted.fileName ||
                    file.size !== persisted.fileSize ||
                    file.lastModified !== persisted.fileLastModified
                ) {
                    console.warn(
                        `File has changed for upload ${persisted.id}, cleaning up`
                    );
                    await uploadDB.deleteUploadComplete(persisted.id);
                    continue;
                }

                // Check upload age and set appropriate status/error
                const ageInDays = getUploadAgeInDays(persisted.updatedAt);

                let error: string | undefined = persisted.error;
                let status: FileUploadStatus =
                    persisted.status === "uploading"
                        ? "paused"
                        : persisted.status;

                if (ageInDays > UPLOAD_SESSION_MAX_DAYS) {
                    error = `This upload is ${formatUploadAge(ageInDays)} old. The upload session has expired. Please start a new upload.`;
                    status = "error";
                } else if (ageInDays > UPLOAD_SESSION_WARNING_DAYS) {
                    error = `This upload is ${formatUploadAge(ageInDays)} old. The session may expire soon.`;
                }

                const upload: ManagedUpload = {
                    id: persisted.id,
                    file,
                    progress: persisted.progress,
                    status,
                    userId: persisted.userId,
                    region: persisted.region,
                    bucketName: persisted.bucketName,
                    prefix: persisted.prefix,
                    mode: persisted.mode,
                    key: persisted.key,
                    uploadId: persisted.uploadId,
                    error,
                    lastUpdated: persisted.updatedAt,
                };

                restoredUploads.push(upload);

                // Restore plan if valid
                const plan = await uploadDB.getPlan(persisted.id);
                if (plan) {
                    if (isPlanExpired(plan)) {
                        console.log(
                            `Plan expired for ${persisted.id}, will refresh when resumed`
                        );
                    } else {
                        lastPlansRef.current[persisted.id] = plan;
                    }
                }
            }

            if (restoredUploads.length > 0) {
                setUploads(prev => [...prev, ...restoredUploads]);
            }

            setIncompleteUploadsCount(restoredUploads.length);
        } catch (error) {
            console.error("Failed to restore incomplete uploads:", error);
        } finally {
            setIsRestoringUploads(false);
        }
    }, [isSessionActive]);

    const clearCompletedUploads = useCallback(async (): Promise<void> => {
        if (!isSessionActive) {
            console.warn("Cannot clear uploads: No active session");
            return;
        }
        await uploadDB.clearOldCompletedUploads();
    }, [isSessionActive]);

   

    // ============================================================================
    // NETWORK STATE MANAGEMENT
    // ============================================================================

    useEffect(() => {
        const handleOnline = () => {
            setIsOnline(true);
            // Auto-resume paused uploads when back online
            uploads
                .filter(u => u.status === "paused" && !u.error)
                .forEach(u => {
                    console.log(
                        `Network restored, resuming upload: ${u.file.name}`
                    );
                    resumeUpload(u.id);
                });
        };

        const handleOffline = () => {
            setIsOnline(false);
            // Pause all active uploads
            uploads
                .filter(u => u.status === "uploading")
                .forEach(u => {
                    console.log(`Network lost, pausing upload: ${u.file.name}`);
                    pauseUpload(u.id);
                });
        };

        window.addEventListener("online", handleOnline);
        window.addEventListener("offline", handleOffline);

        return () => {
            window.removeEventListener("online", handleOnline);
            window.removeEventListener("offline", handleOffline);
        };
    }, [uploads, resumeUpload, pauseUpload]);

    // ============================================================================
    // CHECK INCOMPLETE UPLOADS ON MOUNT
    // ============================================================================

    // useEffect(() => {
    //     if (hasCheckedIncompleteRef.current) return;
    //     hasCheckedIncompleteRef.current = true;

    //     const checkIncomplete = async (): Promise<void> => {
    //         try {
    //             const incomplete = await uploadDB.getIncompleteUploads();
    //             setIncompleteUploadsCount(incomplete.length);
    //             await uploadDB.clearOldCompletedUploads();
    //         } catch (error) {
    //             console.error("Failed to check incomplete uploads:", error);
    //         }
    //     };

    //     void checkIncomplete();
    // }, []);

    useEffect(() => {
        // Only check if session is active
        if (!isSessionActive || hasCheckedIncompleteRef.current) return;
        hasCheckedIncompleteRef.current = true;

        const checkIncomplete = async (): Promise<void> => {
            try {
                const incomplete = await uploadDB.getIncompleteUploads();
                setIncompleteUploadsCount(incomplete.length);
                await uploadDB.clearOldCompletedUploads();
            } catch (error) {
                console.error("Failed to check incomplete uploads:", error);
            }
        };

        void checkIncomplete();
    }, [isSessionActive]);

    

    // ============================================================================
    // RESET CHECK FLAG WHEN SESSION ENDS
    // ============================================================================

    useEffect(() => {
        if (!isSessionActive) {
            hasCheckedIncompleteRef.current = false;
        }
    }, [isSessionActive]);


    // ============================================================================
    // DISPATCH UPLOAD STATUS EVENTS
    // ============================================================================

    useEffect(() => {
        if (typeof window === "undefined") return;

        const totalCount = uploads.length;
        const uploadingCount = uploads.filter(
            u => u.status === "uploading"
        ).length;
        const pausedCount = uploads.filter(u => u.status === "paused").length;
        const errorCount = uploads.filter(u => u.status === "error").length;
        const completedCount = uploads.filter(
            u => u.status === "completed"
        ).length;

        window.dispatchEvent(
            new CustomEvent("zata:uploads-status", {
                detail: {
                    totalCount,
                    uploadingCount,
                    pausedCount,
                    errorCount,
                    completedCount,
                    hasActive: uploadingCount > 0,
                },
            })
        );
    }, [uploads]);

    // ============================================================================
    // CLEANUP ON UNMOUNT
    // ============================================================================

    useEffect(() => {
        return () => {
            // Cleanup all abort controllers
            Object.values(abortersRef.current).forEach(ctrl => ctrl.abort());
            abortersRef.current = {};

            // Clear pending promises
            pendingPlansRef.current = {};

            // Clear part progress
            partProgressRef.current = {};
        };
    }, []);

    // ============================================================================
    // CONTEXT VALUE
    // ============================================================================

    const value = useMemo<UploadManagerValue>(
        () => ({
            uploads,
            incompleteUploadsCount,
            isRestoringUploads,
            isOnline,
            isSessionActive,
            addFiles,
            startAll,
            startUpload,
            pauseUpload,
            resumeUpload,
            cancelUpload,
            restoreIncompleteUploads,
            clearCompletedUploads,
            initializeSession,
            endSession,
        }),
        [
            uploads,
            incompleteUploadsCount,
            isRestoringUploads,
            isOnline,
            isSessionActive,
            addFiles,
            cancelUpload,
            clearCompletedUploads,
            pauseUpload,
            restoreIncompleteUploads,
            resumeUpload,
            startAll,
            startUpload,
            initializeSession,
            endSession,
        ]
    );

    return (
        <UploadManagerContext.Provider value={value}>
            {children}
        </UploadManagerContext.Provider>
    );
}
