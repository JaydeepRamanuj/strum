// @ts-nocheck
import { useMemo, useState } from 'react';
import { AuthContext } from '@/features/auth/AuthContext';
export function AuthProvider({ children }) {
  const q = new URLSearchParams(location.search).get('auth');
  const [status, setStatus] = useState(q ?? 'ready');
  const user = status === 'signedOut' ? null : { uid: 'u0', displayName: 'Asha Rao', email: 'asha@example.com', emailVerified: true, photoURL: null };
  const value = useMemo(() => ({ status, user, signIn: async () => setStatus('ready'), signOut: async () => setStatus('signedOut'), retry: () => setStatus('ready') }), [status]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
