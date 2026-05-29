import { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { useRawSection } from '../context/RawSectionContext';

// ─── Validator for VendorResponse schema ────────────────────────────────────
function validateVendorResponse(json) {
  const errors = [];
  if (!json || typeof json !== 'object' || Array.isArray(json)) {
    return { valid: false, errors: ['Root must be a JSON object.'] };
  }
  if (!json.result || typeof json.result !== 'object') {
    errors.push('"result" object is required.');
    return { valid: false, errors };
  }
  if (!json.result.data || typeof json.result.data !== 'object') {
    errors.push('"result.data" object is required.');
    return { valid: false, errors };
  }
  const data = json.result.data;
  if (!Array.isArray(data.allUboList)) {
    errors.push('"result.data.allUboList" must be an array.');
    return { valid: false, errors };
  }
  if (data.allUboList.length === 0) {
    errors.push('"allUboList" is empty — no UBOs found.');
  }
  data.allUboList.forEach((ubo, i) => {
    const p = `allUboList[${i}]`;
    if (!ubo.nodeId) errors.push(`${p}: "nodeId" is required.`);
    if (ubo.sharePercentage === undefined) errors.push(`${p}: "sharePercentage" is required.`);
    if (!Array.isArray(ubo.uboPaths)) {
      errors.push(`${p}: "uboPaths" must be an array.`);
    } else {
      ubo.uboPaths.forEach((path, j) => {
        const pp = `${p}.uboPaths[${j}]`;
        if (!Array.isArray(path.uboPath) || path.uboPath.length === 0)
          errors.push(`${pp}: "uboPath" must be a non-empty array.`);
      });
    }
  });
  return { valid: errors.length === 0, errors };
}

// ─── JSON Input Modal (self-contained for this page) ────────────────────────
function UboJsonModal({ onLoad, onClose }) {
  const [text, setText] = useState('');
  const [parseError, setParseError] = useState(null);
  const [validation, setValidation] = useState(null);
  const ref = useRef(null);
  useEffect(() => { ref.current?.focus(); }, []);

  const parse = () => {
    if (!text.trim()) { setParseError('Please paste your JSON data above.'); return null; }
    try { return JSON.parse(text); }
    catch (e) { setParseError(`JSON Syntax Error: ${e.message}`); return null; }
  };
  const handleValidate = () => {
    const p = parse(); if (!p) return;
    setParseError(null);
    setValidation(validateVendorResponse(p));
  };
  const handleLoad = () => {
    const p = parse(); if (!p) return;
    const r = validateVendorResponse(p);
    if (!r.valid) { setValidation(r); return; }
    onLoad(p);
  };

  const hasError = !!parseError || validation?.valid === false;
  const isValid = validation?.valid === true;

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-box" role="dialog" aria-modal="true">
        <div className="modal-header">
          <div className="modal-header-left">
            <span className="modal-icon">📂</span>
            <div>
              <div className="modal-title">Load UBO Response JSON</div>
              <div className="modal-subtitle">Paste a VendorResponse / UBO JSON object</div>
            </div>
          </div>
          <button className="detail-close-btn" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">
          <div className={`modal-textarea-wrap${hasError ? ' has-error' : isValid ? ' has-success' : ''}`}>
            <textarea ref={ref} className="modal-textarea" value={text} onChange={(e) => { setText(e.target.value); setParseError(null); setValidation(null); }}
              placeholder={'{\n  "result": {\n    "data": {\n      "allUboList": [...]\n    }\n  }\n}'} spellCheck={false} />
          </div>
          {(parseError || validation) && (
            <div className={`modal-status ${hasError ? 'status-error' : 'status-success'}`}>
              {parseError && <div className="modal-status-header"><span>⚠️</span> {parseError}</div>}
              {validation && (
                <>
                  <div className="modal-status-header">
                    {validation.valid ? <><span>✅</span> Valid — ready to load.</> : <><span>❌</span> {validation.errors.length} error(s) found:</>}
                  </div>
                  {!validation.valid && <ul className="modal-error-list">{validation.errors.map((e, i) => <li key={i}>{e}</li>)}</ul>}
                </>
              )}
            </div>
          )}
        </div>
        <div className="modal-footer">
          <button className="modal-btn modal-btn-ghost" onClick={onClose}>Cancel</button>
          <button className="modal-btn modal-btn-secondary" onClick={handleValidate}>🔍 Validate</button>
          <button className="modal-btn modal-btn-primary" onClick={handleLoad} disabled={!text.trim()}>✅ Load Data</button>
        </div>
      </div>
    </div>
  );
}

