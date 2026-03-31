
/**
 * IndexedDB Persistence Layer for Upload Manager
 * Handles persistent storage of upload state across page refreshes
 */

const DB_NAME = "UploadManagerDB";
const DB_VERSION = 2; // Increment version for schema change
const UPLOADS_STORE = "uploads";
const PLANS_STORE = "uploadPlans";
const FILES_STORE = "uploadFiles";
const SESSION_STORE = "session"; // New store for session tracking

export type PersistedUpload = {
	id: string;
	fileName: string;
	fileSize: number;
	fileType: string;
	fileLastModified: number;
	progress: number;
	status: "idle" | "uploading" | "paused" | "completed" | "error";
	userId: string;
	region: string;
	bucketName: string;
	prefix?: string;
	mode?: "single" | "multipart";
	key?: string;
	uploadId?: string;
	error?: string;
	createdAt: number;
	updatedAt: number;
	sessionId?: string; // Track which session this upload belongs to
};

export type PersistedPlan = {
	uploadId: string;
	plan: {
		mode: "single" | "multipart";
		url?: string;
		key: string;
		uploadId?: string;
		parts?: Array<{ partNumber: number; url: string }>;
		partSize?: number;
		totalParts?: number;
		nextPartNumber?: number;
		completedParts?: Array<{ ETag: string; PartNumber: number }>;
	};
	updatedAt: number;
};

export type PersistedFile = {
	uploadId: string;
	file: File;
	updatedAt: number;
};

export type SessionInfo = {
	id: string;
	userId: string;
	createdAt: number;
	lastActive: number;
};

class UploadPersistenceDB {
	private db: IDBDatabase | null = null;
	private initPromise: Promise<void> | null = null;
	private currentSessionId: string | null = null;

	/**
	 * Initialize the IndexedDB database
	 */
	async init(): Promise<void> {
		if (this.db) return;
		if (this.initPromise) return this.initPromise;

		this.initPromise = new Promise((resolve, reject) => {
			const request = indexedDB.open(DB_NAME, DB_VERSION);

			request.onerror = () => {
				reject(new Error("Failed to open IndexedDB"));
			};

			request.onsuccess = () => {
				this.db = request.result;
				resolve();
			};

			request.onupgradeneeded = (event) => {
				const db = (event.target as IDBOpenDBRequest).result;

				// Create uploads store
				if (!db.objectStoreNames.contains(UPLOADS_STORE)) {
					const uploadsStore = db.createObjectStore(UPLOADS_STORE, {
						keyPath: "id",
					});
					uploadsStore.createIndex("status", "status", { unique: false });
					uploadsStore.createIndex("userId", "userId", { unique: false });
					uploadsStore.createIndex("createdAt", "createdAt", { unique: false });
					uploadsStore.createIndex("sessionId", "sessionId", { unique: false });
				} else {
					// Add sessionId index to existing store if upgrading
					const transaction = (event.target as IDBOpenDBRequest).transaction;
					const uploadsStore = transaction?.objectStore(UPLOADS_STORE);
					if (uploadsStore && !uploadsStore.indexNames.contains("sessionId")) {
						uploadsStore.createIndex("sessionId", "sessionId", { unique: false });
					}
				}

				// Create plans store
				if (!db.objectStoreNames.contains(PLANS_STORE)) {
					db.createObjectStore(PLANS_STORE, { keyPath: "uploadId" });
				}

				// Create files store
				if (!db.objectStoreNames.contains(FILES_STORE)) {
					db.createObjectStore(FILES_STORE, { keyPath: "uploadId" });
				}

				// Create session store
				if (!db.objectStoreNames.contains(SESSION_STORE)) {
					db.createObjectStore(SESSION_STORE, { keyPath: "id" });
				}
			};
		});

		return this.initPromise;
	}

	/**
	 * Ensure database is initialized before operations
	 */
	private async ensureDB(): Promise<IDBDatabase> {
		await this.init();
		if (!this.db) {
			throw new Error("Database not initialized");
		}
		return this.db;
	}

	/**
	 * Initialize or restore session
	 */
	async initSession(userId: string): Promise<string> {
		const db = await this.ensureDB();
		
		// Check if there's an existing active session for this user
		const existingSession = await this.getActiveSession(userId);
		
		if (existingSession) {
			// Update last active time
			this.currentSessionId = existingSession.id;
			await this.updateSessionActivity(existingSession.id);
			return existingSession.id;
		}

		// Create new session
		const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
		this.currentSessionId = sessionId;

		// Clean up old sessions and their uploads
		await this.cleanupOldSessions(userId);

		// Save new session
		return new Promise((resolve, reject) => {
			const transaction = db.transaction([SESSION_STORE], "readwrite");
			const store = transaction.objectStore(SESSION_STORE);
			const request = store.put({
				id: sessionId,
				userId,
				createdAt: Date.now(),
				lastActive: Date.now(),
			});

			request.onsuccess = () => resolve(sessionId);
			request.onerror = () => reject(request.error);
		});
	}

