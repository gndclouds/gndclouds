import {
  CONTENT_TYPES,
  type ContentTypeKey,
  type ContentTypeShape,
} from "@/lib/content-types";

/**
 * GND-021 — the shape for a content type, as inline SVG.
 *
 * Draws in `currentColor` so it inherits the surrounding text colour and works
 * in both themes. Decorative by default (`aria-hidden`) with the type name
 * exposed to screen readers as text, so a reader hears "Journal" rather than
 * "image".
 */

/** Paths are authored in a 12×12 box and scaled by the `size` prop. */
function shapePath(shape: ContentTypeShape) {
  switch (shape) {
    case "circle":
      return <circle cx="6" cy="6" r="4.5" fill="currentColor" />;
    case "triangle":
      // Centroid-balanced so it reads as optically centred next to a circle.
      return <path d="M6 1.4 L10.8 10.1 H1.2 Z" fill="currentColor" />;
    case "square":
      return <rect x="1.8" y="1.8" width="8.4" height="8.4" fill="currentColor" />;
    case "ring":
      return (
        <circle
          cx="6"
          cy="6"
          r="3.9"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        />
      );
  }
}

interface ContentTypeMarkProps {
  type: ContentTypeKey;
  /** Edge length in px. */
  size?: number;
  className?: string;
  /** Tint with the type's colour instead of inheriting text colour. */
  tinted?: boolean;
  /** Render the type name as visible text beside the mark. */
  withLabel?: boolean;
}

export default function ContentTypeMark({
  type,
  size = 10,
  className = "",
  tinted = false,
  withLabel = false,
}: ContentTypeMarkProps) {
  const config = CONTENT_TYPES[type];

  const svg = (
    <svg
      width={size}
      height={size}
      viewBox="0 0 12 12"
      className={`shrink-0 ${className}`.trim()}
      style={tinted ? { color: config.color } : undefined}
      aria-hidden
      focusable="false"
    >
      {shapePath(config.shape)}
    </svg>
  );

  if (withLabel) {
    return (
      <span className="inline-flex items-center gap-1.5">
        {svg}
        <span>{config.label}</span>
      </span>
    );
  }

  // Not decorative on its own: name the type for assistive tech.
  return (
    <span className="inline-flex items-center">
      {svg}
      <span className="sr-only">{config.label}</span>
    </span>
  );
}
