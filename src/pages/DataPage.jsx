import { useState, useMemo } from 'react';
import { useData } from '../context/DataContext';

// ─── Helpers ───────────────────────────────────────────────────────────────
const TYPE_CHIP = {
  root:       { cls: 'root',       label: '🏢 Root'       },
  business:   { cls: 'business',   label: '🏗️ Business'   },
  individual: { cls: 'individual', label: '👤 Individual' },
};

function resolveType(entity) {
  if (entity.DegreeOfSeparation === 0)           return 'root';
  if (entity.BusinessEntityType === 'Individual') return 'individual';
  return 'business';
}

function TypeChip({ entity }) {
  const key = resolveType(entity);
  const { cls, label } = TYPE_CHIP[key];
  return <span className={`detail-chip ${cls}`} style={{ fontSize: 11 }}>{label}</span>;
}

// ─── Tab bar ───────────────────────────────────────────────────────────────
function TabBar({ tabs, active, onChange }) {
  return (
    <div className="dv-tab-bar">
      {tabs.map((t) => (
        <button
          key={t.id}
          className={`dv-tab${active === t.id ? ' active' : ''}`}
          onClick={() => onChange(t.id)}
        >
          {t.icon} {t.label}
          {t.count != null && <span className="dv-tab-count">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

// ─── Ownerships Table ──────────────────────────────────────────────────────
function OwnershipsTable({ ownerships }) {
  const [search, setSearch] = useState('');
  const [sort, setSort]     = useState({ col: 'DegreeOfSeparation', dir: 1 });

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return ownerships.filter((o) =>
      o.FullName?.toLowerCase().includes(q) ||
      o.UniqueId?.toString().includes(q) ||
      o.CountryCode?.toLowerCase().includes(q) ||
      o.BusinessEntityType?.toLowerCase().includes(q)
    );
  }, [ownerships, search]);

  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      const av = a[sort.col] ?? '';
      const bv = b[sort.col] ?? '';
      if (av < bv) return -sort.dir;
      if (av > bv) return  sort.dir;
      return 0;
    });
  }, [filtered, sort]);

  const toggleSort = (col) =>
    setSort((s) => ({ col, dir: s.col === col ? -s.dir : 1 }));

  const cols = [
    { key: 'UniqueId',                  label: 'ID',         w: '48px'  },
    { key: 'FullName',                  label: 'Full Name',  w: 'auto'  },
    { key: 'BusinessEntityType',        label: 'Type',       w: '120px' },
    { key: 'CountryCode',               label: 'Country',    w: '72px'  },
    { key: 'DegreeOfSeparation',        label: 'Degree',     w: '72px'  },
    { key: 'DirectOwnershipPercentage', label: 'Direct %',   w: '80px'  },
  ];

  return (
    <div className="dv-section">
      <div className="dv-section-header">
        <span className="dv-section-title">Ownerships</span>
        <input
          className="dv-search"
          placeholder="Search by name, type, country…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <span className="dv-count-pill">{sorted.length} / {ownerships.length}</span>
      </div>

      <div className="dv-table-wrap">
        <table className="dv-table">
          <thead>
            <tr>
              {cols.map((c) => (
                <th
                  key={c.key}
                  style={{ width: c.w }}
                  className={`dv-th sortable${sort.col === c.key ? ' sorted' : ''}`}
                  onClick={() => toggleSort(c.key)}
                >
                  {c.label}
                  <span className="dv-sort-icon">
                    {sort.col === c.key ? (sort.dir === 1 ? ' ↑' : ' ↓') : ' ↕'}
                  </span>
                </th>
              ))}
              <span className="dv-th" style={{ width: 'auto' }}>Description</span>
            </tr>
          </thead>
          <tbody>
            {sorted.map((o) => (
              <tr key={o.UniqueId} className={`dv-tr type-${resolveType(o)}`}>
                <td className="dv-td mono">#{o.UniqueId}</td>
                <td className="dv-td">
                  <div className="dv-name">{o.FullName}</div>
                  {o.Nationality && <div className="dv-sub">{o.Nationality}</div>}
                  {o.DateOfBirth && <div className="dv-sub">DOB: {o.DateOfBirth}</div>}
                </td>
                <td className="dv-td"><TypeChip entity={o} /></td>
                <td className="dv-td center">
                  {o.CountryCode
                    ? <span className="dv-country">{o.CountryCode}</span>
                    : <span className="dv-empty">—</span>}
                </td>
                <td className="dv-td center">
                  <span className="dv-degree">{o.DegreeOfSeparation}</span>
                </td>
                <td className="dv-td center">
                  <span className="dv-pct">{o.DirectOwnershipPercentage}%</span>
                </td>
                <td className="dv-td">
                  <span className="dv-desc">{o.ControlOwnershipType ?? '—'}</span>
                </td>
              </tr>
            ))}
            {sorted.length === 0 && (
              <tr><td colSpan={7} className="dv-empty-row">No results match your search.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Relationships Table ───────────────────────────────────────────────────
function RelationshipsTable({ relationships, ownershipsById }) {
  const cols = [
    { label: 'Parent ID',   key: 'parent' },
    { label: 'Parent Name', key: 'parentName' },
    { label: 'Target ID',   key: 'target' },
    { label: 'Target Name', key: 'targetName' },
    { label: 'Type',        key: 'type' },
    { label: 'Share %',     key: 'share' },
  ];

  return (
    <div className="dv-section">
      <div className="dv-section-header">
        <span className="dv-section-title">Relationships</span>
        <span className="dv-count-pill">{relationships.length} total</span>
      </div>
      <div className="dv-table-wrap">
        <table className="dv-table">
          <thead>
            <tr>
              {cols.map((c) => (
                <th key={c.key} className="dv-th">{c.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {relationships.map((r, i) => {
              const parent = ownershipsById[r.ParentUniqueId];
              const target = ownershipsById[r.TargetUniqueId];
              return (
                <tr key={i} className="dv-tr">
                  <td className="dv-td mono">#{r.ParentUniqueId}</td>
                  <td className="dv-td">
                    <div className="dv-name">{parent?.FullName ?? r.ParentUniqueId}</div>
                  </td>
                  <td className="dv-td mono">#{r.TargetUniqueId}</td>
                  <td className="dv-td">
                    <div className="dv-name">{target?.FullName ?? r.TargetUniqueId}</div>
                  </td>
                  <td className="dv-td">
                    <span className="dv-rel-type">{r.Type ?? '—'}</span>
                  </td>
                  <td className="dv-td center">
                    <span className="dv-pct">{r.SharePercentage}%</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Summary Table ─────────────────────────────────────────────────────────
function SummaryTable({ summary }) {
  if (!summary) return (
    <div className="dv-section">
      <div className="dv-empty-state">No OwnershipSummary found in the loaded data.</div>
    </div>
  );

  const rows = Object.entries(summary).map(([k, v]) => ({ key: k, value: v }));

  return (
    <div className="dv-section">
      <div className="dv-section-header">
        <span className="dv-section-title">Ownership Summary</span>
      </div>
      <div className="dv-table-wrap" style={{ maxWidth: 480 }}>
        <table className="dv-table">
          <thead>
            <tr>
              <th className="dv-th">Field</th>
              <th className="dv-th">Value</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} className="dv-tr">
                <td className="dv-td">
                  <span className="dv-field-key">{r.key}</span>
                </td>
                <td className="dv-td">
                  <span className="dv-field-val">
                    {typeof r.value === 'number' && r.key.includes('Percentage')
                      ? `${r.value}%`
                      : String(r.value)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── JSON Viewer ───────────────────────────────────────────────────────────
function JsonViewer({ data }) {
  const [copied, setCopied] = useState(false);
  const pretty = JSON.stringify(data, null, 2);

  const handleCopy = () => {
    navigator.clipboard.writeText(pretty).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="dv-section">
      <div className="dv-section-header">
        <span className="dv-section-title">Raw JSON</span>
        <button className="modal-btn modal-btn-secondary" style={{ padding: '5px 14px', fontSize: 12 }} onClick={handleCopy}>
          {copied ? '✅ Copied!' : '📋 Copy'}
        </button>
      </div>
      <div className="dv-json-wrap">
        <pre className="dv-json">{pretty}</pre>
      </div>
    </div>
  );
}

// ─── Data Page ─────────────────────────────────────────────────────────────
export default function DataPage() {
  const { data, loading, error } = useData();
  const [tab, setTab] = useState('ownerships');

  const ownershipsById = useMemo(() => {
    if (!data?.Ownerships) return {};
    return Object.fromEntries(data.Ownerships.map((o) => [o.UniqueId, o]));
  }, [data]);

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner" />
        <span className="loading-text">Loading ownership data…</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="error-screen">
        <span style={{ fontSize: 32 }}>⚠️</span>
        <span>Failed to load data: {error}</span>
      </div>
    );
  }

  const tabs = [
    { id: 'ownerships',    icon: '🏢', label: 'Ownerships',    count: data?.Ownerships?.length   },
    { id: 'relationships', icon: '🔗', label: 'Relationships',  count: data?.Relationships?.length },
    { id: 'summary',       icon: '📊', label: 'Summary'                                           },
    { id: 'json',          icon: '{}', label: 'Raw JSON'                                          },
  ];

  return (
    <div className="dv-page">
      <TabBar tabs={tabs} active={tab} onChange={setTab} />

      <div className="dv-content">
        {tab === 'ownerships'    && <OwnershipsTable    ownerships={data?.Ownerships ?? []} />}
        {tab === 'relationships' && <RelationshipsTable relationships={data?.Relationships ?? []} ownershipsById={ownershipsById} />}
        {tab === 'summary'       && <SummaryTable       summary={data?.OwnershipSummary} />}
        {tab === 'json'          && <JsonViewer         data={data} />}
      </div>
    </div>
  );
}
