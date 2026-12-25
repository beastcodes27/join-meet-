import type { ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ShieldCheck, Users, ClipboardList, Activity, CalendarClock, Clock, Copy, Lock, Unlock, Ticket } from 'lucide-react';
import { Logo, PageLoading, ErrorNotice, useToast } from '../components/ui';
import { AdminLayout, StatCard, StatusPill } from '../components/AdminLayout';
import { useAuth } from '../lib/auth';
import { adminMeetingRecordsQuery, errorMessage, type AdminMeetingRecord } from '../lib/api';
import { duration, fullDate, humanize, statusLabel, timeAgo } from '../lib/admin-format';

export default function AdminMeeting() {
    const { code } = useParams();
    const { user, loading } = useAuth();
    const isAdmin = !!user?.is_admin;
    const records = useQuery({ ...adminMeetingRecordsQuery(code ?? ''), enabled: isAdmin && !!code, refetchInterval: 15_000 });
    const toast = useToast();

    if (loading)
        return <PageLoading />;
    if (!isAdmin)
        return <main className="admin-gate">
            <Logo light/>
            <div className="admin-card">
                <span className="feature-icon"><ShieldCheck /></span>
                <h2>Access restricted</h2>
                <p>Administrator access is required.</p>
                <Link className="button" to="/admin">Go to admin sign in</Link>
            </div>
        </main>;
    if (records.isPending)
        return <AdminLayout section="meetings" crumb="Meeting record"><div className="skeleton"/></AdminLayout>;
    if (records.isError)
        return <AdminLayout section="meetings" crumb="Meeting record">
            <ErrorNotice>{errorMessage(records.error)}</ErrorNotice>
            <Link className="text-link" to="/admin"><ArrowLeft size={16}/> All meetings</Link>
        </AdminLayout>;

    const { meeting: m, participants, admissions, bookings, events } = records.data;
    const inCall = participants.filter(p => p.joined_at && !p.left_at && !p.removed_at).length;
    const admissionCounts = admissions.reduce<Record<string, number>>((acc, a) => ({ ...acc, [a.status]: (acc[a.status] ?? 0) + 1 }), {});
    const activeBookings = bookings.filter(b => !b.cancelled_at).length;

    async function copyCode() {
        try {
            await navigator.clipboard.writeText(m.meeting_code);
            toast('Meeting ID copied.');
        }
        catch {
            toast('Could not copy the meeting ID.');
        }
    }

    return <AdminLayout section="meetings" crumb="Meeting record">
        <Link className="text-link admin-back" to="/admin"><ArrowLeft size={16}/> All meetings</Link>
        <div className="admin-record-head">
            <div className="admin-record-title">
                <h1>{m.title}</h1>
                <StatusPill status={m.status} label={statusLabel(m.status)} live={m.status === 'active'}/>
            </div>
            <button className="admin-code admin-code-large" onClick={() => void copyCode()} aria-label="Copy meeting ID">
                <code>{m.meeting_code}</code><Copy size={13}/>
            </button>
            <dl className="admin-record-meta">
                <div><dt>Host</dt><dd>{m.host ? <>{m.host.name} <span className="muted-inline">{m.host.email}</span></> : '—'}</dd></div>
                <div><dt>Access</dt><dd>{humanize(m.access_mode)} · {m.locked ? <><Lock size={12}/> Locked</> : <><Unlock size={12}/> Open</>}</dd></div>
                {m.scheduled_at && <div><dt>Scheduled</dt><dd><CalendarClock size={12}/> {fullDate(m.scheduled_at)} <span className="muted-inline">{m.timezone}</span></dd></div>}
                <div><dt>Created</dt><dd title={fullDate(m.created_at)}>{timeAgo(m.created_at)}</dd></div>
                <div><dt>Expires</dt><dd title={fullDate(m.expires_at)}>{timeAgo(m.expires_at)}</dd></div>
            </dl>
        </div>

        <section className="admin-stats" aria-label="Meeting summary">
            <StatCard icon={<Users size={18}/>} label="Participants" value={participants.length} hint={m.status === 'active' ? `${inCall} in the call now` : `Capacity ${m.max_participants}`}/>
            <StatCard icon={<Clock size={18}/>} label="Duration" value={duration(m.started_at, m.ended_at)} hint={m.started_at ? `Started ${timeAgo(m.started_at)}` : 'Not started'}/>
            <StatCard icon={<ClipboardList size={18}/>} label="Admission requests" value={admissions.length} hint={admissions.length ? `${admissionCounts.admitted ?? 0} admitted · ${admissionCounts.rejected ?? 0} declined` : 'None'}/>
            <StatCard icon={<Ticket size={18}/>} label="Bookings" value={activeBookings} hint={bookings.length > activeBookings ? `${bookings.length - activeBookings} cancelled` : 'Reserved seats'}/>
        </section>

        <Section icon={<Users size={18}/>} title="Participants" subtitle={`${participants.length} joined this room.`} empty="No one has joined yet." rows={participants.length}>
            <table className="admin-table">
                <thead><tr><th>Name</th><th>Role</th><th>Joined</th><th>Time in call</th><th>Outcome</th></tr></thead>
                <tbody>
                    {participants.map(p => <tr key={p.id}>
                        <td className="admin-person-name admin-card-title">{p.display_name}</td>
                        <td data-label="Role">{humanize(p.role)}</td>
                        <td data-label="Joined" title={fullDate(p.joined_at)}>{p.joined_at ? fullDate(p.joined_at) : '—'}</td>
                        <td className="numeric" data-label="Time in call">{duration(p.joined_at, p.removed_at ?? p.left_at)}</td>
                        <td data-label="Outcome">{p.removed_at
                            ? <StatusPill status="rejected" label="Removed"/>
                            : p.left_at ? <span className="muted-inline">Left {timeAgo(p.left_at)}</span>
                            : p.joined_at ? <StatusPill status="active" label="In call" live/> : '—'}</td>
                    </tr>)}
                </tbody>
            </table>
        </Section>

        <Section icon={<ClipboardList size={18}/>} title="Admission requests" subtitle="Guests who asked the host to let them in." empty="No admission requests." rows={admissions.length}>
            <table className="admin-table">
                <thead><tr><th>Name</th><th>Status</th><th>Requested</th></tr></thead>
                <tbody>
                    {admissions.map(a => <tr key={a.id}>
                        <td className="admin-person-name admin-card-title">{a.display_name}</td>
                        <td data-label="Status"><StatusPill status={a.status} label={statusLabel(a.status)}/></td>
                        <td data-label="Requested" title={fullDate(a.created_at)}>{timeAgo(a.created_at)}</td>
                    </tr>)}
                </tbody>
            </table>
        </Section>

        {bookings.length > 0 && <Section icon={<Ticket size={18}/>} title="Bookings" subtitle="Accounts that reserved a place in this scheduled meeting." empty="" rows={bookings.length}>
            <table className="admin-table">
                <thead><tr><th>Account</th><th>Timezone</th><th>Booked</th><th>Status</th></tr></thead>
                <tbody>
                    {bookings.map(b => <tr key={b.id}>
                        <td className="admin-card-title"><span className="admin-person-name">{b.user?.name ?? 'Deleted account'}</span>{b.user && <span className="muted">{b.user.email}</span>}</td>
                        <td data-label="Timezone">{b.timezone}</td>
                        <td data-label="Booked" title={fullDate(b.created_at)}>{timeAgo(b.created_at)}</td>
                        <td data-label="Status">{b.cancelled_at ? <StatusPill status="cancelled" label="Cancelled"/> : <StatusPill status="admitted" label="Booked"/>}</td>
                    </tr>)}
                </tbody>
            </table>
        </Section>}

        <Section icon={<Activity size={18}/>} title="Events" subtitle="Operational log for this meeting, oldest first." empty="No events recorded." rows={events.length}>
            <ol className="admin-timeline">
                {events.map(e => <li key={e.id}>
                    <span className="admin-timeline-dot" aria-hidden="true"/>
                    <div>
                        <div className="admin-timeline-head">
                            <b>{humanize(e.event_type)}</b>
                            <time dateTime={e.created_at} title={fullDate(e.created_at)}>{fullDate(e.created_at)}</time>
                        </div>
                        <EventDetails payload={e.payload}/>
                    </div>
                </li>)}
            </ol>
        </Section>
    </AdminLayout>;
}

function Section({ icon, title, subtitle, empty, rows, children }: { icon: ReactNode; title: string; subtitle: string; empty: string; rows: number; children: ReactNode }) {
    return <section className="admin-section">
        <div className="section-heading">
            <div>
                <h2>{icon} {title}</h2>
                <p>{subtitle}</p>
            </div>
            {rows > 0 && <span className="count-badge">{rows}</span>}
        </div>
        {rows ? <div className="admin-table-wrap">{children}</div> : <p className="admin-empty-line">{empty}</p>}
    </section>;
}

/** Event payloads as readable key/value chips instead of raw JSON. */
function EventDetails({ payload }: { payload: AdminMeetingRecord['events'][number]['payload'] }) {
    const entries = Object.entries(payload ?? {}).filter(([, value]) => value !== null && value !== '' && value !== undefined);
    if (!entries.length) return null;
    return <dl className="admin-event-details">
        {entries.map(([key, value]) => <div key={key}>
            <dt>{humanize(key)}</dt>
            <dd>{typeof value === 'object' ? JSON.stringify(value) : String(value)}</dd>
        </div>)}
    </dl>;
}
