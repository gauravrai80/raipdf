"use client";

import { useCallback, useState } from "react";
import { useDropzone, FileRejection } from "react-dropzone";
import { motion, AnimatePresence } from "framer-motion";
import { UploadCloud, Image as ImageIcon, X, Loader2, AlertCircle, Camera, Lock, ArrowRight } from "lucide-react";
import { AppButton } from "@/components/ui/AppButton";
import { cn } from "@/lib/utils";
import { useScannerStore } from "./store";

interface ScannerUploadProps {
  onCameraTrigger: () => void;
}

export function ScannerUpload({ onCameraTrigger }: ScannerUploadProps) {
  const addPages = useScannerStore((state) => state.addPages);
  const [error, setError] = useState<string | null>(null);

  const onDrop = useCallback(
    (acceptedFiles: File[], fileRejections: FileRejection[]) => {
      setError(null);

      if (fileRejections.length > 0) {
        const rejection = fileRejections[0];
        if (rejection.errors[0]?.code === "file-too-large") {
          setError("File is larger than 20MB.");
        } else if (rejection.errors[0]?.code === "file-invalid-type") {
          setError("Unsupported file format. Please upload JPG, PNG, WEBP, or HEIC.");
        } else {
          setError(rejection.errors[0]?.message || "Error uploading file.");
        }
        return;
      }

      if (acceptedFiles.length > 0) {
        addPages(acceptedFiles);
      }
    },
    [addPages]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "image/jpeg": [".jpg", ".jpeg"],
      "image/png": [".png"],
      "image/webp": [".webp"],
      "image/heic": [".heic"],
      "image/heif": [".heif"],
    },
    maxSize: 20 * 1024 * 1024, // 20MB limit
    maxFiles: 50,
  });

  return (
    <div className="w-full max-w-3xl mx-auto space-y-6">
      <div
        {...getRootProps()}
        className={cn(
          "relative group flex flex-col items-center justify-center w-full min-h-[360px] rounded-[24px] border-2 border-dashed transition-all duration-300 cursor-pointer overflow-hidden p-8 text-center",
          isDragActive
            ? "border-primary bg-primary/5 shadow-[0_0_40px_rgba(183,0,17,0.1)]"
            : "border-border bg-card hover:border-primary/50 hover:bg-primary/5"
        )}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-transparent to-secondary/10 pointer-events-none" />
        <input {...getInputProps()} />

        <div className="flex flex-col items-center justify-center z-10 max-w-md">
          <div className="h-20 w-20 bg-secondary dark:bg-zinc-800 rounded-full flex items-center justify-center mb-6 group-hover:scale-105 group-hover:bg-primary/10 transition-all duration-300">
            <UploadCloud className="w-10 h-10 text-muted-foreground group-hover:text-primary transition-colors" />
          </div>
          <h2 className="mb-2 text-2xl font-bold tracking-tight text-foreground">
            Upload document images
          </h2>
          <p className="text-muted-foreground text-sm mb-6 leading-relaxed">
            Drag & drop your scans, invoices, or document photos here, or click to browse. Supports multiple JPG, PNG, WEBP, and HEIC files.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 items-center w-full justify-center">
            <AppButton variant="secondary" className="w-full sm:w-auto px-6 h-11">
              Choose Files
            </AppButton>
            <AppButton
              variant="primary"
              className="w-full sm:w-auto px-6 h-11 gap-2"
              onClick={(e) => {
                e.stopPropagation();
                onCameraTrigger();
              }}
            >
              <Camera className="w-4.5 h-4.5" />
              Scan from Camera
            </AppButton>
          </div>
        </div>
      </div>

      {error && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 bg-destructive/10 border border-destructive/20 text-destructive rounded-xl flex items-center gap-3"
        >
          <AlertCircle className="w-5 h-5 shrink-0" />
          <p className="text-sm">{error}</p>
        </motion.div>
      )}

      <div className="flex items-center justify-center gap-2 text-xs font-mono text-muted-foreground pt-2">
        <Lock className="w-3.5 h-3.5" />
        <span>Scanned pages are processed fully client-side for maximum security.</span>
      </div>
    </div>
  );
}
