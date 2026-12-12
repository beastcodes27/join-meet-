import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, csrf, type User } from './api';
const AuthContext = createContext<{
    user: User | null;
    loading: boolean;
    login: (email: string, password: string) => Promise<void>;
    register: (username: string, email: string, password: string) => Promise<void>;
    logout: () => Promise<void>;
}>({ user: null, loading: true, login: async () => { }, register: async () => { }, logout: async () => { } });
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
    async function authenticate(path: string, payload: Record<string, string>) {
        await csrf();
        const { data } = await api.post<{
            user: User;
        }>(path, payload);
        client.setQueryData(['session'], data.user);
    }
    async function login(email: string, password: string) {
        await authenticate('/api/v1/auth/login', { email, password });
    }
    async function register(username: string, email: string, password: string) {
        await authenticate('/api/v1/auth/register', { username, email, password });
    }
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
        client.removeQueries({ predicate: query => query.queryKey[0] !== 'session' });
        client.setQueryData(['session'], null);
    }
    return <AuthContext.Provider value={{ user: session.data ?? null, loading: session.isPending, login, register, logout }}>
        {children}
    </AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
