"use client";

import { CropCorners } from "./store";

interface CropOverlayProps {
  corners: CropCorners;
  width: number; // Display width of image
  height: number; // Display height of image
  isDragging?: boolean;
}

export function CropOverlay({ corners, width, height, isDragging = false }: CropOverlayProps) {
  // Convert relative coordinates to absolute pixel coordinates
  const x0 = corners.topLeft.x * width;
  const y0 = corners.topLeft.y * height;
  const x1 = corners.topRight.x * width;
  const y1 = corners.topRight.y * height;
  const x2 = corners.bottomRight.x * width;
  const y2 = corners.bottomRight.y * height;
  const x3 = corners.bottomLeft.x * width;
  const y3 = corners.bottomLeft.y * height;

  // Path for dark overlay with a cut-out (evenodd rule)
  // Outer rect: M 0,0 L W,0 L W,H L 0,H Z
  // Inner quad: M x0,y0 L x1,y1 L x2,y2 L x3,y3 Z
  const maskPath = `M 0,0 L ${width},0 L ${width},${height} L 0,${height} Z M ${x0},${y0} L ${x1},${y1} L ${x2},${y2} L ${x3},${y3} Z`;

  // Grid lines: compute intermediate points along the edges to draw the 3x3 grid
  // Top-left to top-right points at 1/3 and 2/3
  const tx1 = x0 + (x1 - x0) / 3;
  const ty1 = y0 + (y1 - y0) / 3;
  const tx2 = x0 + (2 * (x1 - x0)) / 3;
  const ty2 = y0 + (2 * (y1 - y0)) / 3;

  // Bottom-left to bottom-right points at 1/3 and 2/3
  const bx1 = x3 + (x2 - x3) / 3;
  const by1 = y3 + (y2 - y3) / 3;
  const bx2 = x3 + (2 * (x2 - x3)) / 3;
  const by2 = y3 + (2 * (y2 - y3)) / 3;

  // Left-top to left-bottom points at 1/3 and 2/3
  const lx1 = x0 + (x3 - x0) / 3;
  const ly1 = y0 + (y3 - y0) / 3;
  const lx2 = x0 + (2 * (x3 - x0)) / 3;
  const ly2 = y0 + (2 * (y3 - y0)) / 3;

  // Right-top to right-bottom points at 1/3 and 2/3
  const rx1 = x1 + (x2 - x1) / 3;
  const ry1 = y1 + (y2 - y1) / 3;
  const rx2 = x1 + (2 * (x2 - x1)) / 3;
  const ry2 = y1 + (2 * (y2 - y1)) / 3;

  return (
    <svg
      className="absolute inset-0 z-20 pointer-events-none"
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
    >
      {/* Outer Dark Mask */}
      <path
        d={maskPath}
        fill="rgba(0, 0, 0, 0.45)"
        fillRule="evenodd"
        className="transition-all duration-75"
      />

      {/* Outer Border Quadrilateral */}
      <polygon
        points={`${x0},${y0} ${x1},${y1} ${x2},${y2} ${x3},${y3}`}
        fill="none"
        stroke="var(--color-primary, #b70011)"
        strokeWidth={2}
        className="transition-all duration-75"
      />

      {/* Grid Lines (Visible only when dragging for alignment helper) */}
      {isDragging && (
        <>
          {/* Vertical Grid Lines */}
          <line
            x1={tx1}
            y1={ty1}
            x2={bx1}
            y2={by1}
            stroke="rgba(255, 255, 255, 0.45)"
            strokeWidth={1}
            strokeDasharray="4 4"
          />
          <line
            x1={tx2}
            y1={ty2}
            x2={bx2}
            y2={by2}
            stroke="rgba(255, 255, 255, 0.45)"
            strokeWidth={1}
            strokeDasharray="4 4"
          />

          {/* Horizontal Grid Lines */}
          <line
            x1={lx1}
            y1={ly1}
            x2={rx1}
            y2={ry1}
            stroke="rgba(255, 255, 255, 0.45)"
            strokeWidth={1}
            strokeDasharray="4 4"
          />
          <line
            x1={lx2}
            y1={ly2}
            x2={rx2}
            y2={ry2}
            stroke="rgba(255, 255, 255, 0.45)"
            strokeWidth={1}
            strokeDasharray="4 4"
          />
        </>
      )}
    </svg>
  );
}
