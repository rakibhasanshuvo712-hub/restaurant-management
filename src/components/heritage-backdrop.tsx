import React from "react";

/**
 * Quiet static background frame: a single restrained brand accent hairline
 * along the top edge. No gradients, no particles, no blobs, no animation.
 */
export function HeritageBackdrop({ subtle = false }: { subtle?: boolean }) {
  return (
    <div
      className="pointer-events-none select-none fixed inset-0 overflow-hidden z-0"
      aria-hidden="true"
    >
      <div
        className="absolute top-0 inset-x-0 h-[3px] bg-primary"
        style={{ opacity: subtle ? 0.65 : 1 }}
      />
    </div>
  );
}
