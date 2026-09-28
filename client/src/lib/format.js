/** The design sets meta items separated by a middle dot: "Ahmedabad · 2025 · Residential". */
export const meta = (...parts) => parts.filter(Boolean).join(' · ');

/** Two-digit ordinals — the design uses these where most systems use icons. */
export const pad = (n) => String(n).padStart(2, '0');

/** "August 2026" — the journal's date format. */
export function monthYear(value) {
  if (!value) return '';
  return new Date(value).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
}

/** "12 Aug 2026, 14:30" — for admin tables, where precision matters. */
export function dateTime(value) {
  if (!value) return '';
  return new Date(value).toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** "187 KB", "2.4 MB" — what a download weighs, said before it starts. */
export function formatBytes(bytes) {
  const n = Number(bytes);
  if (!n || n < 0) return '';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

/** Prisma enum values can't contain hyphens, so they're de-camelised for display. */
const EMPLOYMENT_LABELS = {
  FullTime: 'Full-time',
  PartTime: 'Part-time',
  Contract: 'Contract',
  Internship: 'Internship',
};

export const employmentLabel = (value) => EMPLOYMENT_LABELS[value] ?? value;

/**
 * The design derives plate tone and aspect ratio from grid position rather than
 * storing them, so the rhythm holds no matter which projects are published.
 */
export const plateRatio = (i) => (i % 2 === 0 ? '4/5' : '4/3');
export const plateTone = (i) => (i % 3 === 0 ? 'warm' : i % 3 === 1 ? 'dark' : 'cool');