	/**
	 * Get active session for a user
	 */
	private async getActiveSession(userId: string): Promise<SessionInfo | null> {
		const db = await this.ensureDB();
		return new Promise((resolve, reject) => {
			const transaction = db.transaction([SESSION_STORE], "readonly");
			const store = transaction.objectStore(SESSION_STORE);
			const request = store.getAll();

			request.onsuccess = () => {
				const sessions = (request.result || []) as SessionInfo[];
				const userSessions = sessions.filter(s => s.userId === userId);
				
				if (userSessions.length === 0) {
					resolve(null);
					return;
				}

				// Return the most recent session
				const mostRecent = userSessions.sort((a, b) => b.lastActive - a.lastActive)[0];
				
				// Check if session is still valid (within 24 hours)
				const isValid = Date.now() - mostRecent.lastActive < 24 * 60 * 60 * 1000;
				resolve(isValid ? mostRecent : null);
			};
			request.onerror = () => reject(request.error);
		});
	}

	/**
	 * Update session last active time
	 */
	private async updateSessionActivity(sessionId: string): Promise<void> {
		const db = await this.ensureDB();
		return new Promise((resolve, reject) => {
			const transaction = db.transaction([SESSION_STORE], "readwrite");
			const store = transaction.objectStore(SESSION_STORE);
			const getRequest = store.get(sessionId);

			getRequest.onsuccess = () => {
				const session = getRequest.result as SessionInfo;
				if (session) {
					session.lastActive = Date.now();
					const putRequest = store.put(session);
					putRequest.onsuccess = () => resolve();
					putRequest.onerror = () => reject(putRequest.error);
				} else {
					resolve();
				}
			};
			getRequest.onerror = () => reject(getRequest.error);
		});
	}

	/**
	 * Clean up old sessions and their associated uploads
	 */
	private async cleanupOldSessions(currentUserId: string): Promise<void> {
		const db = await this.ensureDB();
		const cutoffTime = Date.now() - 24 * 60 * 60 * 1000; // 24 hours

		return new Promise((resolve, reject) => {
			const transaction = db.transaction([SESSION_STORE, UPLOADS_STORE, PLANS_STORE, FILES_STORE], "readwrite");
			const sessionStore = transaction.objectStore(SESSION_STORE);
			const uploadsStore = transaction.objectStore(UPLOADS_STORE);
			
			const request = sessionStore.getAll();

			request.onsuccess = async () => {
				const sessions = (request.result || []) as SessionInfo[];
				const oldSessions = sessions.filter(
					s => s.userId === currentUserId && s.lastActive < cutoffTime
				);

				// Delete old sessions and their uploads
				for (const session of oldSessions) {
					sessionStore.delete(session.id);
					
					// Delete uploads from this session
					const uploadsRequest = uploadsStore.index("sessionId").getAll(session.id);
					uploadsRequest.onsuccess = () => {
						const uploads = uploadsRequest.result || [];
						uploads.forEach(upload => {
							void this.deleteUploadComplete(upload.id);
						});
					};
				}

				resolve();
			};
			request.onerror = () => reject(request.error);
		});
	}

	/**
	 * End current session (call on logout)
	 */
	async endSession(): Promise<void> {
		if (!this.currentSessionId) return;

		// Optionally: Clean up incomplete uploads from this session
		await this.cleanupSessionUploads(this.currentSessionId);
		
		this.currentSessionId = null;
	}

	/**
	 * Clean up uploads from a specific session
	 */
	private async cleanupSessionUploads(sessionId: string): Promise<void> {
		const db = await this.ensureDB();
		return new Promise((resolve, reject) => {
			const transaction = db.transaction([UPLOADS_STORE], "readonly");
			const store = transaction.objectStore(UPLOADS_STORE);
			const index = store.index("sessionId");
			const request = index.getAll(sessionId);

			request.onsuccess = async () => {
				const uploads = request.result || [];
				// Only delete incomplete uploads
				const incompleteUploads = uploads.filter(
					u => u.status !== "completed"
				);

				for (const upload of incompleteUploads) {
					await this.deleteUploadComplete(upload.id);
				}

				resolve();
			};
			request.onerror = () => reject(request.error);
		});
	}

