import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, ShieldCheck, Users, Video } from 'lucide-react';
import { Logo } from './ui';
import { useAuth } from '../lib/auth';
import { initials } from '../lib/admin-format';

export type AdminSection = 'meetings' | 'users';

const NAV: { id: AdminSection; label: string; to: string; icon: ReactNode }[] = [
    { id: 'meetings', label: 'Meetings', to: '/admin', icon: <Video size={19}/> },
    { id: 'users', label: 'Users', to: '/admin?tab=users', icon: <Users size={19}/> },
];

/** Sidebar, sticky header and phone tab bar shared by every admin console page. */
export function AdminLayout({ section, crumb, actions, children }: {
    section: AdminSection;
    crumb: string;
    actions?: ReactNode;
    children: ReactNode;
}) {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    return <div className="dashboard admin-dashboard">
        <aside className="sidebar">
            <Logo />
            <span className="sidebar-label">ADMINISTRATION</span>
            <nav aria-label="Administration">
                {NAV.map(item => <Link key={item.id} to={item.to} className={`sidebar-item ${section === item.id ? 'active' : ''}`} aria-current={section === item.id ? 'page' : undefined}>
                    {item.icon} {item.label}
                </Link>)}
            </nav>
            <div className="sidebar-bottom">
                <ShieldCheck />
                <b>Supervision console</b>
                <p>Review meeting records and account activity across the platform.</p>
                <small>Join Meeting · DevTZ</small>
            </div>
        </aside>
        <div className="dashboard-body">
            <header className="dashboard-header admin-header">
                <span className="admin-crumb">Admin <span className="muted">/ {crumb}</span></span>
                <div className="dashboard-account">
                    {actions}
                    <span className="admin-badge"><ShieldCheck size={13}/> Admin</span>
                    {user && <details className="profile-menu">
                        <summary>
                            <span className="user-avatar">{initials(user.name)}</span>
                            <span className="admin-profile-name">{user.name}</span>
                        </summary>
                        <div>
                            <p>{user.email}</p>
                            <button onClick={() => { void logout(); navigate('/admin'); }}><LogOut size={16}/> Sign out</button>
                        </div>
                    </details>}
                </div>
            </header>
            <nav className="admin-tabs" aria-label="Administration">
                {NAV.map(item => <Link key={item.id} to={item.to} className={section === item.id ? 'active' : ''} aria-current={section === item.id ? 'page' : undefined}>
                    {item.icon} {item.label}
                </Link>)}
            </nav>
            <main className="dashboard-content admin-content">{children}</main>
        </div>
    </div>;
}

/** `live` adds the pulsing dot, for meetings and people currently in a call. */
export function StatusPill({ status, label, live = false }: { status: string; label: string; live?: boolean }) {
    return <span className={`meeting-status admin-status ${status}`}>{live && <i className="live-dot" aria-hidden="true"/>}{label}</span>;
}

export function StatCard({ icon, label, value, hint }: { icon: ReactNode; label: string; value: ReactNode; hint?: ReactNode }) {
    return <div className="admin-stat">
        <span className="admin-stat-icon">{icon}</span>
        <div>
            <span className="admin-stat-label">{label}</span>
            <strong className="admin-stat-value">{value}</strong>
            {hint && <span className="admin-stat-hint">{hint}</span>}
        </div>
    </div>;
}
