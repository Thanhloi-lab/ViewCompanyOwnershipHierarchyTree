import { useState, useRef, useEffect } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useData } from './context/DataContext';
import { useRawSection } from './context/RawSectionContext';
import { validateOwnershipHierarchy } from './validator';
import { RAW_FORMATS, isRawPath } from './config/rawFormats';

// ─── JSON Input Modal ───────────────────────────────────────────────────────
export function JsonInputModal({ onClose }) {
  const { loadData } = useData();
  const [text, setText]             = useState('');
  const [parseError, setParseError] = useState(null);
  const [validation, setValidation] = useState(null);
  const textareaRef = useRef(null);
  const navigate    = useNavigate();

  useEffect(() => { textareaRef.current?.focus(); }, []);

  const handleChange = (e) => {
    setText(e.target.value);
    setParseError(null);
    setValidation(null);
  };

  const parse = () => {
    if (!text.trim()) { setParseError('Please paste your JSON data above.'); return null; }
    try { return JSON.parse(text); }
    catch (err) { setParseError(`JSON Syntax Error: ${err.message}`); return null; }
  };

  const handleValidate = () => {
    const parsed = parse();
    if (!parsed) return;
    setParseError(null);
    setValidation(validateOwnershipHierarchy(parsed));
  };

  const handleLoad = () => {
    const parsed = parse();
    if (!parsed) return;
    const result = loadData(parsed);
    if (!result.ok) { setValidation(result); return; }
    onClose();
  };

  const isValid  = validation?.valid === true;
  const hasError = !!parseError || validation?.valid === false;

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-box" role="dialog" aria-modal="true">
        <div className="modal-header">
          <div className="modal-header-left">
            <span className="modal-icon">📂</span>
            <div>
              <div className="modal-title">Load Custom JSON</div>
              <div className="modal-subtitle">Paste a CompanyOwnershipHierarchy JSON object</div>
            </div>
          </div>
          <button className="detail-close-btn" onClick={onClose}>×</button>
        </div>

        <div className="modal-body">
          <div className={`modal-textarea-wrap${hasError ? ' has-error' : isValid ? ' has-success' : ''}`}>
            <textarea
              ref={textareaRef}
              className="modal-textarea"
              placeholder={`{\n  "Ownerships": [...],\n  "Relationships": [...],\n  "OwnershipSummary": { ... }\n}`}
              value={text}
              onChange={handleChange}
              spellCheck={false}
            />
          </div>

          {(parseError || validation) && (
            <div className={`modal-status ${hasError ? 'status-error' : 'status-success'}`}>
              {parseError && (
                <div className="modal-status-header"><span>⚠️</span> {parseError}</div>
              )}
              {validation && (
                <>
                  <div className="modal-status-header">
                    {validation.valid
                      ? <><span>✅</span> Valid — ready to load.</>
                      : <><span>❌</span> {validation.errors.length} error{validation.errors.length > 1 ? 's' : ''} found:</>
                    }
                  </div>
                  {!validation.valid && (
                    <ul className="modal-error-list">
                      {validation.errors.map((e, i) => <li key={i}>{e}</li>)}
                    </ul>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button className="modal-btn modal-btn-ghost" onClick={onClose}>Cancel</button>
          <button className="modal-btn modal-btn-secondary" onClick={handleValidate}>🔍 Validate</button>
          <button className="modal-btn modal-btn-primary" onClick={handleLoad} disabled={!text.trim()}>
            ✅ Load Data
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Layout ─────────────────────────────────────────────────────────────────
export default function Layout({ children }) {
  const [showModal, setShowModal] = useState(false);
  const { data, resetData } = useData();
  const { openModal: openRawModal, resetData: resetRawData } = useRawSection();
  const location = useLocation();
  const entityCount = data?.Ownerships?.length ?? 0;
  const indCount    = data?.Ownerships?.filter(o => o.BusinessEntityType === 'Individual').length ?? 0;

  // Determine which top-level section we're in using the format registry
  const isRawSection = isRawPath(location.pathname);
  const isOwnershipSection = !isRawSection;

  // Find the first raw format path to use as the section switcher link target
  const firstRawPath = RAW_FORMATS[0]?.path ?? '/ubo';

  return (
    <div className="app-shell">
      {/* ── Top Header ── */}
      <header className="app-header">
        <div className="header-icon">🌐</div>
        <div className="header-text">
          <h1>Ownership Visualizer</h1>
          <p>{isOwnershipSection ? 'Company Ownership Hierarchy' : 'Raw Response Formatter'}</p>
        </div>

        {/* ── Section switcher ── */}
        <nav className="section-tabs">
          <NavLink
            to="/"
            end={false}
            className={() => `section-tab${isOwnershipSection ? ' active' : ''}`}
          >
            <span className="section-tab-icon">🏢</span>
            <span>Ownership Hierarchy</span>
          </NavLink>
          <NavLink
            to={firstRawPath}
            className={() => `section-tab${isRawSection ? ' active raw' : ''}`}
          >
            <span className="section-tab-icon">🔬</span>
            <span>Raw Response</span>
          </NavLink>
        </nav>

        {/* Ownership section: entity/individual badges */}
        {isOwnershipSection && (
          <div className="header-badges">
            <div className="badge badge-teal">
              <div className="badge-dot" style={{ background: '#0ea5e9' }} />
              {entityCount} Entities
            </div>
            <div className="badge badge-amber">
              <div className="badge-dot" style={{ background: '#f59e0b' }} />
              {indCount} Individuals
            </div>
          </div>
        )}
      </header>

      {/* ── Section-specific sub-nav bar ── */}
      <div className="sub-nav-bar">
        {isOwnershipSection ? (
          <>
            <nav className="nav-tabs">
              <NavLink to="/" end className={({ isActive }) => `nav-tab${isActive ? ' active' : ''}`}>
                🌲 Tree View
              </NavLink>
              <NavLink to="/data" className={({ isActive }) => `nav-tab${isActive ? ' active' : ''}`}>
                📋 Data View
              </NavLink>
            </nav>
            {/* Actions — ownership section */}
            <div className="sub-nav-actions">
              <button className="reset-btn sub-nav-action-btn" onClick={resetData}>
                <span>↺</span> Reset
              </button>
              <button className="load-json-btn sub-nav-action-btn" onClick={() => setShowModal(true)}>
                <span>📂</span> Load JSON
              </button>
            </div>
          </>
        ) : (
          <>
            {/* Raw format tabs — generated from registry */}
            <nav className="nav-tabs">
              {RAW_FORMATS.map((fmt) => (
                <NavLink
                  key={fmt.id}
                  to={fmt.path}
                  end
                  className={({ isActive }) =>
                    `nav-tab${isActive ? ` active raw` : ''}`
                  }
                >
                  {fmt.icon} {fmt.label}
                </NavLink>
              ))}
            </nav>
            {/* Actions — raw section (triggers current format's modal/reset via context) */}
            <div className="sub-nav-actions">
              <button className="reset-btn reset-btn--raw sub-nav-action-btn" onClick={resetRawData}>
                <span>↺</span> Reset
              </button>
              <button className="load-json-btn load-json-btn--raw sub-nav-action-btn" onClick={openRawModal}>
                <span>📂</span> Load JSON
              </button>
            </div>
          </>
        )}
      </div>

      <main className="layout-main">
        {children}
      </main>

      {showModal && <JsonInputModal onClose={() => setShowModal(false)} />}
    </div>
  );
}
