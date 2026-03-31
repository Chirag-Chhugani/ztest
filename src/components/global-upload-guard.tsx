"use client";

import { useEffect, useState } from "react";

type UploadStatusDetail = {
	hasActive?: boolean;
	totalCount?: number;
	uploadingCount?: number;
};

export default function GlobalUploadGuard(): JSX.Element | null {
	const [hasActiveUploads, setHasActiveUploads] = useState(false);

	useEffect(() => {
		if (typeof window === "undefined") return undefined;

		const handler = (event: Event): void => {
			const custom = event as CustomEvent<UploadStatusDetail>;
			if (custom.detail && typeof custom.detail.hasActive === "boolean") {
				setHasActiveUploads(custom.detail.hasActive);
			}
		};

		window.addEventListener(
			"zata:uploads-status",
			handler as unknown as EventListener,
		);

		return () => {
			window.removeEventListener(
				"zata:uploads-status",
				handler as unknown as EventListener,
			);
		};
	}, []);

	useEffect(() => {
		if (typeof window === "undefined") return undefined;
		if (!hasActiveUploads) return undefined;

		const beforeUnload = (event: BeforeUnloadEvent): void => {
			event.preventDefault();
			// eslint-disable-next-line no-param-reassign
			event.returnValue = "You have active uploads. Are you sure you want to leave?";
		};

		window.addEventListener("beforeunload", beforeUnload);

		return () => {
			window.removeEventListener("beforeunload", beforeUnload);
		};
	}, [hasActiveUploads]);

	return null;
}
