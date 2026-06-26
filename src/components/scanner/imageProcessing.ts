"use client";

import { Point, CropCorners, Adjustments } from "./store";

// Estimates target dimensions of the cropped area
export function estimateDimensions(imgWidth: number, imgHeight: number, corners: CropCorners) {
  const x0 = corners.topLeft.x * imgWidth;
  const y0 = corners.topLeft.y * imgHeight;
  const x1 = corners.topRight.x * imgWidth;
  const y1 = corners.topRight.y * imgHeight;
  const x2 = corners.bottomRight.x * imgWidth;
  const y2 = corners.bottomRight.y * imgHeight;
  const x3 = corners.bottomLeft.x * imgWidth;
  const y3 = corners.bottomLeft.y * imgHeight;

  const topWidth = Math.sqrt((x1 - x0) ** 2 + (y1 - y0) ** 2);
  const bottomWidth = Math.sqrt((x2 - x3) ** 2 + (y2 - y3) ** 2);
  const leftHeight = Math.sqrt((x3 - x0) ** 2 + (y3 - y0) ** 2);
  const rightHeight = Math.sqrt((x2 - y1) ** 2 + (y2 - y1) ** 2); // approximate right height

  const targetWidth = Math.max(100, Math.round((topWidth + bottomWidth) / 2));
  const targetHeight = Math.max(100, Math.round((leftHeight + rightHeight) / 2));

  return { width: targetWidth, height: targetHeight };
}

// closed-form homography warp mapping destination rect back to source quad
export function warpPerspective(
  srcCtx: CanvasRenderingContext2D,
  srcWidth: number,
  srcHeight: number,
  corners: CropCorners,
  destWidth: number,
  destHeight: number
): HTMLCanvasElement {
  const destCanvas = document.createElement("canvas");
  destCanvas.width = destWidth;
  destCanvas.height = destHeight;
  const destCtx = destCanvas.getContext("2d");
  if (!destCtx) return destCanvas;

  const srcData = srcCtx.getImageData(0, 0, srcWidth, srcHeight);
  const destData = destCtx.createImageData(destWidth, destHeight);

  // Absolute corner coordinates on source image
  const x0 = corners.topLeft.x * srcWidth;
  const y0 = corners.topLeft.y * srcHeight;
  const x1 = corners.topRight.x * srcWidth;
  const y1 = corners.topRight.y * srcHeight;
  const x2 = corners.bottomRight.x * srcWidth;
  const y2 = corners.bottomRight.y * srcHeight;
  const x3 = corners.bottomLeft.x * srcWidth;
  const y3 = corners.bottomLeft.y * srcHeight;

  // Homography calculations mapping square [0,1]x[0,1] to source quadrilateral
  const dx1 = x1 - x2;
  const dx2 = x3 - x2;
  const dx3 = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2;
  const dy2 = y3 - y2;
  const dy3 = y0 - y1 + y2 - y3;

  let a, b, c, d, e, f, g, h;

  if (dx3 === 0 && dy3 === 0) {
    // Affine
    a = x1 - x0;
    b = x2 - x1;
    c = x0;
    d = y1 - y0;
    e = y2 - y1;
    f = y0;
    g = 0;
    h = 0;
  } else {
    const denom = dx1 * dy2 - dy1 * dx2;
    g = (dx3 * dy2 - dy3 * dx2) / (denom || 1);
    h = (dx1 * dy3 - dy1 * dx3) / (denom || 1);
    a = x1 - x0 + g * x1;
    b = x3 - x0 + h * x3;
    c = x0;
    d = y1 - y0 + g * y1;
    e = y3 - y0 + h * y3;
    f = y0;
  }

  const srcPixels = srcData.data;
  const destPixels = destData.data;

  for (let v = 0; v < destHeight; v++) {
    const yNorm = v / destHeight;
    const destOffsetRow = v * destWidth * 4;

    for (let u = 0; u < destWidth; u++) {
      const xNorm = u / destWidth;

      const dVal = g * xNorm + h * yNorm + 1;
      const xs = (a * xNorm + b * yNorm + c) / dVal;
      const ys = (d * xNorm + e * yNorm + f) / dVal;

      const xsInt = Math.round(xs);
      const ysInt = Math.round(ys);

      if (xsInt >= 0 && xsInt < srcWidth && ysInt >= 0 && ysInt < srcHeight) {
        const srcIdx = (ysInt * srcWidth + xsInt) * 4;
        const destIdx = destOffsetRow + u * 4;

        destPixels[destIdx] = srcPixels[srcIdx];     // R
        destPixels[destIdx + 1] = srcPixels[srcIdx + 1]; // G
        destPixels[destIdx + 2] = srcPixels[srcIdx + 2]; // B
        destPixels[destIdx + 3] = srcPixels[srcIdx + 3]; // A
      }
    }
  }

  destCtx.putImageData(destData, 0, 0);
  return destCanvas;
}

