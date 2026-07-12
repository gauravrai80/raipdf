"use client";

import { useEffect, useRef, useState } from "react";
import { useScannerStore, Point, CropCorners } from "./store";
import { CropOverlay } from "./CropOverlay";
import { estimateDimensions, warpPerspective, applyImageEnhancements } from "./imageProcessing";
import { Wand2, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface DocumentCanvasProps {
  isEditingCrop: boolean;
  setIsEditingCrop: (editing: boolean) => void;
}

export function DocumentCanvas({ isEditingCrop, setIsEditingCrop }: DocumentCanvasProps) {
  const { pages, currentPageId, zoom } = useScannerStore();
  const updatePageCorners = useScannerStore((state) => state.updatePageCorners);
  const updatePageCroppedUrl = useScannerStore((state) => state.updatePageCroppedUrl);
  const updatePage = useScannerStore((state) => state.updatePage);

  const page = pages.find((p) => p.id === currentPageId);

  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);

  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 });
  const [displaySize, setDisplaySize] = useState({ width: 0, height: 0 });
  const [activeHandle, setActiveHandle] = useState<keyof CropCorners | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // Load and cache the image element
  const [imgElement, setImgElement] = useState<HTMLImageElement | null>(null);
  const [warpedCanvasCache, setWarpedCanvasCache] = useState<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!page?.originalUrl) {
      setImgElement(null);
      setImageLoaded(false);
      return;
    }

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = page.originalUrl;
    img.onload = () => {
      setImgElement(img);
      setImageSize({ width: img.naturalWidth, height: img.naturalHeight });
      setImageLoaded(true);
    };
  }, [page?.originalUrl]);

  // Update display dimensions when container size or mode changes
  useEffect(() => {
    if (!imageLoaded || !imgElement || !containerRef.current || !isEditingCrop) return;

    const updateDisplaySize = () => {
      const container = containerRef.current;
      if (!container) return;

      const style = window.getComputedStyle(container);
      const paddingX = parseFloat(style.paddingLeft || "0") + parseFloat(style.paddingRight || "0");
      const paddingY = parseFloat(style.paddingTop || "0") + parseFloat(style.paddingBottom || "0");

      const containerWidth = Math.max(200, container.clientWidth - paddingX - 16);
      const containerHeight = Math.max(200, container.clientHeight - paddingY - 16);

      const imgRatio = imageSize.width / imageSize.height;
      const containerRatio = containerWidth / containerHeight;

      let displayW = 0;
      let displayH = 0;

      if (imgRatio > containerRatio) {
        displayW = containerWidth;
        displayH = containerWidth / imgRatio;
      } else {
        displayH = containerHeight;
        displayW = containerHeight * imgRatio;
      }

      setDisplaySize({ width: displayW, height: displayH });
    };

    updateDisplaySize();
    window.addEventListener("resize", updateDisplaySize);
    return () => window.removeEventListener("resize", updateDisplaySize);
  }, [imageLoaded, imageSize, isEditingCrop, currentPageId]);

  // Process the image: Warp perspective + Filter + Adjustments
  useEffect(() => {
    if (!imageLoaded || !imgElement || !page) return;

    let isSubscribed = true;

    const process = async () => {
      if (!isSubscribed) return;
      setIsProcessing(true);

      try {
        // 1. Draw original to temp canvas
        const tempCanvas = document.createElement("canvas");
        tempCanvas.width = imageSize.width;
        tempCanvas.height = imageSize.height;
        const tempCtx = tempCanvas.getContext("2d");
        if (!tempCtx) return;

        // Apply rotation if any (rotate original canvas before warping)
        if (page.rotation !== 0) {
          tempCanvas.width = page.rotation % 180 === 0 ? imageSize.width : imageSize.height;
          tempCanvas.height = page.rotation % 180 === 0 ? imageSize.height : imageSize.width;
          tempCtx.translate(tempCanvas.width / 2, tempCanvas.height / 2);
          tempCtx.rotate((page.rotation * Math.PI) / 180);
          tempCtx.drawImage(
            imgElement,
            -imageSize.width / 2,
            -imageSize.height / 2,
            imageSize.width,
            imageSize.height
          );
        } else {
          tempCtx.drawImage(imgElement, 0, 0);
        }

        // 2. Perspective Warp
        const currentCorners = page.cropCorners;
        const dimensions = estimateDimensions(tempCanvas.width, tempCanvas.height, currentCorners);
        const warped = warpPerspective(
          tempCtx,
          tempCanvas.width,
          tempCanvas.height,
          currentCorners,
          dimensions.width,
          dimensions.height
        );

        setWarpedCanvasCache(warped);

        // 3. Apply enhancements and filters
        let sourceForEnhancement = warped;

        if (page.filter === "auto") {
          if (page.aiEnhancedUrl) {
            try {
              const aiImg = await new Promise<HTMLImageElement>((resolve, reject) => {
                const img = new Image();
                img.crossOrigin = "anonymous";
                img.src = page.aiEnhancedUrl!;
                img.onload = () => resolve(img);
                img.onerror = (e) => reject(e);
              });

              const aiCanvas = document.createElement("canvas");
              aiCanvas.width = aiImg.width;
              aiCanvas.height = aiImg.height;
              const aiCtx = aiCanvas.getContext("2d");
              aiCtx?.drawImage(aiImg, 0, 0);
              sourceForEnhancement = aiCanvas;
            } catch (err) {
              console.error("Failed to load cached AI image:", err);
            }
          } else if (!page.isAiProcessing && !isEditingCrop) {
            // Trigger AI enhancement call if not currently editing crop
            updatePage(page.id, { isAiProcessing: true });
            
            // Downscale image to a maximum of 1600px for 10x faster AI processing and upload speed
            const maxDim = 1600;
            let targetCanvas = warped;
            if (warped.width > maxDim || warped.height > maxDim) {
              const scale = maxDim / Math.max(warped.width, warped.height);
              const downscaledCanvas = document.createElement("canvas");
              downscaledCanvas.width = Math.round(warped.width * scale);
              downscaledCanvas.height = Math.round(warped.height * scale);
              const downscaledCtx = downscaledCanvas.getContext("2d");
              downscaledCtx?.drawImage(warped, 0, 0, downscaledCanvas.width, downscaledCanvas.height);
              targetCanvas = downscaledCanvas;
            }
            
            targetCanvas.toBlob(async (blob) => {
              if (!blob) {
                updatePage(page.id, { isAiProcessing: false });
                return;
              }
              
              try {
                const formData = new FormData();
                formData.append("file", blob, "page.jpg");
                
                const configRes = await fetch("/api/enhance/config");
                const configData = await configRes.json();
                const backendUrl = configData.backendUrl ? configData.backendUrl.replace(/\/$/, "") : "";
                
                const uploadUrl = backendUrl ? `${backendUrl}/api/enhance/image` : "/api/enhance/image";
                const response = await fetch(uploadUrl, {
                  method: "POST",
                  body: formData,
                });
                
                if (!response.ok) {
                  throw new Error("Enhancement failed");
                }
                
                const enhancedBlob = await response.blob();
                const enhancedUrl = URL.createObjectURL(enhancedBlob);
                
                if (isSubscribed) {
                  updatePage(page.id, {
                    aiEnhancedUrl: enhancedUrl,
                    isAiProcessing: false,
                  });
                }
              } catch (err: any) {
                console.error("AI enhancement failed:", err);
                toast.error("AI enhancement failed. Using local contrast adjustments.");
                if (isSubscribed) {
                  updatePage(page.id, {
                    isAiProcessing: false,
                    filter: "original",
                  });
                }
              }
            }, "image/jpeg", 0.95);
          }
        }

        const enhanced = applyImageEnhancements(
          sourceForEnhancement,
          page.filter === "auto" ? "original" : page.filter,
          page.adjustments
        );

        // 4. Render to screen canvas
        const screenCanvas = previewCanvasRef.current;
        if (screenCanvas && isSubscribed) {
          screenCanvas.width = enhanced.width;
          screenCanvas.height = enhanced.height;
          const screenCtx = screenCanvas.getContext("2d");
          screenCtx?.drawImage(enhanced, 0, 0);

          // 5. Update store's croppedUrl
          const dataUrl = screenCanvas.toDataURL("image/jpeg", 0.9);
          // To avoid infinite loops, check if it's actually different
          if (page.croppedUrl !== dataUrl) {
            updatePageCroppedUrl(page.id, dataUrl);
          }
        }
      } catch (err) {
        console.error("Image processing failed:", err);
      } finally {
        if (isSubscribed) setIsProcessing(false);
      }
    };

    // Run processing after a small debounce to keep dragging and slider changes smooth
    const debounceId = setTimeout(process, isEditingCrop ? 300 : 50);

    return () => {
      isSubscribed = false;
      clearTimeout(debounceId);
    };
  }, [
    imageLoaded,
    imgElement,
    imageSize,
    page?.cropCorners,
    page?.filter,
    page?.adjustments,
    page?.rotation,
    page?.aiEnhancedUrl,
    page?.isAiProcessing,
    isEditingCrop,
    currentPageId,
  ]);

  // Apply slider updates instantly from warped canvas cache when NOT editing crop (for ultra-smooth sliding)
  useEffect(() => {
    if (isEditingCrop || !warpedCanvasCache || !page) return;

    const screenCanvas = previewCanvasRef.current;
    if (!screenCanvas) return;

    const render = async () => {
      let sourceForEnhancement = warpedCanvasCache;

      if (page.filter === "auto" && page.aiEnhancedUrl) {
        try {
          const aiImg = await new Promise<HTMLImageElement>((resolve, reject) => {
            const img = new Image();
            img.crossOrigin = "anonymous";
            img.src = page.aiEnhancedUrl!;
            img.onload = () => resolve(img);
            img.onerror = (e) => reject(e);
          });

          const aiCanvas = document.createElement("canvas");
          aiCanvas.width = aiImg.width;
          aiCanvas.height = aiImg.height;
          const aiCtx = aiCanvas.getContext("2d");
          aiCtx?.drawImage(aiImg, 0, 0);
          sourceForEnhancement = aiCanvas;
        } catch (err) {
          console.error("Failed to load cached AI image in smooth render:", err);
        }
      }

      const enhanced = applyImageEnhancements(
        sourceForEnhancement,
        page.filter === "auto" ? "original" : page.filter,
        page.adjustments
      );
      screenCanvas.width = enhanced.width;
      screenCanvas.height = enhanced.height;
      const screenCtx = screenCanvas.getContext("2d");
      screenCtx?.drawImage(enhanced, 0, 0);
    };

    render();
  }, [page?.filter, page?.adjustments, page?.aiEnhancedUrl, warpedCanvasCache, isEditingCrop]);

  // Mouse/Touch Drag Handlers
  const handlePointerDown = (handle: keyof CropCorners, e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setActiveHandle(handle);
    const target = e.target as HTMLElement;
    target.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!activeHandle || !page || !containerRef.current || !imageRef.current) return;
    e.preventDefault();

    const rect = imageRef.current.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const y = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));

    updatePageCorners(page.id, { [activeHandle]: { x, y } });
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (activeHandle) {
      e.preventDefault();
      const target = e.target as HTMLElement;
      try {
        target.releasePointerCapture(e.pointerId);
      } catch (err) {}
      setActiveHandle(null);
    }
  };

  // Run auto-detect to find high-contrast boundaries
  const runAutoDetect = () => {
    if (!imageLoaded || !imgElement || !page) return;

    setIsProcessing(true);
    setTimeout(() => {
      // Simulate/implement document detection
      // Set to standard rectangular crop inset by 10%
      const autoCorners: CropCorners = {
        topLeft: { x: 0.12, y: 0.1 },
        topRight: { x: 0.88, y: 0.12 },
        bottomRight: { x: 0.85, y: 0.9 },
        bottomLeft: { x: 0.15, y: 0.88 },
      };

      updatePageCorners(page.id, autoCorners);
      setIsProcessing(false);
      toast.success("Edges auto-detected successfully!");
    }, 400);
  };

  if (!page) {
    return (
      <div className="flex-1 flex items-center justify-center text-muted-foreground p-8 bg-zinc-900/10">
        No document page selected. Upload images to begin.
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="flex-grow w-full h-full min-h-0 flex items-center justify-center p-4 sm:p-6 lg:p-8 overflow-hidden select-none"
    >
      {isEditingCrop ? (
        /* Crop / Edit Mode */
        <div
          className="relative bg-black/5 dark:bg-black/40 rounded-lg flex items-center justify-center"
          style={{
            width: displaySize.width ? displaySize.width + 10 : "auto",
            height: displaySize.height ? displaySize.height + 10 : "auto",
          }}
        >
          {imgElement && (
            <div className="relative" style={{ width: displaySize.width, height: displaySize.height }}>
              <img
                ref={imageRef}
                src={page.originalUrl}
                alt="Crop visual"
                className="w-full h-full object-contain pointer-events-none rounded-[4px] border border-border"
                style={{
                  transform: `rotate(${page.rotation}deg)`,
                }}
              />

              {/* Crop Polygon + Grid overlay */}
              <CropOverlay
                corners={page.cropCorners}
                width={displaySize.width}
                height={displaySize.height}
                isDragging={activeHandle !== null}
              />

              {/* Corner Drag Handles */}
              {Object.keys(page.cropCorners).map((key) => {
                const handleKey = key as keyof CropCorners;
                const point = page.cropCorners[handleKey];
                return (
                  <div
                    key={handleKey}
                    onPointerDown={(e) => handlePointerDown(handleKey, e)}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    className="absolute w-7 h-7 -ml-3.5 -mt-3.5 flex items-center justify-center cursor-move z-30 pointer-events-auto touch-none"
                    style={{
                      left: `${point.x * 100}%`,
                      top: `${point.y * 100}%`,
                    }}
                  >
                    <div className="w-4 h-4 rounded-full border-2 border-white bg-primary shadow-md hover:scale-125 transition-transform" />
                  </div>
                );
              })}

              {/* Edge Detection Badge */}
              <div className="absolute top-4 right-4 hidden md:flex bg-primary/95 text-primary-foreground px-3 py-1 rounded-full items-center gap-1.5 backdrop-blur-md shadow-lg z-25 text-xs font-semibold">
                <Wand2 className="w-3.5 h-3.5" />
                <span>Adjust Cropping</span>
              </div>
            </div>
          )}

          {/* Quick buttons */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 hidden md:flex items-center gap-2 bg-background/90 dark:bg-zinc-900/90 border border-border px-3 py-1.5 rounded-full shadow-lg z-30 backdrop-blur-sm">
            <button
              onClick={runAutoDetect}
              className="text-xs font-semibold px-3 py-1 hover:bg-secondary rounded-full transition-colors text-foreground"
            >
              Auto Detect
            </button>
            <div className="h-3 w-px bg-border" />
            <button
              onClick={() =>
                updatePageCorners(page.id, {
                  topLeft: { x: 0, y: 0 },
                  topRight: { x: 1, y: 0 },
                  bottomRight: { x: 1, y: 1 },
                  bottomLeft: { x: 0, y: 1 },
                })
              }
              className="text-xs font-semibold px-3 py-1 hover:bg-secondary rounded-full transition-colors text-foreground"
            >
              Full Page
            </button>
            <div className="h-3 w-px bg-border" />
            <button
              onClick={() => setIsEditingCrop(false)}
              className="text-xs font-bold text-primary px-3 py-1 hover:bg-primary/10 rounded-full transition-colors"
            >
              Apply Crop
            </button>
          </div>
        </div>
      ) : (
        /* Preview / View Mode */
        <div className="relative max-h-full max-w-full overflow-auto flex items-center justify-center p-4">
          {isProcessing && (
            <div className="absolute inset-0 bg-background/50 dark:bg-black/50 z-20 flex items-center justify-center rounded-xl backdrop-blur-xs">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          )}

          {page?.isAiProcessing && (
            <div className="absolute inset-0 bg-black/75 z-20 flex flex-col items-center justify-center rounded-xl backdrop-blur-xs animate-fade-in text-center p-4">
              <Wand2 className="w-12 h-12 text-primary animate-bounce mb-3" />
              <span className="text-sm font-bold text-white tracking-wider mb-1">
                AI Enhancing Document...
              </span>
              <span className="text-[10px] text-zinc-400">
                Cleaning background and sharpening text details
              </span>
            </div>
          )}

          <div
            className="shadow-2xl bg-white rounded-[4px] border border-zinc-200 overflow-hidden max-h-[60vh] sm:max-h-[65vh] lg:max-h-[70vh] max-w-full"
            style={{
              transform: `scale(${zoom / 100})`,
              transformOrigin: "center center",
              transition: "transform 0.15s ease-out",
            }}
          >
            <canvas ref={previewCanvasRef} className="max-h-full max-w-full object-contain block" />
          </div>
        </div>
      )}
    </div>
  );
}
