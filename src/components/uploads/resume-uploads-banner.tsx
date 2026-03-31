"use client";

import { AlertCircle, Upload, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useUploadManager } from "./upload-manager";
import axios from "axios";
import { uploadDB } from "@/lib/upload-persistence-db";
import { useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react"; // NEW: Import useSession

/**
 * Banner that appears when there are incomplete uploads that can be resumed
 * Shows on app load if uploads were interrupted by refresh/crash
 */
export default function ResumeUploadsBanner(): JSX.Element | null {
	const {
		incompleteUploadsCount,
		isRestoringUploads,
		restoreIncompleteUploads,
		isSessionActive, // NEW: Check if upload session is active
		initializeSession, // NEW: Initialize session if needed
	} = useUploadManager();

	const queryClient = useQueryClient();
	const { data: session, status } = useSession(); // NEW: Get auth session

	const [isDismissed, setIsDismissed] = useState(false);
	const [isRestoring, setIsRestoring] = useState(false);
	const [isCancelling, setIsCancelling] = useState(false);

	// NEW: Initialize upload session when component mounts and user is authenticated
	useEffect(() => {
		const initSession = async () => {
			if (status === "authenticated" && session?.userId && !isSessionActive) {
				try {
					await initializeSession(session.userId);
				} catch (error) {
					console.error("[ResumeUploadsBanner] Failed to initialize session:", error);
				}
			}
		};

		void initSession();
	}, [status, session?.userId, isSessionActive, initializeSession]);

	// Reset dismissed state when incomplete count changes
	useEffect(() => {
		if (incompleteUploadsCount > 0) {
			setIsDismissed(false);
		}
	}, [incompleteUploadsCount]);

	const handleRestore = useCallback(async () => {
		// NEW: Ensure session is active before restoring
		if (!isSessionActive) {
			console.error("[ResumeUploadsBanner] Cannot restore: No active upload session");
			return;
		}

		setIsRestoring(true);
		try {
			await restoreIncompleteUploads();
		} catch (error) {
			console.error("Failed to restore uploads:", error);
		} finally {
			setIsRestoring(false);
			setIsDismissed(true);
		}
	}, [restoreIncompleteUploads, isSessionActive]);

	const handleDismiss = useCallback(async () => {
		setIsCancelling(true);
		try {
			// Get incomplete uploads directly from IndexedDB
			const incompleteUploads = await uploadDB.getIncompleteUploads();
			
			// Track unique buckets that need stats refresh
			const affectedBuckets = new Set<string>();
			
			// For each incomplete upload, call the abort API
			for (const persisted of incompleteUploads) {
				try {
					// NEW: Verify upload belongs to current user (security check)
					if (session?.userId && persisted.userId !== session.userId) {
						console.warn(
							`[ResumeUploadsBanner] Skipping upload ${persisted.id} - belongs to different user`
						);
						// Clean up anyway since it's stale
						await uploadDB.deleteUploadComplete(persisted.id);
						continue;
					}

					// Get the stored plan which contains uploadId
					const plan = await uploadDB.getPlan(persisted.id);
					
					if (plan && plan.mode === "multipart" && plan.uploadId && plan.key) {
						const abortUrl = `/api/users/${encodeURIComponent(
							persisted.userId,
						)}/regions/${encodeURIComponent(
							persisted.region,
						)}/buckets/${encodeURIComponent(
							persisted.bucketName,
						)}/objects/multipart/abort`;
						
						await axios.post(abortUrl, {
							key: plan.key,
							uploadId: plan.uploadId,
						});

						// Track this bucket for later invalidation
						affectedBuckets.add(
							JSON.stringify({
								userId: persisted.userId,
								region: persisted.region,
								bucketName: persisted.bucketName,
							})
						);
					}
					
					// Clean up from IndexedDB
					await uploadDB.deleteUploadComplete(persisted.id);
					
				} catch (error) {
					console.error(`Failed to abort upload ${persisted.id}:`, error);
					// Continue with other uploads even if one fails
				}
			}
			
			// 🎯 Invalidate queries ONLY for affected buckets
			affectedBuckets.forEach(bucketKey => {
				const { userId, region, bucketName } = JSON.parse(bucketKey);
				
				queryClient.invalidateQueries({
					queryKey: ["bucket-stats", userId, region, bucketName],
				});

				queryClient.invalidateQueries({
					queryKey: ["bucketObjects", userId, region, bucketName],
					exact: false, 
				});
			});

			if (affectedBuckets.size > 0) {
				queryClient.invalidateQueries({
					queryKey: ["buckets", "list"],
					exact: false, 
				});
			}
			
		} catch (error) {
			console.error("Failed to cancel incomplete uploads:", error);
		} finally {
			setIsCancelling(false);
			setIsDismissed(true);
		}
	}, [queryClient, session?.userId]);

	// NEW: Don't show banner if user is not authenticated or session is not active
	if (
		status !== "authenticated" ||
		!isSessionActive ||
		incompleteUploadsCount === 0 ||
		isDismissed ||
		isRestoringUploads
	) {
		return null;
	}

	return (
		<div className="fixed bottom-4 right-20 z-50 w-80">
			<div className="bg-blue-50 border-2 border-blue-200 rounded-lg shadow-lg p-3">
				<div className="flex items-start gap-2">
					<div className="flex-shrink-0">
						<div className="rounded-full bg-blue-100 p-1.5">
							<Upload className="h-4 w-4 text-blue-600" />
						</div>
					</div>

					<div className="flex-1 min-w-0">
						<div className="flex items-start justify-between gap-2 mb-2">
							<div className="flex-1">
								<h3 className="text-xs font-semibold text-blue-900 mb-0.5">
									Incomplete Uploads Detected
								</h3>
								<p className="text-[11px] text-blue-800 leading-snug">
									You have {incompleteUploadsCount} upload
									{incompleteUploadsCount === 1 ? "" : "s"} that{" "}
									{incompleteUploadsCount === 1 ? "was" : "were"} interrupted.
									Would you like to resume?
								</p>
							</div>

							<Button
								type="button"
								variant="ghost"
								size="sm"
								className="cursor-pointer h-5 w-5 p-0 text-blue-600 hover:text-blue-800 hover:bg-blue-100 flex-shrink-0"
								onClick={handleDismiss}
								aria-label="Dismiss notification"
								disabled={isCancelling || isRestoring}
							>
								<X className="h-3.5 w-3.5" />
							</Button>
						</div>

						<div className="flex items-center gap-2 mb-2">
							<Button
								type="button"
								size="sm"
								onClick={handleRestore}
								disabled={isRestoring || isCancelling || !isSessionActive}
								className="cursor-pointer bg-blue-600 hover:bg-blue-700 text-white text-[11px] h-7 px-2"
							>
								{isRestoring ? (
									<>
										<div className="animate-spin rounded-full h-3 w-3 border-2 border-white border-t-transparent mr-1.5" />
										Restoring...
									</>
								) : (
									<>
										<Upload className="h-3 w-3 mr-1" />
										Resume Uploads
									</>
								)}
							</Button>

							<Button
								type="button"
								variant="outline"
								size="sm"
								onClick={handleDismiss}
								disabled={isRestoring || isCancelling}
								className="cursor-pointer border-blue-300 text-blue-700 hover:bg-blue-50 text-[11px] h-7 px-2"
							>
								{isCancelling ? (
									<>
										<div className="animate-spin rounded-full h-3 w-3 border-2 border-blue-600 border-t-transparent mr-1.5" />
										Cancelling...
									</>
								) : (
									<>Not Now</>
								)}
							</Button>
						</div>

						<div className="flex items-start gap-1.5 text-[10px] text-blue-700 bg-blue-100 rounded p-2 leading-snug">
							<AlertCircle className="h-3 w-3 flex-shrink-0 mt-0.5" />
							<p>
								Your files are stored locally and will resume from where they
								left off. Clicking &quot;Not Now&quot; will cancel and clean up all
								incomplete uploads.
							</p>
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}