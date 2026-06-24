"use client";

import { useCallback, useState } from "react";
import { useDropzone, FileRejection } from "react-dropzone";
import { motion, AnimatePresence } from "framer-motion";
import { UploadCloud, File, X, Loader2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

interface UploadZoneProps {
  onUpload: (files: File[]) => void;
  maxFiles?: number;
  maxSizeMB?: number;
  accept?: Record<string, string[]>;
  isProcessing?: boolean;
  title?: string;
  description?: string;
}

export function UploadZone({
  onUpload,
  maxFiles = 10,
  maxSizeMB = 50,
  accept = { "application/pdf": [".pdf"] },
  isProcessing = false,
  title = "Drop your files here",
  description = "Upload from your computer, Google Drive, or Dropbox.",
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

  return (
    <div className="w-full max-w-4xl mx-auto space-y-8">
      {selectedFiles.length === 0 ? (
        <div
          {...getRootProps()}
          className={cn(
            "relative group flex flex-col items-center justify-center w-full h-80 rounded-3xl border-2 border-dashed transition-all duration-300 cursor-pointer overflow-hidden glass",
            isDragActive 
              ? "border-[var(--neon-blue)] bg-[var(--neon-blue)]/5 shadow-[0_0_30px_rgba(14,165,233,0.2)]" 
              : "border-muted-foreground/25 hover:border-[var(--neon-purple)]/50 hover:bg-muted/50"
          )}
        >
          <div className="absolute inset-0 bg-gradient-to-br from-[var(--neon-blue)]/10 to-[var(--neon-purple)]/10 opacity-0 group-hover:opacity-100 transition-opacity" />
          <input {...getInputProps()} />
          
          <motion.div 
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="flex flex-col items-center justify-center pt-5 pb-6 text-center z-10"
          >
            <div className="h-20 w-20 bg-gradient-to-br from-[var(--neon-blue)] to-[var(--neon-purple)] rounded-2xl flex items-center justify-center mb-6 shadow-xl group-hover:scale-110 transition-transform duration-300">
              <UploadCloud className="w-10 h-10 text-white" />
            </div>
            <p className="mb-2 text-2xl font-bold">{title}</p>
            <p className="text-muted-foreground mb-6">{description}</p>
            <Button variant="outline" className="glass border-[var(--glass-border)] pointer-events-none">
              Browse Files
            </Button>
          </motion.div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            <AnimatePresence>
              {selectedFiles.map((file, index) => (
                <motion.div
                  key={`${file.name}-${index}`}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="glass-panel rounded-xl p-4 flex flex-col items-center justify-center text-center relative group"
                >
                  <button
                    onClick={(e) => { e.stopPropagation(); removeFile(index); }}
                    className="absolute top-2 right-2 p-1.5 bg-destructive/10 text-destructive rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-destructive hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  <File className="w-12 h-12 text-[var(--neon-blue)] mb-3" />
                  <p className="font-medium text-sm w-full truncate px-2" title={file.name}>
                    {file.name}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {formatFileSize(file.size)}
                  </p>
                </motion.div>
              ))}
              
              {selectedFiles.length < maxFiles && (
                <div
                  {...getRootProps()}
                  className="rounded-xl p-4 flex flex-col items-center justify-center text-center border-2 border-dashed border-muted-foreground/25 hover:border-[var(--neon-blue)]/50 hover:bg-muted/50 cursor-pointer min-h-[140px] transition-colors"
                >
                  <input {...getInputProps()} />
                  <div className="h-10 w-10 bg-muted rounded-full flex items-center justify-center mb-2">
                    <UploadCloud className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <p className="text-sm font-medium">Add more files</p>
                </div>
              )}
            </AnimatePresence>
          </div>

          <div className="flex justify-end">
            <Button 
              size="lg" 
              onClick={handleProcess} 
              disabled={isProcessing || selectedFiles.length === 0}
              className="bg-primary text-primary-foreground shadow-[0_0_15px_rgba(14,165,233,0.3)] hover:shadow-[0_0_20px_rgba(14,165,233,0.5)] transition-all min-w-[200px]"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Processing...
                </>
              ) : (
                "Continue to Process"
              )}
            </Button>
          </div>
        </div>
      )}

      {error && (
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 bg-destructive/10 border border-destructive/20 text-destructive rounded-xl flex items-center gap-3"
        >
          <AlertCircle className="w-5 h-5" />
          <p>{error}</p>
        </motion.div>
      )}
    </div>
  );
}
