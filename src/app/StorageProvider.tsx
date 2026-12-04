import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { IndexedDbAdapter } from '../storage/IndexedDbAdapter';
import type { StorageAdapter } from '../storage/StorageAdapter';
import { useAuth } from './AuthProvider';

const StorageContext = createContext<StorageAdapter | null>(null);

export function StorageProvider({
  adapter,
  children,
}: {
  adapter?: StorageAdapter;
  children: ReactNode;
}) {
  const { currentUser } = useAuth();

  const resolvedAdapter = useMemo(
    () => adapter ?? new IndexedDbAdapter(currentUser.id),
    [adapter, currentUser.id]
  );

  return (
    <StorageContext.Provider value={resolvedAdapter}>
      {children}
    </StorageContext.Provider>
  );
}

export function useStorage(): StorageAdapter {
  const ctx = useContext(StorageContext);
  if (!ctx) {
    throw new Error('useStorage must be used inside a StorageProvider');
  }
  return ctx;
}
