"use client";

import { useScannerStore, Adjustments } from "./store";

export function AdjustmentSliders() {
  const { currentPageId, pages, updatePageAdjustments } = useScannerStore();
  const page = pages.find((p) => p.id === currentPageId);

  if (!page) return null;

  const handleSliderChange = (key: keyof Adjustments, value: number) => {
    updatePageAdjustments(page.id, { [key]: value });
  };

  const getSliderLabel = (key: keyof Adjustments, value: number) => {
    if (value === 0) return "Default";
    if (value > 0) return `+${value}%`;
    return `${value}%`;
  };

  const sliders: { key: keyof Adjustments; label: string; min: number; max: number }[] = [
    { key: "brightness", label: "Brightness", min: -100, max: 100 },
    { key: "contrast", label: "Contrast", min: -100, max: 100 },
    { key: "sharpness", label: "Sharpness", min: 0, max: 100 },
    { key: "exposure", label: "Exposure", min: -100, max: 100 },
    { key: "saturation", label: "Saturation", min: -100, max: 100 },
    { key: "whiteBalance", label: "White Balance", min: -100, max: 100 },
  ];

  return (
    <section className="flex flex-col gap-4">
      <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
        Manual Adjustments
      </h3>
      
      <div className="space-y-4">
        {sliders.map((s) => {
          const val = page.adjustments[s.key] ?? 0;
          return (
            <div key={s.key} className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-muted-foreground">{s.label}</span>
                <span className="text-foreground font-mono">{getSliderLabel(s.key, val)}</span>
              </div>
              <input
                type="range"
                min={s.min}
                max={s.max}
                value={val}
                onChange={(e) => handleSliderChange(s.key, parseInt(e.target.value))}
                className="w-full h-1.5 bg-secondary dark:bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-primary focus:outline-none"
              />
            </div>
          );
        })}
      </div>
    </section>
  );
}
