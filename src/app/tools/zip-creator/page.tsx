"use client";

import { useState, useRef, useCallback } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { 
  FolderArchive, ArrowLeft, Loader2, FileDown, X, UploadCloud, 
  FileText, Folder, Plus, Trash2, ShieldCheck, AlertCircle, Settings
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import JSZip from "jszip";
import { recordHistory } from "@/lib/utils";

interface ZipFileItem {
  id: string;
  file: File;
  path: string; // Relative path in the zip archive
}

export default function ZipCreatorPage() {
  const [files, setFiles] = useState<ZipFileItem[]>([]);
  const [zipName, setZipName] = useState("archive.zip");
  const [compression, setCompression] = useState<"DEFLATE" | "STORE">("DEFLATE");
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [outputSize, setOutputSize] = useState<number | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  // Helper to format file sizes
  const formatBytes = (bytes: number, decimals = 2) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
  };

  // Traverse directory entries recursively (for drag and drop)
  const traverseFileTree = useCallback(async (item: any, path = ""): Promise<ZipFileItem[]> => {
    return new Promise<ZipFileItem[]>((resolve) => {
      if (item.isFile) {
        item.file(
          (file: File) => {
            resolve([
              {
                id: `${file.name}-${file.size}-${Math.random()}`,
                file,
                path: path + file.name,
              },
            ]);
          },
          () => resolve([])
        );
      } else if (item.isDirectory) {
        const dirReader = item.createReader();
        const getEntries = () => {
          dirReader.readEntries(
            async (entries: any[]) => {
              if (entries.length === 0) {
                resolve([]);
              } else {
                const results = await Promise.all(
                  entries.map((entry) => traverseFileTree(entry, path + item.name + "/"))
                );
                resolve(results.flat());
              }
            },
            () => resolve([])
          );
        };
        getEntries();
      } else {
        resolve([]);
      }
    });
  }, []);

  // Handle files dropped
  const handleDrop = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setDragActive(false);

      const items = e.dataTransfer.items;
      if (!items) return;

      const newFilePromises: Promise<ZipFileItem[]>[] = [];
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.kind === "file") {
          const entry = item.webkitGetAsEntry();
          if (entry) {
            newFilePromises.push(traverseFileTree(entry));
          }
        }
      }

      try {
        const results = await Promise.all(newFilePromises);
        const flattened = results.flat();
        if (flattened.length > 0) {
          setFiles((prev) => {
            // Filter out duplicates by path
            const existingPaths = new Set(prev.map((f) => f.path));
            const uniqueNew = flattened.filter((f) => !existingPaths.has(f.path));
            if (uniqueNew.length < flattened.length) {
              toast.info("Duplicate files were skipped.");
            }
            return [...prev, ...uniqueNew];
          });
          toast.success(`Added ${flattened.length} file(s).`);
        }
      } catch (err) {
        console.error("Error processing dropped files:", err);
        toast.error("Failed to read some dropped files.");
      }
    },
    [traverseFileTree]
  );

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  // Handle standard file selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selectedFiles = Array.from(e.target.files).map((file) => ({
        id: `${file.name}-${file.size}-${Math.random()}`,
        file,
        path: file.name,
      }));

      setFiles((prev) => {
        const existingPaths = new Set(prev.map((f) => f.path));
        const uniqueNew = selectedFiles.filter((f) => !existingPaths.has(f.path));
        return [...prev, ...uniqueNew];
      });
      toast.success(`Added ${selectedFiles.length} file(s).`);
    }
  };

  // Handle folder selection (via webkitdirectory)
  const handleFolderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selectedFiles = Array.from(e.target.files).map((file) => {
        // webkitRelativePath contains the path relative to the selected folder
        const path = file.webkitRelativePath || file.name;
        return {
          id: `${file.name}-${file.size}-${Math.random()}`,
          file,
          path,
        };
      });

      setFiles((prev) => {
        const existingPaths = new Set(prev.map((f) => f.path));
        const uniqueNew = selectedFiles.filter((f) => !existingPaths.has(f.path));
        return [...prev, ...uniqueNew];
      });
      toast.success(`Added folder with ${selectedFiles.length} file(s).`);
    }
  };

  const removeFile = (id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const clearAll = () => {
    setFiles([]);
    setOutputUrl(null);
    setOutputSize(null);
  };

  // Trigger JSZip generation
  const handleCreateZip = async () => {
    if (files.length === 0) {
      toast.error("Please add at least one file or folder.");
      return;
    }

    try {
      setIsProcessing(true);
      setProgress(0);

      const zip = new JSZip();

      // Add files to the zip preserving relative paths
      files.forEach((item) => {
        zip.file(item.path, item.file);
      });

      // Generate the ZIP
      const cleanZipName = zipName.endsWith(".zip") ? zipName : `${zipName}.zip`;
      const blob = await zip.generateAsync(
        {
          type: "blob",
          compression,
          ...(compression === "DEFLATE" ? { compressionOptions: { level: 6 } } : {}),
        },
        (metadata) => {
          setProgress(Math.round(metadata.percent));
        }
      );

      const url = URL.createObjectURL(blob);
      setOutputUrl(url);
      setOutputSize(blob.size);
      
      // Auto trigger download
      const link = document.createElement("a");
      link.href = url;
      link.download = cleanZipName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast.success("ZIP archive created and downloaded!");
      recordHistory("Zip Creator");
    } catch (err) {
      console.error("Error creating ZIP:", err);
      toast.error("An error occurred while creating the ZIP archive.");
    } finally {
      setIsProcessing(false);
    }
  };

  const totalOriginalSize = files.reduce((acc, f) => acc + f.file.size, 0);

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in px-4 sm:px-6">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Link href="/tools">
          <Button variant="ghost" size="icon" className="rounded-full hover:bg-muted/50">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
            <FolderArchive className="w-8 h-8 text-purple-500" />
            Zip Creator
          </h1>
          <p className="text-muted-foreground mt-1">
            Compress files and folders into a ZIP archive. Processed entirely in your browser.
          </p>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {files.length === 0 ? (
          /* Upload / Drop Zone */
          <motion.div
            key="upload-zone"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="w-full"
          >
            <div
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              className={`relative group flex flex-col items-center justify-center w-full min-h-[350px] rounded-[24px] border-2 border-dashed transition-all duration-300 cursor-pointer p-8 text-center ${
                dragActive
                  ? "border-primary bg-primary/5 shadow-[0_0_40px_rgba(168,85,247,0.15)] scale-[0.99]"
                  : "border-border bg-card hover:border-purple-500/50 hover:bg-purple-500/5"
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                className="hidden"
                onChange={handleFileChange}
              />
              <input
                ref={folderInputRef}
                type="file"
                // @ts-ignore
                webkitdirectory=""
                directory=""
                multiple
                className="hidden"
                onChange={handleFolderChange}
              />

              <div className="absolute inset-0 bg-gradient-to-b from-transparent to-secondary/10 pointer-events-none rounded-[24px]" />
              
              <div className="flex flex-col items-center justify-center text-center z-10 space-y-6">
                <div className="h-20 w-20 bg-secondary dark:bg-zinc-800 rounded-full flex items-center justify-center group-hover:scale-110 group-hover:bg-purple-500/10 transition-all duration-300 border border-border group-hover:border-purple-500/20">
                  <FolderArchive className="w-10 h-10 text-muted-foreground group-hover:text-purple-500 transition-colors" />
                </div>
                <div>
                  <p className="text-xl font-semibold text-foreground">
                    Drag & drop files or folders here
                  </p>
                  <p className="text-muted-foreground text-sm mt-2 max-w-md">
                    Select individual files or upload entire directories. Your files never leave your computer.
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-3 w-full justify-center">
                  <Button
                    onClick={() => fileInputRef.current?.click()}
                    variant="outline"
                    className="gap-2 px-6 h-11 font-medium border-border hover:border-purple-500/30 hover:bg-purple-500/5 transition-all"
                  >
                    <Plus className="w-4 h-4 text-purple-500" />
                    Choose Files
                  </Button>
                  <Button
                    onClick={() => folderInputRef.current?.click()}
                    variant="outline"
                    className="gap-2 px-6 h-11 font-medium border-border hover:border-purple-500/30 hover:bg-purple-500/5 transition-all"
                  >
                    <Folder className="w-4 h-4 text-purple-500" />
                    Choose Folder
                  </Button>
                </div>
              </div>
            </div>
          </motion.div>
        ) : (
          /* File List & Settings */
          <motion.div
            key="file-list"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="grid grid-cols-1 lg:grid-cols-3 gap-8"
          >
            {/* Left side: Queue */}
            <div className="lg:col-span-2 space-y-4">
              <div className="glass-panel rounded-2xl p-6 bg-card border border-border shadow-sm space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
                  <div>
                    <h2 className="text-xl font-bold text-foreground">
                      {files.length} {files.length === 1 ? "File" : "Files"} Queued
                    </h2>
                    <p className="text-sm text-muted-foreground mt-1">
                      Total Uncompressed Size: {formatBytes(totalOriginalSize)}
                    </p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                      className="gap-1 text-xs"
                    >
                      <Plus className="w-3.5 h-3.5" /> File
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => folderInputRef.current?.click()}
                      className="gap-1 text-xs"
                    >
                      <Folder className="w-3.5 h-3.5" /> Folder
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={clearAll}
                      className="text-destructive hover:bg-destructive/10 text-xs"
                    >
                      Clear All
                    </Button>
                  </div>
                  
                  {/* Hidden Inputs for adding more */}
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    className="hidden"
                    onChange={handleFileChange}
                  />
                  <input
                    ref={folderInputRef}
                    type="file"
                    // @ts-ignore
                    webkitdirectory=""
                    directory=""
                    multiple
                    className="hidden"
                    onChange={handleFolderChange}
                  />
                </div>

                {/* Scrollable File List */}
                <div className="max-h-[380px] overflow-y-auto pr-1 space-y-2 scrollbar-thin scrollbar-thumb-border">
                  <AnimatePresence initial={false}>
                    {files.map((item) => (
                      <motion.div
                        key={item.id}
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.15 }}
                        className="bg-secondary/40 border border-border/60 hover:border-border hover:bg-secondary/60 rounded-xl p-3 flex items-center justify-between group transition-all"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div className="w-8 h-8 rounded-lg bg-purple-500/10 text-purple-500 flex items-center justify-center shrink-0">
                            {item.path.includes("/") ? (
                              <Folder className="w-4 h-4" />
                            ) : (
                              <FileText className="w-4 h-4" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-foreground truncate" title={item.path}>
                              {item.path}
                            </p>
                            <p className="text-xs text-muted-foreground font-mono mt-0.5">
                              {formatBytes(item.file.size)}
                            </p>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => removeFile(item.id)}
                          className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg shrink-0 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              </div>
            </div>

            {/* Right side: Configuration & Action */}
            <div className="space-y-6">
              <div className="glass-panel rounded-2xl p-6 bg-card border border-border shadow-sm space-y-6">
                <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
                  <Settings className="w-4 h-4 text-purple-500" />
                  Archive Settings
                </h3>

                {/* Archive Name Input */}
                <div className="space-y-2">
                  <label htmlFor="zip-name" className="text-sm font-semibold text-foreground">
                    Archive Name
                  </label>
                  <Input
                    id="zip-name"
                    value={zipName}
                    onChange={(e) => setZipName(e.target.value)}
                    placeholder="archive.zip"
                    className="bg-secondary/40 border-border focus:ring-purple-500"
                  />
                </div>

                {/* Compression Options */}
                <div className="space-y-3">
                  <label className="text-sm font-semibold text-foreground">
                    Compression Mode
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setCompression("DEFLATE")}
                      className={`p-3 rounded-xl border text-center font-medium text-xs transition-all ${
                        compression === "DEFLATE"
                          ? "border-purple-500 bg-purple-500/5 text-purple-500 shadow-[0_0_12px_rgba(168,85,247,0.08)]"
                          : "border-border bg-secondary/20 text-muted-foreground hover:bg-secondary/40"
                      }`}
                    >
                      Deflate
                      <span className="block text-[10px] text-muted-foreground font-normal mt-1">
                        Smaller size
                      </span>
                    </button>
                    <button
                      onClick={() => setCompression("STORE")}
                      className={`p-3 rounded-xl border text-center font-medium text-xs transition-all ${
                        compression === "STORE"
                          ? "border-purple-500 bg-purple-500/5 text-purple-500 shadow-[0_0_12px_rgba(168,85,247,0.08)]"
                          : "border-border bg-secondary/20 text-muted-foreground hover:bg-secondary/40"
                      }`}
                    >
                      Store
                      <span className="block text-[10px] text-muted-foreground font-normal mt-1">
                        Fastest (No comp)
                      </span>
                    </button>
                  </div>
                </div>

                {/* Processing and Button */}
                <div className="pt-4 border-t border-border space-y-4">
                  {isProcessing ? (
                    <div className="space-y-3">
                      <div className="flex justify-between text-xs font-semibold text-foreground">
                        <span>Creating ZIP...</span>
                        <span>{progress}%</span>
                      </div>
                      <Progress value={progress} className="h-2 bg-secondary" />
                    </div>
                  ) : null}

                  <Button
                    onClick={handleCreateZip}
                    disabled={isProcessing}
                    className="w-full h-11 bg-purple-600 hover:bg-purple-700 text-white font-semibold rounded-xl shadow-lg shadow-purple-500/10 transition-all gap-2"
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Generating Archive...
                      </>
                    ) : (
                      <>
                        <FolderArchive className="w-4 h-4" />
                        Generate & Download
                      </>
                    )}
                  </Button>

                  {outputUrl && outputSize && (
                    <div className="mt-4 p-4 bg-purple-500/5 border border-purple-500/10 rounded-xl flex items-center justify-between gap-3 animate-fade-in">
                      <div className="flex items-center gap-2 min-w-0">
                        <ShieldCheck className="w-5 h-5 text-purple-500 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-foreground truncate">
                            Ready: {zipName.endsWith(".zip") ? zipName : `${zipName}.zip`}
                          </p>
                          <p className="text-[10px] text-muted-foreground mt-0.5">
                            Size: {formatBytes(outputSize)} (Saved{" "}
                            {Math.max(
                              0,
                              Math.round(
                                ((totalOriginalSize - outputSize) / totalOriginalSize) * 100
                              )
                            )}
                            %)
                          </p>
                        </div>
                      </div>
                      <a
                        href={outputUrl}
                        download={zipName.endsWith(".zip") ? zipName : `${zipName}.zip`}
                        className="p-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-colors shrink-0"
                        title="Download again"
                      >
                        <FileDown className="w-4 h-4" />
                      </a>
                    </div>
                  )}
                </div>
              </div>

              <p className="text-[11px] font-mono text-muted-foreground flex items-center gap-1.5 justify-center">
                <ShieldCheck className="w-3.5 h-3.5 text-purple-500" />
                Processed in-browser. E2E secure.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
