import { createContext, useContext, type ReactNode } from 'react';
import { LOCAL_USER_ID } from '../config/constants';
import type { UserIdentity } from '../types/models';

interface AuthContextValue {
  currentUser: UserIdentity;
}

const LOCAL_USER: UserIdentity = {
  id: LOCAL_USER_ID,
  displayName: 'Local user',
  isLocalOnly: true,
};

const AuthContext = createContext<AuthContextValue>({
  currentUser: LOCAL_USER,
});

export function AuthProvider({ children }: { children: ReactNode }) {
  return (
    <AuthContext.Provider value={{ currentUser: LOCAL_USER }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}
