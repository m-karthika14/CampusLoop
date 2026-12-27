import { useState } from 'react';

/** Avatar colours: each pairs a background with a foreground at 4.5:1 contrast or better. */
export const TONES = [
  { bg: '#163b32', fg: '#f5f3ed' },
  { bg: '#e99a55', fg: '#0e2822' },
  { bg: '#b5502f', fg: '#fbf3ea' },
  { bg: '#53733b', fg: '#f5f3ed' },
  { bg: '#3c6075', fg: '#f5f3ed' },
  { bg: '#d3e2d3', fg: '#163b32' },
];

/** The same student always gets the same colour, without storing one. */
export function toneFor(seed = '') {
  let hash = 0;
  for (const char of String(seed)) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return TONES[hash % TONES.length];
}

export function initialsOf(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  const first = parts[0][0];
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (first + last).toUpperCase();
}

/** A photo when there is a working link, otherwise initials. Decorative: the name is always shown beside it. */
export function Avatar({ name, seed, src, size = 48, className = '' }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const tone = toneFor(seed ?? name);
  const showPhoto = src && failedSrc !== src;

  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex shrink-0 select-none items-center justify-center overflow-hidden rounded-full font-display font-semibold ${className}`}
      style={{ width: size, height: size, backgroundColor: tone.bg, color: tone.fg, fontSize: size * 0.38 }}
    >
      {showPhoto ? (
        <img
          src={src}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(src)}
          className="h-full w-full object-cover"
        />
      ) : (
        initialsOf(name)
      )}
    </span>
  );
}