// Applies filters and adjustments to a target canvas in-place or returns a new canvas
export function applyImageEnhancements(
  sourceCanvas: HTMLCanvasElement,
  filterName: string,
  adjustments: Adjustments
): HTMLCanvasElement {
  const width = sourceCanvas.width;
  const height = sourceCanvas.height;

  // Create workspace canvas
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return sourceCanvas;

  ctx.drawImage(sourceCanvas, 0, 0);
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;

  // 1. Apply Preset Filters
  if (filterName !== "original") {
    for (let i = 0; i < data.length; i += 4) {
      let r = data[i];
      let g = data[i + 1];
      let b = data[i + 2];

      const grayscale = 0.299 * r + 0.587 * g + 0.114 * b;

      switch (filterName) {
        case "grayscale":
          r = g = b = grayscale;
          break;

        case "bw":
          // Black & White (Binary)
          const bwVal = grayscale > 127 ? 255 : 0;
          r = g = b = bwVal;
          break;

        case "document":
        case "cleanpaper":
          // Whiten background, darken text
          // Apply a sigmoid contrast curve on grayscale
          let val = grayscale;
          if (val > 185) {
            val = 255;
          } else if (val < 90) {
            val = Math.max(0, val - 30);
          } else {
            // scale intermediate
            val = ((val - 90) / (185 - 90)) * 255;
          }
          // If cleanpaper, we make it grayscale-like, for document, we preserve a bit of contrast
          r = g = b = val;
          break;

        case "receipt":
          // Extreme contrast binary
          const receiptVal = grayscale > 140 ? 255 : 0;
          r = g = b = receiptVal;
          break;

        case "book":
          // Gentle warm filter + background boost
          let bookGray = grayscale;
          if (bookGray > 170) bookGray = Math.min(255, bookGray + 20);
          r = Math.min(255, bookGray * 1.05);
          g = bookGray;
          b = Math.min(255, bookGray * 0.95);
          break;

        case "magazine":
          // Bright saturated colors
          r = Math.min(255, r * 1.1);
          g = Math.min(255, g * 1.05);
          b = Math.min(255, b * 1.12);
          break;

        case "colorboost":
          // High saturation
          const maxVal = Math.max(r, g, b);
          r = Math.min(255, r + (maxVal - r) * 0.3);
          g = Math.min(255, g + (maxVal - g) * 0.3);
          b = Math.min(255, b + (maxVal - b) * 0.3);
          break;

        case "auto":
          // Auto contrast
          r = Math.min(255, Math.max(0, (r - 10) * 1.15));
          g = Math.min(255, Math.max(0, (g - 10) * 1.15));
          b = Math.min(255, Math.max(0, (b - 10) * 1.15));
          break;
      }

      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
    }
  }

  // 2. Apply Custom Adjustments
  const { brightness, contrast, exposure, saturation, whiteBalance } = adjustments;

  // Precompute constants
  // Brightness: add offset
  const bOffset = brightness * 2.55;

  // Contrast factor
  // factor = (259 * (C + 255)) / (255 * (259 - C))
  const cFactor = (259 * (contrast + 255)) / (255 * (259 - contrast) || 1);

  // Exposure factor: 2^(val/50)
  const eFactor = Math.pow(2, exposure / 50);

  // Saturation factor
  const sFactor = (saturation + 100) / 100;

  // White balance tint
  // Positive shifts to yellow/red, negative shifts to blue
  const rWB = whiteBalance > 0 ? 1 + whiteBalance / 200 : 1;
  const bWB = whiteBalance < 0 ? 1 - whiteBalance / 200 : 1;

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    // Apply Exposure
    if (exposure !== 0) {
      r *= eFactor;
      g *= eFactor;
      b *= eFactor;
    }

    // Apply Brightness
    if (brightness !== 0) {
      r += bOffset;
      g += bOffset;
      b += bOffset;
    }

    // Apply Contrast
    if (contrast !== 0) {
      r = cFactor * (r - 128) + 128;
      g = cFactor * (g - 128) + 128;
      b = cFactor * (b - 128) + 128;
    }

    // Apply Saturation
    if (saturation !== 0) {
      const gray = 0.299 * r + 0.587 * g + 0.114 * b;
      r = gray + (r - gray) * sFactor;
      g = gray + (g - gray) * sFactor;
      b = gray + (b - gray) * sFactor;
    }

    // Apply White Balance (Temperature)
    if (whiteBalance !== 0) {
      r *= rWB;
      b *= bWB;
    }

    // Bounding checks
    data[i] = Math.min(255, Math.max(0, r));
    data[i + 1] = Math.min(255, Math.max(0, g));
    data[i + 2] = Math.min(255, Math.max(0, b));
  }

  ctx.putImageData(imgData, 0, 0);

  // 3. Apply Sharpness (Convolution)
  // Sharpness adjustment: apply laplacian sharpening filter
  if (adjustments.sharpness > 0) {
    const sharpAmount = adjustments.sharpness / 100; // 0 to 1
    const sharpCanvas = document.createElement("canvas");
    sharpCanvas.width = width;
    sharpCanvas.height = height;
    const sharpCtx = sharpCanvas.getContext("2d");
    if (sharpCtx) {
      sharpCtx.drawImage(canvas, 0, 0);
      const srcData = ctx.getImageData(0, 0, width, height);
      const destData = sharpCtx.createImageData(width, height);

      const src = srcData.data;
      const dst = destData.data;

      // Laplacian kernel:
      //  0  -1   0
      // -1   5  -1
      //  0  -1   0
      // We interpolate between original image and Laplacian sharpened image based on sharpAmount
      const w = width;
      const h = height;

      for (let y = 1; y < h - 1; y++) {
        const offsetRow = y * w * 4;
        const prevRow = (y - 1) * w * 4;
        const nextRow = (y + 1) * w * 4;

        for (let x = 1; x < w - 1; x++) {
          const idx = offsetRow + x * 4;

          for (let c = 0; c < 3; c++) {
            const center = src[idx + c];
            const top = src[prevRow + x * 4 + c];
            const bottom = src[nextRow + x * 4 + c];
            const left = src[offsetRow + (x - 1) * 4 + c];
            const right = src[offsetRow + (x + 1) * 4 + c];

            // Laplacian value
            const laplacian = center * 5 - (top + bottom + left + right);
            // Blend
            const blended = center + (laplacian - center) * sharpAmount;
            dst[idx + c] = Math.min(255, Math.max(0, blended));
          }
          dst[idx + 3] = src[idx + 3]; // copy alpha
        }
      }

      sharpCtx.putImageData(destData, 0, 0);
      return sharpCanvas;
    }
  }

  return canvas;
}
