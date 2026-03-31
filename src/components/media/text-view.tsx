"use client";

import { useTextPreview } from "@/hooks/use-text-preview";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type Props = {
  href: string;
  maxBytes?: number;
  className?: string;
};

export default function TextView({ href, maxBytes = 1_048_576, className }: Props) {
  const { data, isLoading, error, refetch } = useTextPreview(href, { maxBytes, enabled: Boolean(href) });

  if (isLoading) {
    return (
      <div className={cn("w-full h-[360px] overflow-auto p-3", className)}>
        <Skeleton className="h-4 w-3/4 mb-2" />
        <Skeleton className="h-4 w-2/3 mb-2" />
        <Skeleton className="h-4 w-1/2" />
      </div>
    );
  }

  if (error) {
    return (
      <div className={cn("w-full h-[360px] overflow-auto p-4 text-sm", className)}>
        <div className="text-red-600 mb-2">{error.message}</div>
        <Button variant="outline" size="sm" onClick={() => refetch()}>Retry</Button>
      </div>
    );
  }

  const text = data?.text ?? "";
  return (
    <div className={cn("w-full h-[360px] overflow-auto", className)}>
      <pre className="text-xs leading-5 p-3 whitespace-pre-wrap break-words font-mono bg-white">
        {text}
      </pre>
      {data?.truncated && (
        <div className="px-3 pb-3 text-[11px] text-muted-foreground">Preview truncated to {Math.round(maxBytes/1024)} KB</div>
      )}
    </div>
  );
}

