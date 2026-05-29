/**
 * rawFormats.js
 *
 * Registry of all supported Raw Response formats.
 * To add a new format:
 *   1. Add an entry to RAW_FORMATS below.
 *   2. Create the page component at `src/pages/<YourPage>.jsx`.
 *   3. Register the route in App.jsx.
 *
 * Each entry shape:
 * {
 *   id:          string   — unique key, used as CSS class modifier etc.
 *   label:       string   — full tab label shown in sub-nav
 *   shortLabel:  string   — vendor / source name shown in the header subtitle
 *   icon:        string   — emoji icon for the tab
 *   path:        string   — react-router path for this format's page
 *   description: string   — shown in empty / loading states
 * }
 */
export const RAW_FORMATS = [
  {
    id: 'asia-verify-ubo',
    label: 'AsiaVerifyV2 UBO Paths',
    shortLabel: 'Asia-Verify-V2',
    icon: '👤',
    path: '/AsiaVerifyV2-ubo',
    description: 'AsiaVerifyV2 vendor response — UBO ownership path chains',
  },

  // ─── Add more formats here ────────────────────────────────────────────────
  // {
  //   id: 'example-format',
  //   label: 'Example Format Name',
  //   shortLabel: 'ExampleVendor',
  //   icon: '🏦',
  //   path: '/raw/example',
  //   description: 'Example vendor response format',
  // },
];

/** Returns true if the given pathname belongs to any raw format */
export function isRawPath(pathname) {
  return RAW_FORMATS.some((f) => pathname.startsWith(f.path));
}

/** Returns the format entry matching the current pathname, or null */
export function getActiveFormat(pathname) {
  return RAW_FORMATS.find((f) => pathname.startsWith(f.path)) ?? null;
}
