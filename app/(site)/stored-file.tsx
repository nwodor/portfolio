"use client";

import { useEffect, useState } from "react";
import type { StoredFile } from "../blog-data";
import { safeMediaUrl } from "../safe-url";
import { readPrivateFile } from "./upload-file";

function storagePath(value: string | null | undefined) {
  const trimmed = value?.trim() ?? "";
  return trimmed.startsWith("storage:") ? trimmed.slice("storage:".length) : "";
}

export function useResolvedMediaUrl(value?: string) {
  const direct = safeMediaUrl(value);
  const path = storagePath(value);
  const [objectUrl, setObjectUrl] = useState<string | undefined>();

  useEffect(() => {
    if (direct || !path) return;

    let cancelled = false;
    let created = "";
    void readPrivateFile(path)
      .then((url) => {
        if (cancelled) {
          URL.revokeObjectURL(url);
          return;
        }
        created = url;
        setObjectUrl(url);
      })
      .catch(() => {
        if (!cancelled) setObjectUrl(undefined);
      });

    return () => {
      cancelled = true;
      if (created) URL.revokeObjectURL(created);
    };
  }, [direct, path]);

  if (direct) return direct;
  if (!path) return undefined;
  return objectUrl;
}

export function StoredFileAnchor({ file }: { file: StoredFile }) {
  const href = useResolvedMediaUrl(file.url);
  if (!href) return <span>{file.name}</span>;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {file.name}
    </a>
  );
}

export function StoredFileImage({
  file,
  className,
}: {
  file: StoredFile;
  className?: string;
}) {
  const src = useResolvedMediaUrl(file.url);
  if (!src) return null;
  // SVG and private object URLs do not render through next/image.
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={className} src={src} alt={file.name} />;
}
