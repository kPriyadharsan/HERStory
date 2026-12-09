import { useContext } from 'react';
import { AppContext } from '../contexts/appContextInstance.js';

export function useAppConfig() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppConfig must be used inside AppProvider.');
  }
  return context;
}
