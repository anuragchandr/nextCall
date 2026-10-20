import { mkdir, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

const UPLOAD_DIR = path.join(process.cwd(), "storage", "uploads");

export async function savePdf(
  buffer: Buffer,
  originalName: string
) {
  await mkdir(UPLOAD_DIR, { recursive: true });

  const filename = `${randomUUID()}.pdf`;
  const absolutePath = path.join(UPLOAD_DIR, filename);

  await writeFile(absolutePath, buffer, { flag: "wx" });

  return {
    storagePath: path.join("storage", "uploads", filename),
    originalName: path.basename(originalName).slice(0, 255),
    mimeType: "application/pdf",
    sizeBytes: buffer.length,
    uploadedAt: new Date(),
  };
}

export async function deleteStoredFile(storagePath: string) {
  if (!storagePath) return;

  const expectedDirectory = path.resolve(UPLOAD_DIR);
  const absolutePath = path.resolve(process.cwd(), storagePath);

  // Only allow deletion of files inside our upload directory.
  if (!absolutePath.startsWith(expectedDirectory + path.sep)) {
    throw new Error("Invalid storage path.");
  }

  await unlink(absolutePath).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== "ENOENT") throw error;
  });
}