import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ShieldCheck, Users, Video, Radio, CalendarClock, UserCheck, Search, RefreshCw, Lock, Copy, ChevronRight, SearchX } from 'lucide-react';
import { Logo, PageLoading, ErrorNotice, useToast } from '../components/ui';
import GoogleSignIn from '../components/GoogleSignIn';
import { AdminLayout, StatCard, StatusPill } from '../components/AdminLayout';
import { useAuth } from '../lib/auth';
import { adminMeetingsQuery, adminUsersQuery, type AdminMeeting, type AdminUser } from '../lib/api';
import { accountStatusLabel, fullDate, humanize, initials, matches, statusLabel, timeAgo } from '../lib/admin-format';

/** The API returns the newest 100 meetings and 200 users; say so when a list hits that cap. */
const MEETING_LIMIT = 100;
const USER_LIMIT = 200;

export default function Admin() {
    const { user, loading, logout } = useAuth();
    const [params, setParams] = useSearchParams();
    const tab = params.get('tab') === 'users' ? 'users' : 'meetings';
    const isAdmin = !!user?.is_admin;
    const meetings = useQuery({ ...adminMeetingsQuery(), enabled: isAdmin, refetchInterval: 30_000 });
    const users = useQuery({ ...adminUsersQuery(), enabled: isAdmin });

    if (loading)
        return <PageLoading />;
    if (!user)
        return <main className="admin-gate">
            <Logo light/>
            <div className="admin-card">
                <span className="feature-icon"><ShieldCheck /></span>
                <h2>Administrator sign in</h2>
                <p>Sign in with the Google account that has administrator access to supervise meetings and records.</p>
                <GoogleSignIn oneTap={false}/>
                <Link className="text-link" to="/">Return to site</Link>
            </div>
        </main>;
    if (!isAdmin)
        return <main className="admin-gate">
            <Logo light/>
            <div className="admin-card">
                <span className="feature-icon"><ShieldCheck /></span>
                <h2>Access restricted</h2>
                <p>Your account ({user.email}) is not an administrator.</p>
                <ErrorNotice>Administrator access is required.</ErrorNotice>
                <button className="button" onClick={() => void logout()}>Sign out</button>
            </div>
        </main>;

    const active = tab === 'meetings' ? meetings : users;
    const refresh = <button className="admin-refresh" onClick={() => { void meetings.refetch(); void users.refetch(); }} disabled={active.isFetching} aria-label="Refresh data">
        <RefreshCw size={15} className={active.isFetching ? 'spin' : ''}/>
        <span>{active.dataUpdatedAt ? `Updated ${timeAgo(new Date(active.dataUpdatedAt).toISOString())}` : 'Refresh'}</span>
    </button>;

    return <AdminLayout section={tab} crumb={tab === 'meetings' ? 'Meetings' : 'Users'} actions={refresh}>
        <Overview meetings={meetings.data} users={users.data}/>
        {tab === 'meetings'
            ? <MeetingsTab meetings={meetings.data ?? []} isLoading={meetings.isPending} isError={meetings.isError} onRetry={() => meetings.refetch()}/>
            : <UsersTab users={users.data ?? []} isLoading={users.isPending} isError={users.isError} onRetry={() => users.refetch()} onShowMeetings={() => setParams({})}/>}
    </AdminLayout>;
}

function Overview({ meetings, users }: { meetings?: AdminMeeting[]; users?: AdminUser[] }) {
    const live = meetings?.filter(m => m.status === 'active') ?? [];
    const upcoming = meetings?.filter(m => m.scheduled_at && new Date(m.scheduled_at).getTime() > Date.now() && m.status !== 'ended') ?? [];
    const inLive = live.reduce((sum, m) => sum + m.participants_count, 0);
    const activeUsers = users?.filter(u => u.status === 'active').length ?? 0;
    const admins = users?.filter(u => u.is_admin).length ?? 0;
    const pending = '…';
    return <section className="admin-stats" aria-label="Overview">
        <StatCard icon={<Radio size={18}/>} label="Live now" value={meetings ? live.length : pending} hint={meetings ? `${inLive} joined across live rooms` : undefined}/>
        <StatCard icon={<Video size={18}/>} label="Meetings" value={meetings ? meetings.length : pending} hint={meetings && meetings.length >= MEETING_LIMIT ? `Newest ${MEETING_LIMIT} shown` : 'All time'}/>
        <StatCard icon={<CalendarClock size={18}/>} label="Upcoming" value={meetings ? upcoming.length : pending} hint="Scheduled ahead"/>
        <StatCard icon={<UserCheck size={18}/>} label="Accounts" value={users ? users.length : pending} hint={users ? `${activeUsers} active · ${admins} ${admins === 1 ? 'admin' : 'admins'}` : undefined}/>
    </section>;
}

