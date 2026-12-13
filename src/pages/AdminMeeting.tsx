import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ShieldCheck, Video, Users, ClipboardList, Activity, CalendarClock } from 'lucide-react';
import { Logo, PageLoading, ErrorNotice } from '../components/ui';
import { useAuth } from '../lib/auth';
import { adminMeetingRecordsQuery, errorMessage } from '../lib/api';
export default function AdminMeeting() {
    const { code } = useParams();
    const { user } = useAuth();
    const records = useQuery(adminMeetingRecordsQuery(code ?? ''));
    if (!user?.is_admin)
        return <main className="admin-gate">
            <Logo light/>
            <div className="admin-card">
                <ShieldCheck size={32}/>
                <h2>Access restricted</h2>
                <p>Administrator access is required.</p>
            </div>
        </main>;
    if (records.isPending)
        return <PageLoading />;
    if (records.isError)
        return <main className="admin-gate">
            <Logo light/>
            <div className="admin-card">
                <ErrorNotice>
                    {errorMessage(records.error)}
                </ErrorNotice>
                <Link className="button" to="/admin">Back to admin</Link>
            </div>
        </main>;
    const m = records.data.meeting;
    return <div className="dashboard admin-dashboard">
        <aside className="sidebar">
            <Logo />
            <span className="sidebar-label">ADMINISTRATION</span>
            <Link className="sidebar-item" to="/admin"><Video size={19}/> Meetings</Link>
            <div className="sidebar-bottom">
                <ShieldCheck />
                <b>Meeting record.</b>
                <p>Participants, admissions and events for this room.</p>
            </div>
        </aside>
        <div className="dashboard-body">
            <header className="dashboard-header">
                <span>Admin <span className="muted">/ Meeting record</span></span>
                <Link className="text-link" to="/admin"><ArrowLeft size={16}/> All meetings</Link>
            </header>
            <main className="dashboard-content">
                <div className="admin-record-head">
                    <h1>{m.title}</h1>
                    <p className="muted">{m.meeting_code}</p>
                    <div className="admin-record-meta">
                        <span className="meeting-status">{m.status}</span>
                        <span className="muted">Access: {m.access_mode}</span>
                        <span className="muted">Host: {m.host?.name ?? '—'} ({m.host?.email ?? 'no email'})</span>
                        {m.scheduled_at && <span className="muted"><CalendarClock size={13}/> {new Date(m.scheduled_at).toLocaleString()}</span>}
                        <span className="muted">Created {new Date(m.created_at).toLocaleString()}</span>
                    </div>
                </div>
                <section className="admin-section">
                    <div className="section-heading">
                        <div>
                            <h2><Users size={18}/> Participants</h2>
                            <p>{records.data.participants.length} joined this room.</p>
                        </div>
                    </div>
                    {records.data.participants.length ? <div className="admin-table-wrap">
                        <table className="admin-table">
                            <thead><tr><th>Name</th><th>Role</th><th>Joined</th><th>Left</th><th>Removed</th></tr></thead>
                            <tbody>
                                {records.data.participants.map(p => <tr key={p.id}>
                                    <td>{p.display_name}</td>
                                    <td>{p.role}</td>
                                    <td>{p.joined_at ? new Date(p.joined_at).toLocaleString() : '—'}</td>
                                    <td>{p.left_at ? new Date(p.left_at).toLocaleString() : '—'}</td>
                                    <td>{p.removed_at ? new Date(p.removed_at).toLocaleString() : '—'}</td>
                                </tr>)}
                            </tbody>
                        </table>
                    </div> : <p className="muted">No participants.</p>}
                </section>
                <section className="admin-section">
                    <div className="section-heading">
                        <div>
                            <h2><ClipboardList size={18}/> Admission requests</h2>
                            <p>{records.data.admissions.length} requests recorded.</p>
                        </div>
                    </div>
                    {records.data.admissions.length ? <div className="admin-table-wrap">
                        <table className="admin-table">
                            <thead><tr><th>Name</th><th>Status</th><th>Requested</th></tr></thead>
                            <tbody>
                                {records.data.admissions.map(a => <tr key={a.id}>
                                    <td>{a.display_name}</td>
                                    <td><span className={`meeting-status ${a.status}`}>{a.status}</span></td>
                                    <td>{a.created_at ? new Date(a.created_at).toLocaleString() : '—'}</td>
                                </tr>)}
                            </tbody>
                        </table>
                    </div> : <p className="muted">No admission requests.</p>}
                </section>
                <section className="admin-section">
                    <div className="section-heading">
                        <div>
                            <h2><Activity size={18}/> Events</h2>
                            <p>Operational log for this meeting.</p>
                        </div>
                    </div>
                    {records.data.events.length ? <div className="admin-table-wrap">
                        <table className="admin-table">
                            <thead><tr><th>Event</th><th>Details</th><th>Time</th></tr></thead>
                            <tbody>
                                {records.data.events.map(e => <tr key={e.id}>
                                    <td>{e.event_type}</td>
                                    <td className="muted">{JSON.stringify(e.payload)}</td>
                                    <td>{e.created_at ? new Date(e.created_at).toLocaleString() : '—'}</td>
                                </tr>)}
                            </tbody>
                        </table>
                    </div> : <p className="muted">No events.</p>}
                </section>
            </main>
        </div>
    </div>;
}
