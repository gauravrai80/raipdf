"use client";

import { useEffect, useRef, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { AppButton } from "@/components/ui/AppButton";
import { Camera, RefreshCw, AlertTriangle, SwitchCamera, Check, ArrowLeft } from "lucide-react";
import { useScannerStore } from "./store";
import { toast } from "sonner";
import { AnimatePresence, motion } from "framer-motion";

interface CameraCaptureProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CameraCapture({ isOpen, onClose }: CameraCaptureProps) {
  const addPages = useScannerStore((state) => state.addPages);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [activeDeviceId, setActiveDeviceId] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [isFlashActive, setIsFlashActive] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Initialize and list video input devices
  useEffect(() => {
    if (!isOpen) return;

    async function initCamera() {
      try {
        setError(null);
        setCapturedImage(null);

        // Request initial permission
        const initialStream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: "environment",
            width: { ideal: 3840 },
            height: { ideal: 2160 },
          },
        });

        // Enumerate video devices
        const allDevices = await navigator.mediaDevices.enumerateDevices();
        const videoDevices = allDevices.filter((d) => d.kind === "videoinput");
        setDevices(videoDevices);

        // Find environmental camera if possible, else default to first
        const envDevice = videoDevices.find(
          (d) => d.label.toLowerCase().includes("back") || d.label.toLowerCase().includes("environment")
        );

        const activeId = envDevice ? envDevice.deviceId : videoDevices[0]?.deviceId || "";
        setActiveDeviceId(activeId);

        // If we found a device id, launch stream with it specifically
        if (activeId) {
          initialStream.getTracks().forEach((t) => t.stop()); // Stop temporary stream
          startStream(activeId);
        } else {
          setStream(initialStream);
          if (videoRef.current) videoRef.current.srcObject = initialStream;
        }
      } catch (err) {
        console.error("Camera access error:", err);
        setError(
          "Could not access camera. Please make sure camera permissions are enabled in your browser settings."
        );
      }
    }

    initCamera();

    return () => {
      stopStream();
    };
  }, [isOpen]);

  const startStream = async (deviceId: string) => {
    try {
      stopStream();
      const constraints: any = {
        video: {
          deviceId: deviceId ? { exact: deviceId } : undefined,
          facingMode: deviceId ? undefined : "environment",
          width: { ideal: 3840 },
          height: { ideal: 2160 },
          advanced: [
            { focusMode: "continuous" },
            { whiteBalanceMode: "continuous" },
            { exposureMode: "continuous" }
          ]
        }
      };
      const mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      console.error("Error switching cameras:", err);
      // Fallback
      try {
        const fallbackStream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 1920 },
            height: { ideal: 1080 }
          }
        });
        setStream(fallbackStream);
        if (videoRef.current) videoRef.current.srcObject = fallbackStream;
      } catch (fErr) {
        setError("Failed to stream from selected camera.");
      }
    }
  };

  const stopStream = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
  };

  const switchCamera = () => {
    if (devices.length <= 1) return;
    const currentIndex = devices.findIndex((d) => d.deviceId === activeDeviceId);
    const nextIndex = (currentIndex + 1) % devices.length;
    const nextDevice = devices[nextIndex];
    setActiveDeviceId(nextDevice.deviceId);
    startStream(nextDevice.deviceId);
  };

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;

    // Flash screen animation
    setIsFlashActive(true);
    setTimeout(() => setIsFlashActive(false), 150);

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext("2d");

    if (context) {
      // Use original resolution of the camera video stream
      const width = video.videoWidth || 1920;
      const height = video.videoHeight || 1080;
      canvas.width = width;
      canvas.height = height;

      // Draw standard frame
      context.drawImage(video, 0, 0, width, height);

      const dataUrl = canvas.toDataURL("image/png");
      setCapturedImage(dataUrl);
      stopStream();
    }
  };

  const retakePhoto = () => {
    setCapturedImage(null);
    startStream(activeDeviceId);
  };

  const savePhoto = () => {
    if (!capturedImage) return;

    fetch(capturedImage)
      .then((res) => res.blob())
      .then((blob) => {
        const file = new File([blob], `camera_scan_${Date.now()}.png`, { type: "image/png" });
        addPages([file]);
        toast.success("Page added from camera scan!");
        onClose();
      })
      .catch((err) => {
        console.error("Save photo error:", err);
        toast.error("Failed to capture image. Please try again.");
      });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        stopStream();
        onClose();
      }}
      title="Camera Scanner"
      className="max-w-2xl bg-zinc-950 border-zinc-800 text-zinc-50"
    >
      <div className="relative flex flex-col items-center justify-center min-h-[380px] w-full overflow-hidden rounded-xl bg-black">
        {/* Flash Effect */}
        <AnimatePresence>
          {isFlashActive && (
            <motion.div
              initial={{ opacity: 1 }}
              animate={{ opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="absolute inset-0 bg-white z-40"
            />
          )}
        </AnimatePresence>

        {error ? (
          <div className="flex flex-col items-center justify-center p-8 text-center text-zinc-400 gap-4">
            <AlertTriangle className="w-12 h-12 text-amber-500" />
            <p className="text-sm max-w-md leading-relaxed">{error}</p>
            <AppButton variant="secondary" onClick={onClose} className="mt-2 text-zinc-200 border-zinc-800 bg-zinc-900 hover:bg-zinc-800">
              Close Scanner
            </AppButton>
          </div>
        ) : capturedImage ? (
          /* Captured Preview */
          <div className="relative w-full aspect-video md:aspect-[4/3] flex items-center justify-center bg-zinc-950">
            <img src={capturedImage} alt="Captured scan" className="max-h-[380px] w-full object-contain" />
            
            {/* Overlay Actions */}
            <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-4 px-4 z-30">
              <AppButton variant="secondary" onClick={retakePhoto} className="gap-2 bg-zinc-900 border-zinc-800 hover:bg-zinc-800 text-zinc-200">
                <RefreshCw className="w-4 h-4" />
                Retake
              </AppButton>
              <AppButton variant="primary" onClick={savePhoto} className="gap-2 bg-primary hover:bg-primary/95 text-white border-transparent">
                <Check className="w-4 h-4" />
                Use Document
              </AppButton>
            </div>
          </div>
        ) : (
          /* Video Stream Feed */
          <div className="relative w-full aspect-video md:aspect-[4/3] flex items-center justify-center overflow-hidden">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="h-full w-full object-cover scale-x-[-1] md:scale-x-1" // Mirror front camera, but environment facing mode is handled nicely by video
            />

            {/* Document Guide Overlay */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none p-6">
              <div className="w-[85%] h-[85%] border-2 border-dashed border-white/55 rounded-lg flex items-center justify-center">
                <span className="text-xs text-white/55 font-sans bg-black/40 px-3 py-1.5 rounded-full">
                  Align Document inside frame
                </span>
              </div>
            </div>

            {/* Capture Controls */}
            <div className="absolute bottom-4 left-0 right-0 flex items-center justify-between px-6 z-30">
              <div className="w-10" /> {/* Spacer */}
              
              <button
                onClick={capturePhoto}
                className="w-16 h-16 rounded-full border-4 border-white bg-white/25 active:scale-90 hover:bg-white/45 transition-all flex items-center justify-center shadow-lg"
              >
                <div className="w-12 h-12 rounded-full bg-white" />
              </button>

              {devices.length > 1 ? (
                <button
                  onClick={switchCamera}
                  className="w-10 h-10 rounded-full bg-zinc-900/80 border border-zinc-800 text-zinc-200 flex items-center justify-center hover:bg-zinc-800 active:scale-95 transition-all"
                  title="Switch Camera"
                >
                  <SwitchCamera className="w-5 h-5" />
                </button>
              ) : (
                <div className="w-10" />
              )}
            </div>
          </div>
        )}
      </div>
      <canvas ref={canvasRef} className="hidden" />
    </Modal>
  );
}
