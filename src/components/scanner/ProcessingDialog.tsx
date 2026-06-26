"use client";

import { Modal } from "@/components/ui/Modal";
import { Loader2, FileText, CheckCircle2 } from "lucide-react";
import { useScannerStore } from "./store";

export function ProcessingDialog() {
  const { isProcessing, processingMessage } = useScannerStore();

  return (
    <Modal
      isOpen={isProcessing}
      onClose={() => {}} // Non-closable by clicking outside to prevent interrupting operations
      title="Processing Document"
      className="max-w-md select-none text-center"
    >
      <div className="flex flex-col items-center justify-center py-6 px-4 gap-4">
        <div className="h-16 w-16 bg-primary/10 rounded-full flex items-center justify-center relative">
          <Loader2 className="w-10 h-10 text-primary animate-spin" />
          <FileText className="w-5 h-5 text-primary absolute" />
        </div>
        
        <h3 className="font-semibold text-lg text-foreground">
          {processingMessage || "Processing page details..."}
        </h3>
        
        <p className="text-sm text-muted-foreground leading-normal max-w-xs">
          Please wait while we perform edge alignment, filter correction, and PDF compilation client-side.
        </p>
      </div>
    </Modal>
  );
}
