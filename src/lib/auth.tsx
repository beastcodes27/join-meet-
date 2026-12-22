import { createContext, useCallback, useContext, useEffect, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, csrf, type User } from './api';
import { forgetGoogleSelection } from './google';
const AuthContext = createContext<{
    user: User | null;
    loading: boolean;
    signInWithGoogle: (credential: string) => Promise<void>;
    logout: () => Promise<void>;
}>({ user: null, loading: true, signInWithGoogle: async () => { }, logout: async () => { } });
export function AuthProvider({ children }: {
    children: ReactNode;
}) {
    const client = useQueryClient();
    useEffect(() => {
        const interceptor = api.interceptors.response.use(response => response, error => {
            if (error.response?.status === 401) {
                const previous = client.getQueryData<User | null>(['session']);
                client.setQueryData(['session'], null);
                if (previous) client.removeQueries({ predicate: query => query.queryKey[0] !== 'session' });
            }
            return Promise.reject(error);
        });
        return () => api.interceptors.response.eject(interceptor);
    }, [client]);
    const session = useQuery({ queryKey: ['session'], queryFn: async () => {
            try {
                return (await api.get<{
                    user: User;
                }>('/api/v1/auth/me')).data.user;
            }
            catch (e) {
                if ((e as {
                    response?: {
                        status: number;
                    };
                }).response?.status === 401)
                    return null;
                throw e;
            }
        }, retry: false, staleTime: 60000 });
    /** Exchanges a Google Identity Services credential for a session. */
    const signInWithGoogle = useCallback(async (credential: string) => {
        await csrf();
        const { data } = await api.post<{
            user: User;
        }>('/api/v1/auth/google', { credential });
        client.setQueryData(['session'], data.user);
    }, [client]);
    async function logout() {
        await csrf();
        try {
            await api.post('/api/v1/auth/logout');
        }
        catch (error) {
            if ((error as {
                response?: {
                    status: number;
                };
            }).response?.status !== 401)
                throw error;
        }
        forgetGoogleSelection();
        client.removeQueries({ predicate: query => query.queryKey[0] !== 'session' });
        client.setQueryData(['session'], null);
    }
    return <AuthContext.Provider value={{ user: session.data ?? null, loading: session.isPending, signInWithGoogle, logout }}>
        {children}
    </AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
