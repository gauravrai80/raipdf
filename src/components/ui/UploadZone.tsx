"use client";

import { useCallback, useState } from "react";
import { useDropzone, FileRejection } from "react-dropzone";
import { motion, AnimatePresence } from "framer-motion";
import { UploadCloud, FileText, X, Loader2, AlertCircle, Eye, ArrowRight, Lock } from "lucide-react";
import { AppButton } from "./AppButton";
import { cn } from "@/lib/utils";

interface UploadZoneProps {
  onUpload: (files: File[]) => void;
  maxFiles?: number;
  maxSizeMB?: number;
  accept?: Record<string, string[]>;
  isProcessing?: boolean;
  title?: string;
  description?: string;
  actionLabel?: string;
}

export function UploadZone({
  onUpload,
  maxFiles = 10,
  maxSizeMB = 50,
  accept = { "application/pdf": [".pdf"] },
  isProcessing = false,
  title = "Drop your files here",
  description = "or click to browse your files",
  actionLabel = "Continue to Process",
}: UploadZoneProps) {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);

  const onDrop = useCallback((acceptedFiles: File[], fileRejections: FileRejection[]) => {
    setError(null);
    
    if (fileRejections.length > 0) {
      const rejection = fileRejections[0];
      if (rejection.errors[0]?.code === 'file-too-large') {
        setError(`File is larger than ${maxSizeMB}MB`);
      } else if (rejection.errors[0]?.code === 'file-invalid-type') {
        setError("Invalid file type.");
      } else {
        setError(rejection.errors[0]?.message || "Error uploading file.");
      }
      return;
    }

    if (selectedFiles.length + acceptedFiles.length > maxFiles) {
      setError(`You can only upload up to ${maxFiles} files.`);
      return;
    }

    const newFiles = [...selectedFiles, ...acceptedFiles];
    setSelectedFiles(newFiles);
  }, [maxFiles, maxSizeMB, selectedFiles]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept,
    maxSize: maxSizeMB * 1024 * 1024,
    maxFiles,
  });

  const removeFile = (indexToRemove: number) => {
    setSelectedFiles((files) => files.filter((_, i) => i !== indexToRemove));
  };

  const handleProcess = () => {
    if (selectedFiles.length > 0) {
      onUpload(selectedFiles);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Simple reordering (up/down shift) for basic desktop drag behavior simulation
  const moveFile = (index: number, direction: "up" | "down") => {
    const nextIndex = direction === "up" ? index - 1 : index + 1;
    if (nextIndex < 0 || nextIndex >= selectedFiles.length) return;
    const updated = [...selectedFiles];
    const temp = updated[index];
    updated[index] = updated[nextIndex];
    updated[nextIndex] = temp;
    setSelectedFiles(updated);
  };

  return (
    <div className="w-full max-w-3xl mx-auto">
      {selectedFiles.length === 0 ? (
        <div
          {...getRootProps()}
          className={cn(
            "relative group flex flex-col items-center justify-center w-full min-h-[320px] rounded-2xl border-2 border-dashed transition-all duration-300 cursor-pointer overflow-hidden p-8",
            isDragActive 
              ? "border-primary bg-primary/5 shadow-[0_0_30px_rgba(220,38,38,0.1)]" 
              : "border-border bg-card hover:border-primary/50 hover:bg-primary/5"
          )}
        >
          <div className="absolute inset-0 bg-gradient-to-b from-transparent to-secondary/20 pointer-events-none" />
          <input {...getInputProps()} />
          
          <div className="flex flex-col items-center justify-center text-center z-10">
            <div className="h-20 w-20 bg-secondary dark:bg-zinc-800 rounded-full flex items-center justify-center mb-6 group-hover:scale-110 group-hover:bg-primary/10 transition-all duration-300">
              <UploadCloud className="w-10 h-10 text-muted-foreground group-hover:text-primary transition-colors" />
            </div>
            <p className="mb-1 text-xl font-semibold text-foreground">{title}</p>
            <p className="text-muted-foreground text-sm mb-6">{description}</p>
            <AppButton variant="secondary" className="pointer-events-none">
              Choose File
            </AppButton>
          </div>
        </div>
      ) : (
        <div className="glass-panel rounded-2xl p-6 md:p-10 flex flex-col gap-6 bg-card border border-border">
          {/* Header */}
          <div className="flex justify-between items-end border-b border-border pb-4">
            <div>
              <h2 className="text-xl font-semibold text-foreground">{selectedFiles.length} {selectedFiles.length === 1 ? "File" : "Files"} Ready</h2>
              <p className="text-sm text-muted-foreground mt-1">Total size: {formatFileSize(selectedFiles.reduce((acc, f) => acc + f.size, 0))}</p>
            </div>
            {selectedFiles.length < maxFiles && (
              <div {...getRootProps()} className="cursor-pointer">
                <input {...getInputProps()} />
                <AppButton variant="secondary" size="sm" className="gap-1">
                  Add More
                </AppButton>
              </div>
            )}
          </div>

          {/* Draggable/Reorderable list representation */}
          <div className="flex flex-col gap-2">
            <AnimatePresence>
              {selectedFiles.map((file, index) => (
                <motion.div
                  key={`${file.name}-${index}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="bg-card hover:bg-secondary border border-border rounded-xl p-4 flex items-center justify-between group transition-all duration-200"
                >
                  <div className="flex items-center gap-4 flex-grow min-w-0">
                    <div className="flex flex-col gap-1 text-muted-foreground">
                      <button 
                        onClick={() => moveFile(index, "up")}
                        disabled={index === 0}
                        className="p-0.5 hover:text-foreground disabled:opacity-20 transition-opacity"
                        title="Move up"
                      >
                        ▲
                      </button>
                      <button 
                        onClick={() => moveFile(index, "down")}
                        disabled={index === selectedFiles.length - 1}
                        className="p-0.5 hover:text-foreground disabled:opacity-20 transition-opacity"
                        title="Move down"
                      >
                        ▼
                      </button>
                    </div>

                    <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
                      <FileText className="w-5 h-5" />
                    </div>

                    <div className="flex flex-col min-w-0">
                      <span className="text-sm font-medium text-foreground truncate max-w-md" title={file.name}>
                        {file.name}
                      </span>
                      <span className="text-xs text-muted-foreground font-mono">
                        {formatFileSize(file.size)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button 
                      onClick={() => removeFile(index)}
                      className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
                      title="Remove file"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          {/* Action Trigger */}
          <div className="mt-4 flex flex-col items-center border-t border-border pt-6">
            <AppButton 
              size="lg"
              onClick={handleProcess}
              disabled={isProcessing}
              className="w-full md:w-auto min-w-[240px] gap-2"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <span>{actionLabel}</span>
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </AppButton>
            <p className="text-xs font-mono text-muted-foreground mt-4 flex items-center gap-1.5 justify-center">
              <Lock className="w-3.5 h-3.5" />
              Files are securely processed and deleted after 1 hour.
            </p>
          </div>
        </div>
      )}

      {error && (
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4 p-4 bg-destructive/10 border border-destructive/20 text-destructive rounded-xl flex items-center gap-3"
        >
          <AlertCircle className="w-5 h-5 shrink-0" />
          <p className="text-sm">{error}</p>
        </motion.div>
      )}
    </div>
  );
}
