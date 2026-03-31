"use client";

import { useEffect, useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";

type Props = {
    url: string;
    filename: string;
    mimeType?: string;
    height?: number | string;
};

export default function VideoPreview({
    url,
    filename,
    mimeType,
    height = 360,
}: Props) {
    const [error, setError] = useState<string | null>(null);
    const videoRef = useRef<HTMLVideoElement | null>(null);

    const guessed = mimeType ?? (
        (filename.endsWith(".mp4") && "video/mp4") ||
        (filename.endsWith(".webm") && "video/webm") ||
        (filename.endsWith(".mov") && "video/quicktime") ||
        (filename.endsWith(".mkv") && "video/x-matroska") ||
        "video/mp4"
    );

    useEffect(() => {
        setError(null);

        // Reset the underlying video element when source changes
        if (videoRef.current) {
            try {
                videoRef.current.pause();
                videoRef.current.removeAttribute("src");
                while (videoRef.current.firstChild) {
                    videoRef.current.removeChild(videoRef.current.firstChild);
                }
                const source = document.createElement("source");
                source.src = url;
                source.type = guessed;
                videoRef.current.appendChild(source);
                videoRef.current.load();
            } catch {
                // Ignore DOM errors; fallback to default behaviour
            }
        }

        const v = document.createElement("video");
        const support = v.canPlayType(guessed);

        if (!support) {
            setError("This video format is not supported by your browser.");
        }
    }, [url, guessed]);

    const handleError = () => {
        if (!error) {
            setError(
                "Unable to play this video. It may be encoded with an unsupported codec."
            );
        }
    };

    if (error) {
        return (
            <div className="p-4 text-center text-red-600 space-y-3">
                <p>{error}</p>

                <Button
                    className="mt-2"
                    variant="outline"
                    onClick={() => window.open(url, "_blank")}
                >
                    <Download className="h-4 w-4 mr-2" />
                    Download & Play Locally
                </Button>
            </div>
        );
    }

    return (
        <video
            ref={videoRef}
            controls
            preload="metadata"
            playsInline
            disablePictureInPicture
            controlsList="nodownload noplaybackrate noremoteplayback"
            className="w-full"
            style={{ maxHeight: height }}
            onError={handleError}
        >
            <source src={url} type={guessed} />
        </video>
    );
}