	/**
	 * Save or update an upload
	 */
	async saveUpload(upload: PersistedUpload): Promise<void> {
		const db = await this.ensureDB();
		
		// Attach current session ID if not present
		const uploadWithSession = {
			...upload,
			sessionId: upload.sessionId || this.currentSessionId,
			updatedAt: Date.now(),
		};

		return new Promise((resolve, reject) => {
			const transaction = db.transaction([UPLOADS_STORE], "readwrite");
			const store = transaction.objectStore(UPLOADS_STORE);
			const request = store.put(uploadWithSession);

			request.onsuccess = () => resolve();
			request.onerror = () => reject(request.error);
		});
	}

	/**
	 * Get a single upload by ID
	 */
	async getUpload(id: string): Promise<PersistedUpload | null> {
		const db = await this.ensureDB();
		return new Promise((resolve, reject) => {
			const transaction = db.transaction([UPLOADS_STORE], "readonly");
			const store = transaction.objectStore(UPLOADS_STORE);
			const request = store.get(id);

			request.onsuccess = () => {
				const upload = request.result as PersistedUpload | undefined;
				// Only return if it belongs to current session
				if (upload && upload.sessionId === this.currentSessionId) {
					resolve(upload);
				} else {
					resolve(null);
				}
			};
			request.onerror = () => reject(request.error);
		});
	}

	/**
	 * Get all uploads for current session
	 */
	async getAllUploads(): Promise<PersistedUpload[]> {
		const db = await this.ensureDB();
		return new Promise((resolve, reject) => {
			const transaction = db.transaction([UPLOADS_STORE], "readonly");
			const store = transaction.objectStore(UPLOADS_STORE);
			
			if (this.currentSessionId) {
				const index = store.index("sessionId");
				const request = index.getAll(this.currentSessionId);
				request.onsuccess = () => resolve(request.result || []);
				request.onerror = () => reject(request.error);
			} else {
				// No active session, return empty array
				resolve([]);
			}
		});
	}

	/**
	 * Get incomplete uploads (not completed, for resume on startup)
	 */
	async getIncompleteUploads(): Promise<PersistedUpload[]> {
		const all = await this.getAllUploads();
		return all.filter(
			(u) => u.status !== "completed" && u.status !== "error",
		);
	}

	/**
	 * Delete an upload
	 */
	async deleteUpload(id: string): Promise<void> {
		const db = await this.ensureDB();
		return new Promise((resolve, reject) => {
			const transaction = db.transaction([UPLOADS_STORE], "readwrite");
			const store = transaction.objectStore(UPLOADS_STORE);
			const request = store.delete(id);

			request.onsuccess = () => resolve();
			request.onerror = () => reject(request.error);
		});
	}

	/**
	 * Save an upload plan
	 */
	async savePlan(uploadId: string, plan: PersistedPlan["plan"]): Promise<void> {
		const db = await this.ensureDB();
		return new Promise((resolve, reject) => {
			const transaction = db.transaction([PLANS_STORE], "readwrite");
			const store = transaction.objectStore(PLANS_STORE);
			const request = store.put({
				uploadId,
				plan,
				updatedAt: Date.now(),
			});

			request.onsuccess = () => resolve();
			request.onerror = () => reject(request.error);
		});
	}

	/**
	 * Get an upload plan
	 */
	async getPlan(uploadId: string): Promise<PersistedPlan["plan"] | null> {
		const db = await this.ensureDB();
		return new Promise((resolve, reject) => {
			const transaction = db.transaction([PLANS_STORE], "readonly");
			const store = transaction.objectStore(PLANS_STORE);
			const request = store.get(uploadId);

			request.onsuccess = () => {
				const result = request.result as PersistedPlan | undefined;
				resolve(result?.plan || null);
			};
			request.onerror = () => reject(request.error);
		});
	}

	/**
	 * Delete an upload plan
	 */
	async deletePlan(uploadId: string): Promise<void> {
		const db = await this.ensureDB();
		return new Promise((resolve, reject) => {
			const transaction = db.transaction([PLANS_STORE], "readwrite");
			const store = transaction.objectStore(PLANS_STORE);
			const request = store.delete(uploadId);

			request.onsuccess = () => resolve();
			request.onerror = () => reject(request.error);
		});
	}

	/**
	 * Save a file object
	 */
	async saveFile(uploadId: string, file: File): Promise<void> {
		const db = await this.ensureDB();
		return new Promise((resolve, reject) => {
			const transaction = db.transaction([FILES_STORE], "readwrite");
			const store = transaction.objectStore(FILES_STORE);
			const request = store.put({
				uploadId,
				file,
				updatedAt: Date.now(),
			});

			request.onsuccess = () => resolve();
			request.onerror = () => reject(request.error);
		});
	}

