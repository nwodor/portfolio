import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { certificateDirectory } from "../certificate-files";

const contentTypes: Record<string, string> = {
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".svg": "image/svg+xml",
};

export async function GET(request: Request) {
  const name = new URL(request.url).searchParams.get("name") ?? "";
  const safeName = path.basename(name);
  if (!safeName || safeName !== name || safeName.startsWith(".") || /[\u0000-\u001f\u007f]/.test(safeName)) {
    return new NextResponse("Not found", { status: 404 });
  }

  const root = path.resolve(certificateDirectory());
  const filePath = path.resolve(root, safeName);
  if (!filePath.startsWith(`${root}${path.sep}`)) {
    return new NextResponse("Not found", { status: 404 });
  }

  try {
    const extension = path.extname(safeName).toLowerCase();
    const contentType = contentTypes[extension];
    if (!contentType) return new NextResponse("Not found", { status: 404 });

    const bytes = await readFile(filePath);
    const downloadName = safeName.replace(/[^A-Za-z0-9._ -]/g, "_");
    return new NextResponse(bytes, {
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `inline; filename="${downloadName}"`,
        "Content-Security-Policy": "default-src 'none'; sandbox",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
