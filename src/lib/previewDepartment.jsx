import { createContext, useCallback, useContext, useEffect, useState } from "react";

const STORAGE_KEY = "mondaypilot-preview-department";

const PreviewDepartmentContext = createContext({ preview: "", setPreview: () => {} });

// An admin's "preview as department" choice, kept for the whole session and across
// page loads, so every screen keeps showing that department's view.
export function PreviewDepartmentProvider({ children }) {
  const [preview, setPreviewState] = useState("");

  useEffect(() => {
    try {
      setPreviewState(window.localStorage.getItem(STORAGE_KEY) || "");
    } catch {
      /* storage unavailable */
    }
  }, []);

  const setPreview = useCallback((next) => {
    setPreviewState(next);
    try {
      if (next) window.localStorage.setItem(STORAGE_KEY, next);
      else window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* storage unavailable */
    }
  }, []);

  return (
    <PreviewDepartmentContext.Provider value={{ preview, setPreview }}>
      {children}
    </PreviewDepartmentContext.Provider>
  );
}

export function usePreviewDepartment() {
  return useContext(PreviewDepartmentContext);
}