	/**
	 * Get a file object
	 */
	async getFile(uploadId: string): Promise<File | null> {
		const db = await this.ensureDB();
		return new Promise((resolve, reject) => {
			const transaction = db.transaction([FILES_STORE], "readonly");
			const store = transaction.objectStore(FILES_STORE);
			const request = store.get(uploadId);

			request.onsuccess = () => {
				const result = request.result as PersistedFile | undefined;
				resolve(result?.file || null);
			};
			request.onerror = () => reject(request.error);
		});
	}

	/**
	 * Delete a file object
	 */
	async deleteFile(uploadId: string): Promise<void> {
		const db = await this.ensureDB();
		return new Promise((resolve, reject) => {
			const transaction = db.transaction([FILES_STORE], "readwrite");
			const store = transaction.objectStore(FILES_STORE);
			const request = store.delete(uploadId);

			request.onsuccess = () => resolve();
			request.onerror = () => reject(request.error);
		});
	}

	/**
	 * Delete all data for an upload (upload + plan + file)
	 */
	async deleteUploadComplete(id: string): Promise<void> {
		await Promise.all([
			this.deleteUpload(id),
			this.deletePlan(id),
			this.deleteFile(id),
		]);
	}

	/**
	 * Clear completed uploads older than specified time
	 */
	async clearOldCompletedUploads(olderThanMs: number = 24 * 60 * 60 * 1000): Promise<number> {
		const db = await this.ensureDB();
		const cutoffTime = Date.now() - olderThanMs;

		return new Promise((resolve, reject) => {
			const transaction = db.transaction([UPLOADS_STORE], "readwrite");
			const store = transaction.objectStore(UPLOADS_STORE);
			const request = store.getAll();

			request.onsuccess = () => {
				const all = request.result || [];
				const toDelete = all.filter(
					(u) =>
						u.status === "completed" &&
						u.updatedAt < cutoffTime,
				);

				let deletedCount = 0;
				toDelete.forEach((upload) => {
					void this.deleteUploadComplete(upload.id).then(() => {
						deletedCount++;
					});
				});

				resolve(deletedCount);
			};
			request.onerror = () => reject(request.error);
		});
	}

	/**
	 * Clear all data (useful for testing or reset)
	 */
	async clearAll(): Promise<void> {
		const db = await this.ensureDB();
		return new Promise((resolve, reject) => {
			const transaction = db.transaction(
				[UPLOADS_STORE, PLANS_STORE, FILES_STORE, SESSION_STORE],
				"readwrite",
			);

			transaction.oncomplete = () => resolve();
			transaction.onerror = () => reject(transaction.error);

			transaction.objectStore(UPLOADS_STORE).clear();
			transaction.objectStore(PLANS_STORE).clear();
			transaction.objectStore(FILES_STORE).clear();
			transaction.objectStore(SESSION_STORE).clear();
		});
	}

	/**
	 * Close the database connection
	 */
	close(): void {
		if (this.db) {
			this.db.close();
			this.db = null;
			this.initPromise = null;
		}
	}

	/**
	 * Get database statistics
	 */
	async getStats(): Promise<{
		totalUploads: number;
		incompleteUploads: number;
		completedUploads: number;
		failedUploads: number;
		totalPlans: number;
		totalFiles: number;
	}> {
		const db = await this.ensureDB();
		
		return new Promise((resolve, reject) => {
			const transaction = db.transaction(
				[UPLOADS_STORE, PLANS_STORE, FILES_STORE],
				"readonly",
			);

			const uploadsRequest = transaction.objectStore(UPLOADS_STORE).getAll();
			const plansRequest = transaction.objectStore(PLANS_STORE).count();
			const filesRequest = transaction.objectStore(FILES_STORE).count();

			transaction.oncomplete = () => {
				const uploads = uploadsRequest.result || [];
				// Filter to current session only
				const sessionUploads = this.currentSessionId 
					? uploads.filter(u => u.sessionId === this.currentSessionId)
					: uploads;

				resolve({
					totalUploads: sessionUploads.length,
					incompleteUploads: sessionUploads.filter((u) => 
						u.status !== "completed" && u.status !== "error"
					).length,
					completedUploads: sessionUploads.filter((u) => u.status === "completed").length,
					failedUploads: sessionUploads.filter((u) => u.status === "error").length,
					totalPlans: plansRequest.result,
					totalFiles: filesRequest.result,
				});
			};

			transaction.onerror = () => reject(transaction.error);
		});
	}
}

// Export singleton instance
export const uploadDB = new UploadPersistenceDB();

// Initialize on module load
if (typeof window !== "undefined") {
	uploadDB.init().catch((error) => {
		console.error("Failed to initialize upload database:", error);
	});
}