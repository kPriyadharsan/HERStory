import { useMemo } from 'react';
import { DESIGN_TOKENS } from '../data/designTokens.js';
import { AppContext } from './appContextInstance.js';

export function AppProvider({ children }) {
  const value = useMemo(
    () => ({
      appName: import.meta.env.VITE_APP_NAME || 'OurStory Studio',
      tokens: DESIGN_TOKENS,
    }),
    []
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
