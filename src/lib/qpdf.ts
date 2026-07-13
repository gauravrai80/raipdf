import { execFile } from "child_process";
import { promisify } from "util";

const execFileAsync = promisify(execFile);

export function getQpdfExecutable() {
  return process.env.QPDF_EXE || "C:\\Program Files\\qpdf 12.3.2\\bin\\qpdf.exe";
}

export async function runQpdf(args: string[]) {
  return execFileAsync(getQpdfExecutable(), args, {
    windowsHide: true,
  });
}

