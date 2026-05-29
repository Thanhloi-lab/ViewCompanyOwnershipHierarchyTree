import { createContext, useContext, useRef } from 'react';

/**
 * Bridges two actions from individual format pages up to the Layout sub-nav buttons:
 *   - openModal  → triggers the current format page's Load JSON modal
 *   - resetData  → triggers the current format page's reset-to-default logic
 *
 * Each format page registers its own callbacks on mount via
 * registerOpenModal() and registerReset(). Because each format is its own
 * component with isolated state, resetting one page never affects another.
 */
const RawSectionContext = createContext(null);

export function RawSectionProvider({ children }) {
  const openModalRef = useRef(null);
  const resetRef     = useRef(null);

  const registerOpenModal = (fn) => { openModalRef.current = fn; };
  const openModal         = ()   => { openModalRef.current?.(); };

  const registerReset = (fn) => { resetRef.current = fn; };
  const resetData     = ()   => { resetRef.current?.(); };

  return (
    <RawSectionContext.Provider value={{ openModal, registerOpenModal, resetData, registerReset }}>
      {children}
    </RawSectionContext.Provider>
  );
}

export const useRawSection = () => useContext(RawSectionContext);
