import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { validateOwnershipHierarchy } from '../validator';

const DataContext = createContext(null);

const DEFAULT_FILE = '/CompanyOwnershipHierarchy.json';

export function DataProvider({ children }) {
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);

  const fetchDefault = useCallback(() => {
    setLoading(true);
    setError(null);
    fetch(DEFAULT_FILE)
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((d)  => { setData(d); setLoading(false); })
      .catch((e) => { setError(e.message); setLoading(false); });
  }, []);

  // Load default on mount
  useEffect(() => { fetchDefault(); }, [fetchDefault]);

  const loadData = useCallback((parsed) => {
    const result = validateOwnershipHierarchy(parsed);
    if (!result.valid) return { ok: false, errors: result.errors };
    setData(parsed);
    return { ok: true };
  }, []);

  /** Re-fetches the default file, discarding any custom-loaded data */
  const resetData = useCallback(() => { fetchDefault(); }, [fetchDefault]);

  return (
    <DataContext.Provider value={{ data, loading, error, loadData, resetData }}>
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be inside <DataProvider>');
  return ctx;
}