const MEETING_FILTERS = [
    { id: 'all', label: 'All' },
    { id: 'active', label: 'Live' },
    { id: 'scheduled', label: 'Scheduled' },
    { id: 'created', label: 'Ready' },
    { id: 'ended', label: 'Ended' },
] as const;

function MeetingsTab({ meetings, isLoading, isError, onRetry }: {
    meetings: AdminMeeting[];
    isLoading: boolean;
    isError: boolean;
    onRetry: () => void;
}) {
    const toast = useToast();
    const [query, setQuery] = useState('');
    const [status, setStatus] = useState<string>('all');
    const counts = useMemo(() => meetings.reduce<Record<string, number>>((acc, m) => ({ ...acc, [m.status]: (acc[m.status] ?? 0) + 1 }), {}), [meetings]);
    const visible = meetings.filter(m => (status === 'all' || m.status === status) && matches(query, m.title, m.meeting_code, m.host?.name, m.host?.email));

    async function copyCode(code: string) {
        try {
            await navigator.clipboard.writeText(code);
            toast('Meeting ID copied.');
        }
        catch {
            toast('Could not copy. Select the ID from the record page instead.');
        }
    }

    return <section className="admin-section">
        <div className="section-heading">
            <div>
                <h2>All meetings</h2>
                <p>Every meeting across every host, newest first. Refreshes every 30 seconds.</p>
            </div>
            <span className="count-badge">{visible.length === meetings.length ? `${meetings.length} meetings` : `${visible.length} of ${meetings.length}`}</span>
        </div>
        <div className="admin-toolbar">
            <label className="admin-search">
                <Search size={16} aria-hidden="true"/>
                <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search title, meeting ID or host" aria-label="Search meetings"/>
            </label>
            <div className="admin-filters" role="group" aria-label="Filter by status">
                {MEETING_FILTERS.map(f => <button key={f.id} className={status === f.id ? 'active' : ''} aria-pressed={status === f.id} onClick={() => setStatus(f.id)}>
                    {f.label}<span>{f.id === 'all' ? meetings.length : counts[f.id] ?? 0}</span>
                </button>)}
            </div>
        </div>
        {isLoading ? <div className="skeleton"/> : isError ? <ErrorNotice>
            Could not load meetings. <button onClick={onRetry}>Try again</button>
        </ErrorNotice> : !meetings.length ? <div className="empty-state">
            <span className="feature-icon"><Video /></span>
            <h3>No meetings yet.</h3>
            <p>Meetings will appear here once hosts create their first rooms.</p>
        </div> : !visible.length ? <NoMatches onClear={() => { setQuery(''); setStatus('all'); }}/> : <div className="admin-table-wrap">
            <table className="admin-table">
                <thead>
                    <tr>
                        <th>Meeting</th>
                        <th>Host</th>
                        <th>Status</th>
                        <th>Access</th>
                        <th className="numeric">People</th>
                        <th>Created</th>
                        <th><span className="sr-only">Actions</span></th>
                    </tr>
                </thead>
                <tbody>
                    {visible.map(m => <tr key={m.meeting_code}>
                        <td className="admin-meeting-title admin-card-title">
                            <Link to={`/admin/meetings/${m.meeting_code}`}>{m.title}</Link>
                            <span className="admin-code">
                                <code>{m.meeting_code.slice(0, 8)}</code>
                                <button className="admin-copy" onClick={() => void copyCode(m.meeting_code)} aria-label={`Copy meeting ID for ${m.title}`}><Copy size={12}/></button>
                            </span>
                        </td>
                        <td data-label="Host"><Person name={m.host?.name} detail={m.host?.email}/></td>
                        <td data-label="Status">
                            <span className="admin-status-cell">
                                <StatusPill status={m.status} label={statusLabel(m.status)} live={m.status === 'active'}/>
                                {m.scheduled_at && m.status !== 'ended' && <span className="muted" title={fullDate(m.scheduled_at)}>{timeAgo(m.scheduled_at)}</span>}
                            </span>
                        </td>
                        <td data-label="Access">
                            <span className="admin-access">{humanize(m.access_mode)}{m.locked && <Lock size={12} aria-label="Locked"/>}</span>
                        </td>
                        <td className="numeric" data-label="People">
                            <span>{m.participants_count}<span className="muted">/ {m.max_participants}</span></span>
                        </td>
                        <td data-label="Created" title={fullDate(m.created_at)}>{timeAgo(m.created_at)}</td>
                        <td className="admin-row-action">
                            <Link className="admin-view" to={`/admin/meetings/${m.meeting_code}`} aria-label={`View records for ${m.title}`}>Records <ChevronRight size={15}/></Link>
                        </td>
                    </tr>)}
                </tbody>
            </table>
        </div>}
    </section>;
}

