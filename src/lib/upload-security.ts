import { NextResponse } from "next/server";
import JSZip from "jszip";

type UploadProfile =
  | "pdf"
  | "image"
  | "word"
  | "spreadsheet"
  | "presentation";

type ReadUploadResult =
  | { success: true; buffer: Buffer }
  | { success: false; response: NextResponse };

const PDF_HEADER_SCAN_BYTES = 1024;
const OLE_SIGNATURE = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function invalidContentResponse() {
  return NextResponse.json({ error: "Invalid file content." }, { status: 400 });
}

function getExtension(fileName: string) {
  const lastDot = fileName.lastIndexOf(".");
  return lastDot >= 0 ? fileName.slice(lastDot).toLowerCase() : "";
}

function startsWith(buffer: Buffer, signature: readonly number[]) {
  return signature.every((byte, index) => buffer[index] === byte);
}

function isPdf(buffer: Buffer) {
  const scanLength = Math.min(buffer.length, PDF_HEADER_SCAN_BYTES);
  return buffer.subarray(0, scanLength).includes(Buffer.from("%PDF-"));
}

function isJpeg(buffer: Buffer) {
  return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
}

function isPng(buffer: Buffer) {
  return buffer.length >= PNG_SIGNATURE.length && startsWith(buffer, PNG_SIGNATURE);
}

function isOleDocument(buffer: Buffer) {
  return buffer.length >= OLE_SIGNATURE.length && startsWith(buffer, OLE_SIGNATURE);
}

function isPlainText(buffer: Buffer) {
  if (buffer.length === 0 || buffer.includes(0)) {
    return false;
  }

  try {
    new TextDecoder("utf-8", { fatal: true }).decode(buffer);
    return true;
  } catch {
    return false;
  }
}

async function zipContains(buffer: Buffer, requiredEntry: string) {
  try {
    const zip = await JSZip.loadAsync(buffer, { checkCRC32: false });
    return Boolean(zip.file(requiredEntry));
  } catch {
    return false;
  }
}

async function matchesOfficeContent(fileName: string, buffer: Buffer, profile: UploadProfile) {
  const extension = getExtension(fileName);

  if (extension === ".doc") {
    return profile === "word" && isOleDocument(buffer);
  }
  if (extension === ".ppt") {
    return profile === "presentation" && isOleDocument(buffer);
  }
  if (extension === ".xls") {
    return profile === "spreadsheet" && isOleDocument(buffer);
  }
  if (extension === ".csv") {
    return profile === "spreadsheet" && isPlainText(buffer);
  }
  if (extension === ".docx") {
    return profile === "word" && zipContains(buffer, "word/document.xml");
  }
  if (extension === ".pptx") {
    return profile === "presentation" && zipContains(buffer, "ppt/presentation.xml");
  }
  if (extension === ".xlsx") {
    return profile === "spreadsheet" && zipContains(buffer, "xl/workbook.xml");
  }

  return false;
}

async function matchesProfile(file: File, buffer: Buffer, profile: UploadProfile) {
  if (profile === "pdf") {
    return isPdf(buffer);
  }
  if (profile === "image") {
    return isJpeg(buffer) || isPng(buffer);
  }

  return matchesOfficeContent(file.name, buffer, profile);
}

export async function readValidatedUpload(file: File, profile: UploadProfile): Promise<ReadUploadResult> {
  const buffer = Buffer.from(await file.arrayBuffer());

  if (!(await matchesProfile(file, buffer, profile))) {
    return { success: false, response: invalidContentResponse() };
  }

  return { success: true, buffer };
}
