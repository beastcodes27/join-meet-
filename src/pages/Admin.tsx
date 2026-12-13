import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { LogOut, ShieldCheck, Users, Video, Eye } from 'lucide-react';
import { Logo, PageLoading, Spinner, ErrorNotice } from '../components/ui';
import { useAuth } from '../lib/auth';
import { adminMeetingsQuery, adminUsersQuery, errorMessage, type AdminMeeting } from '../lib/api';
export default function Admin() {
    const { user, loading, login, logout } = useAuth();
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [tab, setTab] = useState<'meetings' | 'users'>('meetings');
    const meetings = useQuery(adminMeetingsQuery());
    const users = useQuery(adminUsersQuery());
    if (loading)
        return <PageLoading />;
    if (!user)
        return <main className="admin-gate">
            <Logo light/>
            <div className="admin-card">
                <span className="feature-icon">
                    <ShieldCheck />
                </span>
                <h2>Administrator sign in</h2>
                <p>Use your administrator account to supervise meetings and records.</p>
                <form className="login-form" onSubmit={async (e: FormEvent) => {
                    e.preventDefault();
                    setBusy(true);
                    setError('');
                    try {
                        await login(email.trim().toLowerCase(), password);
                    }
                    catch (err) {
                        setError(errorMessage(err));
                    }
                    finally {
                        setBusy(false);
                    }
                }}>
                    <div className="login-field">
                        <label htmlFor="admin-email">Email</label>
                        <input id="admin-email" type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="admin@example.com" required/>
                    </div>
                    <div className="login-field">
                        <label htmlFor="admin-password">Password</label>
                        <input id="admin-password" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Your password" required/>
                    </div>
                    {error && <ErrorNotice>
                        {error}
                    </ErrorNotice>}
                    <button className="button" type="submit" disabled={busy}>{busy ? <Spinner /> : null} {busy ? 'Signing in…' : 'Sign in'}</button>
                </form>
                <Link className="text-link" to="/">Return to site</Link>
            </div>
        </main>;
    if (!user.is_admin)
        return <main className="admin-gate">
            <Logo light/>
            <div className="admin-card">
                <span className="feature-icon">
                    <ShieldCheck />
                </span>
                <h2>Access restricted</h2>
                <p>Your account ({user.email}) is not an administrator.</p>
                <ErrorNotice>
                    Administrator access is required.
                </ErrorNotice>
                <button className="button" onClick={() => void logout()}>Sign out</button>
            </div>
        </main>;
    return <div className="dashboard admin-dashboard">
        <aside className="sidebar">
            <Logo />
            <span className="sidebar-label">ADMINISTRATION</span>
            <button className={`sidebar-item active ${tab === 'meetings' ? '' : ''}`} onClick={() => setTab('meetings')}><Video size={19}/> Meetings</button>
            <button className="sidebar-item" onClick={() => setTab('users')}><Users size={19}/> Users</button>
            <div className="sidebar-bottom">
                <ShieldCheck />
                <b>Supervision console.</b>
                <p>Review meeting records and account activity across the platform.</p>
                <small>Join Meeting · DevTZ</small>
            </div>
        </aside>
        <div className="dashboard-body">
            <header className="dashboard-header">
                <span>Admin <span className="muted">/ {tab === 'meetings' ? 'Meetings' : 'Users'}</span></span>
                <div className="dashboard-account">
                    <span className="admin-badge"><ShieldCheck size={13}/> Admin</span>
                    <details className="profile-menu">
                        <summary>
                            <span className="user-avatar">{user.name.charAt(0)}</span>
                            <span>{user.name}</span>
                        </summary>
                        <div>
                            <p>{user.email}</p>
                            <button onClick={() => { void logout(); navigate('/admin'); }}><LogOut size={16}/> Sign out</button>
                        </div>
                    </details>
                </div>
            </header>
            <main className="dashboard-content">
                {tab === 'meetings' ? <MeetingsTab meetings={meetings.data ?? []} isLoading={meetings.isPending} isError={meetings.isError} onRetry={() => meetings.refetch()}/> : <UsersTab users={users.data ?? []} isLoading={users.isPending} isError={users.isError} onRetry={() => users.refetch()}/>}
            </main>
        </div>
    </div>;
}
function MeetingsTab({ meetings, isLoading, isError, onRetry }: {
    meetings: AdminMeeting[];
    isLoading: boolean;
    isError: boolean;
    onRetry: () => void;
}) {
    return <section className="admin-section">
        <div className="section-heading">
            <div>
                <h2>All meetings</h2>
                <p>Every meeting across every host, newest first.</p>
            </div>
            <span className="count-badge">{meetings.length} meetings</span>
        </div>
        {isLoading ? <div className="skeleton"/> : isError ? <ErrorNotice>
            Could not load meetings. <button onClick={onRetry}>Try again</button>
        </ErrorNotice> : !meetings.length ? <div className="empty-state">
            <span className="feature-icon">
                <Video />
            </span>
            <h3>No meetings yet.</h3>
            <p>Meetings will appear here once hosts create their first rooms.</p>
        </div> : <div className="admin-table-wrap">
            <table className="admin-table">
                <thead>
                    <tr>
                        <th>Meeting</th>
                        <th>Host</th>
                        <th>Status</th>
                        <th>Access</th>
                        <th>Participants</th>
                        <th>Created</th>
                        <th></th>
                    </tr>
                </thead>
                <tbody>
                    {meetings.map(m => <tr key={m.meeting_code}>
                        <td className="admin-meeting-title">{m.title}<span className="muted">{m.meeting_code.slice(0, 8)}…</span></td>
                        <td>{m.host?.name ?? '—'}<span className="muted">{m.host?.email ?? ''}</span></td>
                        <td><span className={`meeting-status ${m.status}`}>{m.status}</span></td>
                        <td>{m.access_mode}</td>
                        <td>{m.participants_count}</td>
                        <td>{new Date(m.created_at).toLocaleDateString()}</td>
                        <td><Link className="icon-button" to={`/admin/meetings/${m.meeting_code}`} aria-label={`Records for ${m.title}`}><Eye size={17}/></Link></td>
                    </tr>)}
                </tbody>
            </table>
        </div>}
    </section>;
}
function UsersTab({ users, isLoading, isError, onRetry }: {
    users: { id: number; name: string; username: string | null; email: string; status: string; is_admin: boolean; meetings_count: number; created_at: string }[];
    isLoading: boolean;
    isError: boolean;
    onRetry: () => void;
}) {
    return <section className="admin-section">
        <div className="section-heading">
            <div>
                <h2>All accounts</h2>
                <p>Registered users and their meeting activity.</p>
            </div>
            <span className="count-badge">{users.length} users</span>
        </div>
        {isLoading ? <div className="skeleton"/> : isError ? <ErrorNotice>
            Could not load users. <button onClick={onRetry}>Try again</button>
        </ErrorNotice> : !users.length ? <div className="empty-state">
            <span className="feature-icon">
                <Users />
            </span>
            <h3>No accounts yet.</h3>
            <p>Registered users will appear here.</p>
        </div> : <div className="admin-table-wrap">
            <table className="admin-table">
                <thead>
                    <tr>
                        <th>User</th>
                        <th>Email</th>
                        <th>Status</th>
                        <th>Role</th>
                        <th>Meetings</th>
                        <th>Joined</th>
                    </tr>
                </thead>
                <tbody>
                    {users.map(u => <tr key={u.id}>
                        <td>{u.name}<span className="muted">@{u.username ?? ''}</span></td>
                        <td>{u.email}</td>
                        <td><span className={`meeting-status ${u.status}`}>{u.status}</span></td>
                        <td>{u.is_admin ? 'Admin' : 'User'}</td>
                        <td>{u.meetings_count}</td>
                        <td>{new Date(u.created_at).toLocaleDateString()}</td>
                    </tr>)}
                </tbody>
            </table>
        </div>}
    </section>;
}