// ─── Ownership Path Chain ────────────────────────────────────────────────────
function PathChain({ uboPath, pathNo, uboShare }) {
  const [expanded, setExpanded] = useState(true);

  return (
    <div className="ubo-path-block">
      <button className="ubo-path-toggle" onClick={() => setExpanded((v) => !v)}>
        <span className="ubo-path-no">Path #{pathNo}</span>
        <span className="ubo-path-share-badge">{uboShare}% via this route</span>
        <span className="ubo-path-chevron">{expanded ? '▲' : '▼'}</span>
      </button>

      {expanded && (
        <div className="ubo-path-chain">
          {uboPath.map((node, i) => {
            const isLast = i === uboPath.length - 1;
            const isFirst = i === 0;
            return (
              <div key={node.nodeId + i} className="ubo-chain-item">
                {/* Connector line */}
                {!isFirst && (
                  <div className="ubo-connector">
                    <div className="ubo-connector-line" />
                    <div className="ubo-connector-arrow">▼</div>
                    <div className="ubo-share-pill">{node.share}%</div>
                  </div>
                )}
                <div className={`ubo-chain-node${isFirst ? ' is-root' : ''}${isLast ? ' is-ubo' : ''}`}>
                  <div className="ubo-chain-level">L{node.level}</div>
                  <div className="ubo-chain-name">{node.name}</div>
                  {isFirst && <div className="ubo-chain-badge root-badge">Root Business</div>}
                  {isLast && <div className="ubo-chain-badge ubo-badge">UBO</div>}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── UBO Card ────────────────────────────────────────────────────────────────
const UBO_COLORS = [
  { border: '#0ea5e9', bg: 'rgba(14,165,233,0.08)', accent: '#7dd3fc' },
  { border: '#8b5cf6', bg: 'rgba(139,92,246,0.08)', accent: '#c4b5fd' },
  { border: '#10b981', bg: 'rgba(16,185,129,0.08)', accent: '#6ee7b7' },
  { border: '#f59e0b', bg: 'rgba(245,158,11,0.08)', accent: '#fcd34d' },
  { border: '#f43f5e', bg: 'rgba(244,63,94,0.08)', accent: '#fda4af' },
];

function UboCard({ ubo, index, uboName }) {
  const color = UBO_COLORS[index % UBO_COLORS.length];
  const pct = parseFloat(ubo.sharePercentage);

  return (
    <div className="ubo-card" style={{ borderColor: color.border, background: color.bg }}>
      {/* Card header */}
      <div className="ubo-card-header" style={{ borderBottomColor: `${color.border}33` }}>
        <div className="ubo-card-avatar" style={{ background: `${color.border}22`, color: color.accent }}>
          👤
        </div>
        <div className="ubo-card-info">
          <div className="ubo-card-name" style={{ color: color.accent }}>
            {uboName ?? 'Unknown UBO'}
          </div>
          <div className="ubo-card-id">{ubo.nodeId}</div>
        </div>
        <div className="ubo-card-pct-wrap">
          <div className="ubo-card-pct" style={{ color: color.accent }}>
            {ubo.sharePercentage}%
          </div>
          <div className="ubo-card-pct-label">Total Share</div>
          {/* Progress bar */}
          <div className="ubo-pct-bar-bg">
            <div className="ubo-pct-bar-fill" style={{ width: `${Math.min(pct, 100)}%`, background: color.border }} />
          </div>
        </div>
      </div>

      {/* Paths */}
      <div className="ubo-paths">
        {ubo.uboPaths.map((path) => (
          <PathChain key={path.no} pathNo={path.no} uboShare={path.uboShare} uboPath={path.uboPath} />
        ))}
      </div>
    </div>
  );
}

// ─── UBO Page ────────────────────────────────────────────────────────────────
export default function UboPage() {
  const [rawJson, setRawJson] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [search, setSearch] = useState('');

  const DEFAULT_FILE = '/VendorResponse.json';

  const loadDefault = useCallback(() => {
    setLoading(true);
    setError(null);
    fetch(DEFAULT_FILE)
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((d) => { setRawJson(d); setLoading(false); })
      .catch((e) => { setError(e.message); setLoading(false); });
  }, []);

  // Load default on mount
  useEffect(() => { loadDefault(); }, [loadDefault]);

  // Register this page's modal + reset with Layout's sub-nav buttons
  const { registerOpenModal, registerReset } = useRawSection();
  useEffect(() => {
    registerOpenModal(() => setShowModal(true));
    registerReset(loadDefault);
  }, [registerOpenModal, registerReset, loadDefault]);

  const data = rawJson?.result?.data;

  // Build a nodeId → name map from last node in any path
  const nodeNames = useMemo(() => {
    const map = {};
    data?.allUboList?.forEach((ubo) => {
      ubo.uboPaths?.forEach((path) => {
        path.uboPath?.forEach((node) => { map[node.nodeId] = node.name; });
      });
    });
    return map;
  }, [data]);

  const filteredUbos = useMemo(() => {
    if (!data?.allUboList) return [];
    const q = search.toLowerCase();
    if (!q) return data.allUboList;
    return data.allUboList.filter((ubo) => {
      const name = nodeNames[ubo.nodeId] ?? '';
      return name.toLowerCase().includes(q) || ubo.nodeId.toLowerCase().includes(q);
    });
  }, [data, nodeNames, search]);

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner" />
        <span className="loading-text">Loading UBO data…</span>
      </div>
    );
  }

  if (error && !rawJson) {
    return (
      <div className="error-screen">
        <span style={{ fontSize: 32 }}>⚠️</span>
        <span>Failed to load default data: {error}</span>
        <button className="modal-btn modal-btn-primary" onClick={() => setShowModal(true)}>📂 Load JSON manually</button>
      </div>
    );
  }

  const meta = data;

  return (
    <div className="ubo-page">
      {/* ── Page header ── */}
      <div className="ubo-page-header">
        <div className="ubo-page-header-left">
          <div>
            <div className="ubo-page-title">UBO Ownership Paths</div>
            <div className="ubo-page-subtitle">
              {meta?.layers ? `${meta.layers} layers` : ''}{' '}
              · {data?.allUboList?.length ?? 0} UBOs found
              {rawJson?.lastUpdated && ` · Updated ${rawJson.lastUpdated}`}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <input
            className="dv-search"
            style={{ maxWidth: 240 }}
            placeholder="Search UBO name…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* ── UBO list ── */}
      <div className="ubo-list">
        {filteredUbos.length === 0 && (
          <div className="dv-empty-state">No UBOs match your search.</div>
        )}
        {filteredUbos.map((ubo, i) => (
          <UboCard
            key={ubo.nodeId}
            ubo={ubo}
            index={i}
            uboName={nodeNames[ubo.nodeId]}
          />
        ))}
      </div>

      {showModal && <UboJsonModal onLoad={(d) => { setRawJson(d); setShowModal(false); }} onClose={() => setShowModal(false)} />}
    </div>
  );
}
