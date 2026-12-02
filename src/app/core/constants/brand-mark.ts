export const BANK_MARK_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" width="32" height="32" fill="none" aria-hidden="true">
  <rect width="36" height="36" rx="2" fill="#FFDD00" />
  <path d="M16 7H29V20H23V13H16V7Z" fill="#0F294A" />
</svg>
`.trim();

export const BANK_FAVICON_DATA_URI = `data:image/svg+xml,${encodeURIComponent(BANK_MARK_SVG)}`;