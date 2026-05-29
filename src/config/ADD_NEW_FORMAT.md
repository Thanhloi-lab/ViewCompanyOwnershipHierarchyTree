# Adding a New Raw Response Format

This guide explains how to add a new vendor response format to the **Raw Response** section
of the Ownership Visualizer app. The architecture is designed so that adding a new format
requires touching only **3 files**, with no changes to Layout or navigation logic.

---

## Architecture Overview

```
src/
├── config/
│   └── rawFormats.js          ← Step 1: Register your format here
├── pages/
│   └── YourVendorPage.jsx     ← Step 2: Create your page component
├── App.jsx                    ← Step 3: Register the route
└── Layout.jsx                 ← (no changes needed — auto-reads rawFormats.js)
```

The sub-nav tabs for the Raw Response section are **automatically generated** from the
`RAW_FORMATS` registry. You never need to manually edit the navigation.

---

## Step 1 — Add an entry to `rawFormats.js`

Open `src/config/rawFormats.js` and add a new object to the `RAW_FORMATS` array:

```js
export const RAW_FORMATS = [
  {
    id: 'asia-verify-ubo',            // existing format
    label: 'AsiaVerifyV2 UBO Paths',
    shortLabel: 'Asia-Verify-V2',
    icon: '👤',
    path: '/AsiaVerifyV2-ubo',
    description: 'AsiaVerifyV2 vendor response — UBO ownership path chains',
  },

  // ── ADD YOUR FORMAT BELOW ──────────────────────────────────────────────────
  {
    id: 'your-vendor-ubo',            // unique id — used as CSS/key identifier
    label: 'YourVendor UBO Paths',    // full name shown in the sub-nav tab
    shortLabel: 'YourVendor',         // short vendor name (for future use)
    icon: '🏦',                       // emoji shown in the tab
    path: '/your-vendor-ubo',         // URL path — must be unique
    description: 'YourVendor API response — UBO ownership paths',
  },
];
```

**Rules:**
- `id` must be unique across all formats.
- `path` must be unique and start with `/`.
- The tab appears automatically in the sub-nav — no Layout changes needed.

---

## Step 2 — Create the page component

Create `src/pages/YourVendorPage.jsx`. Use `UboPage.jsx` as a reference template.

The page has **4 customization points**:

### 2a. Write a validator for your format

```js
function validateYourVendorResponse(json) {
  const errors = [];

  if (!json || typeof json !== 'object') {
    errors.push('Root must be a JSON object.');
    return { valid: false, errors };
  }

  // Add your format-specific field checks here, e.g.:
  if (!json.result?.data?.allUboList) {
    errors.push('Missing required field: result.data.allUboList');
  }

  return { valid: errors.length === 0, errors };
}
```

### 2b. Extract and normalize the data

Map your vendor's JSON structure to the **standard UBO shape** that `UboCard` expects:

```js
// Standard shape — UboCard renders this directly:
{
  nodeId: string,
  sharePercentage: string,   // e.g. "97.09"
  uboPaths: [
    {
      no: number,
      uboShare: string,       // e.g. "96.12"
      uboPath: [
        {
          level: number,
          name: string,
          nodeId: string,
          share: string,       // e.g. "100.00"
        },
        // ... more steps in the ownership chain
      ],
    },
    // ... more paths
  ],
}
```

Write a normalizer function that transforms your raw JSON into this shape:

```js
function normalizeYourVendorData(rawJson) {
  // Example: your API wraps data differently
  const ubos = rawJson.data?.uboResults ?? [];
  return ubos.map((ubo) => ({
    nodeId: ubo.entityId,
    sharePercentage: String(ubo.totalOwnership),
    uboPaths: ubo.ownershipChains.map((chain, i) => ({
      no: i + 1,
      uboShare: String(chain.effectiveOwnership),
      uboPath: chain.steps.map((step) => ({
        level: step.depth,
        name: step.entityName,
        nodeId: step.entityId,
        share: String(step.directShare),
      })),
    })),
  }));
}
```

### 2c. Register `openModal` with the header button

Include this in your page component so the **Load JSON** button in the sub-nav bar works:

```js
import { useRawSection } from '../context/RawSectionContext';

export default function YourVendorPage() {
  const [showModal, setShowModal] = useState(false);
  const { registerOpenModal } = useRawSection();

  // Connect this page's modal to the Layout header button
  useEffect(() => {
    registerOpenModal(() => setShowModal(true));
  }, [registerOpenModal]);

  // ... rest of your component
}
```

### 2d. Reuse UboCard for rendering

If your data normalizes to the standard UBO shape, import `UboCard` directly:

```js
// If UboCard is exported from UboPage.jsx (or extract it to src/components/UboCard.jsx):
import { UboCard } from '../components/UboCard';

// Then in JSX:
{normalizedUbos.map((ubo, i) => (
  <UboCard key={ubo.nodeId} ubo={ubo} index={i} uboName={nodeNames[ubo.nodeId]} />
))}
```

> **Tip:** Consider extracting `UboCard` and `UboJsonModal` from `UboPage.jsx` into
> `src/components/` if you are adding multiple formats that share the same card UI.

---

## Step 3 — Register the route in `App.jsx`

```jsx
import YourVendorPage from './pages/YourVendorPage';

<Routes>
  <Route path="/"                   element={<TreePage />} />
  <Route path="/data"               element={<DataPage />} />
  <Route path="/AsiaVerifyV2-ubo"   element={<UboPage />} />
  <Route path="/your-vendor-ubo"    element={<YourVendorPage />} />   {/* ← add this */}
</Routes>
```

The path here **must match** the `path` field you set in `rawFormats.js`.

---

## Checklist

- [ ] Added entry to `RAW_FORMATS` in `rawFormats.js`
- [ ] `id` is unique
- [ ] `path` is unique and matches the route in `App.jsx`
- [ ] Created `src/pages/YourVendorPage.jsx`
  - [ ] Validator function written
  - [ ] Data normalized to standard UBO shape
  - [ ] `registerOpenModal` called in `useEffect`
- [ ] Route added in `App.jsx`
- [ ] (Optional) Added a sample JSON file to `public/` for default loading

---

## Existing Formats Reference

| Format           | Path                  | Page Component   |
|------------------|-----------------------|------------------|
| AsiaVerifyV2 UBO | `/AsiaVerifyV2-ubo`   | `UboPage.jsx`    |
| *(your format)*  | `/your-vendor-ubo`    | `YourVendorPage.jsx` |
