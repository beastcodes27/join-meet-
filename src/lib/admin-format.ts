/** Display helpers shared by the admin console pages. */

const STATUS_LABELS: Record<string, string> = {
    active: 'Live',
    created: 'Ready',
    scheduled: 'Scheduled',
    ended: 'Ended',
    expired: 'Expired',
    cancelled: 'Cancelled',
    pending: 'Waiting',
    admitted: 'Admitted',
    rejected: 'Declined',
    disabled: 'Disabled',
};

/** Account statuses share some values with meetings ("active") but read differently. */
export function accountStatusLabel(status: string): string {
    return status === 'active' ? 'Active' : statusLabel(status);
}

export function statusLabel(status: string): string {
    return STATUS_LABELS[status] ?? humanize(status);
}

/** "participant_joined" → "Participant joined". */
export function humanize(value: string): string {
    const words = value.replace(/[_.-]+/g, ' ').trim();
    return words.charAt(0).toUpperCase() + words.slice(1);
}

const relative = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
const STEPS: [Intl.RelativeTimeFormatUnit, number][] = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]];

/** "3 hours ago" / "in 2 days"; under a minute is "just now". */
export function timeAgo(iso: string | null | undefined, now = Date.now()): string {
    if (!iso) return '—';
    const seconds = (new Date(iso).getTime() - now) / 1000;
    for (const [unit, size] of STEPS) {
        if (Math.abs(seconds) >= size) return relative.format(Math.round(seconds / size), unit);
    }
    return 'just now';
}

export function fullDate(iso: string | null | undefined): string {
    return iso ? new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—';
}

/** Length between two timestamps as "1h 05m" / "12m" / "40s"; open-ended spans run to now. */
export function duration(from: string | null | undefined, to: string | null | undefined, now = Date.now()): string {
    if (!from) return '—';
    const seconds = Math.max(0, Math.round(((to ? new Date(to).getTime() : now) - new Date(from).getTime()) / 1000));
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (hours) return `${hours}h ${String(minutes).padStart(2, '0')}m`;
    if (minutes) return `${minutes}m`;
    return `${seconds}s`;
}

export function initials(name: string | null | undefined): string {
    const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
    return ((parts[0]?.[0] ?? '?') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

/** Case-insensitive match of a search query against any of the given fields. */
export function matches(query: string, ...fields: (string | null | undefined)[]): boolean {
    const needle = query.trim().toLowerCase();
    return !needle || fields.some(field => field?.toLowerCase().includes(needle));
}