const USER_FILTERS = [
    { id: 'all', label: 'All' },
    { id: 'active', label: 'Active' },
    { id: 'admins', label: 'Admins' },
    { id: 'disabled', label: 'Disabled' },
] as const;

function UsersTab({ users, isLoading, isError, onRetry, onShowMeetings }: {
    users: AdminUser[];
    isLoading: boolean;
    isError: boolean;
    onRetry: () => void;
    onShowMeetings: () => void;
}) {
    const [query, setQuery] = useState('');
    const [filter, setFilter] = useState<string>('all');
    const inFilter = (u: AdminUser, id: string) => id === 'all' || (id === 'admins' ? u.is_admin : u.status === id);
    const visible = users.filter(u => inFilter(u, filter) && matches(query, u.name, u.username, u.email));

    return <section className="admin-section">
        <div className="section-heading">
            <div>
                <h2>All accounts</h2>
                <p>Registered users and their meeting activity{users.length >= USER_LIMIT ? `, newest ${USER_LIMIT} shown` : ''}.</p>
            </div>
            <span className="count-badge">{visible.length === users.length ? `${users.length} users` : `${visible.length} of ${users.length}`}</span>
        </div>
        <div className="admin-toolbar">
            <label className="admin-search">
                <Search size={16} aria-hidden="true"/>
                <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search name, username or email" aria-label="Search users"/>
            </label>
            <div className="admin-filters" role="group" aria-label="Filter accounts">
                {USER_FILTERS.map(f => <button key={f.id} className={filter === f.id ? 'active' : ''} aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
                    {f.label}<span>{users.filter(u => inFilter(u, f.id)).length}</span>
                </button>)}
            </div>
        </div>
        {isLoading ? <div className="skeleton"/> : isError ? <ErrorNotice>
            Could not load users. <button onClick={onRetry}>Try again</button>
        </ErrorNotice> : !users.length ? <div className="empty-state">
            <span className="feature-icon"><Users /></span>
            <h3>No accounts yet.</h3>
            <p>Registered users will appear here.</p>
            <button className="text-link" onClick={onShowMeetings}>View meetings</button>
        </div> : !visible.length ? <NoMatches onClear={() => { setQuery(''); setFilter('all'); }}/> : <div className="admin-table-wrap">
            <table className="admin-table">
                <thead>
                    <tr>
                        <th>User</th>
                        <th>Email</th>
                        <th>Status</th>
                        <th>Role</th>
                        <th className="numeric">Meetings</th>
                        <th>Joined</th>
                    </tr>
                </thead>
                <tbody>
                    {visible.map(u => <tr key={u.id}>
                        <td className="admin-card-title"><Person name={u.name} detail={u.username ? `@${u.username}` : undefined}/></td>
                        <td className="admin-email" data-label="Email">{u.email}</td>
                        <td data-label="Status"><StatusPill status={u.status} label={accountStatusLabel(u.status)}/></td>
                        <td data-label="Role">{u.is_admin ? <span className="admin-role"><ShieldCheck size={12}/> Admin</span> : <span className="muted-inline">User</span>}</td>
                        <td className="numeric" data-label="Meetings">{u.meetings_count}</td>
                        <td data-label="Joined" title={fullDate(u.created_at)}>{timeAgo(u.created_at)}</td>
                    </tr>)}
                </tbody>
            </table>
        </div>}
    </section>;
}

function Person({ name, detail }: { name?: string | null; detail?: string | null }) {
    if (!name) return <span className="muted-inline">—</span>;
    return <span className="admin-person">
        <span className="user-avatar admin-avatar" aria-hidden="true">{initials(name)}</span>
        <span>
            <span className="admin-person-name">{name}</span>
            {detail && <span className="muted">{detail}</span>}
        </span>
    </span>;
}

function NoMatches({ onClear }: { onClear: () => void }) {
    return <div className="empty-state">
        <span className="feature-icon"><SearchX /></span>
        <h3>Nothing matches.</h3>
        <p>Try a different search or filter.</p>
        <button className="text-link" onClick={onClear}>Clear search and filters</button>
    </div>;
}
