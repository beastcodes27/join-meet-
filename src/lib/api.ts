import axios from 'axios';
export const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '', withCredentials: true, withXSRFToken: true, headers: { Accept: 'application/json' }, timeout: 15000 });
export async function csrf() { await api.get('/sanctum/csrf-cookie'); }
export function errorMessage(error: unknown): string {
    if (axios.isAxiosError(error)) {
        const data = error.response?.data as { message?: string; errors?: Record<string, string[]> } | undefined;
        const firstValidationError = data?.errors && Object.values(data.errors)[0]?.[0];
        return firstValidationError || data?.message || (error.response?.status === 419 ? 'Your session expired. Refresh and try again.' : 'Cannot reach Join Meeting. Check your connection and try again.');
    }
    return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}
export type User = {
    id: number;
    name: string;
    username?: string | null;
    email: string;
    avatar: string | null;
    is_admin?: boolean;
};
export type Meeting = {
    uuid: string;
    meeting_code: string;
    title: string;
    status: 'created' | 'scheduled' | 'active' | 'ended';
    locked: boolean;
    access_mode: 'open' | 'approval' | 'signed_in';
    max_participants: number;
    host: {
        name: string;
    };
    is_host: boolean;
    share_url: string;
    expires_at: string;
    created_at: string;
    scheduled_at: string | null;
    timezone: string;
    duration_minutes: number;
    booking_count: number;
    is_booked: boolean;
    can_join: boolean;
    email_reminder_mode: 'preview' | 'delivery' | 'unavailable';
};
export type Reminder = { id: string; read_at: string | null; created_at: string; data: { title: string; body: string; meeting_code: string; scheduled_at: string; timezone: string } };
export type NotificationResponse = { notifications: Reminder[]; unread_count: number; email_reminder_mode: Meeting['email_reminder_mode'] };
export const notificationQuery = (userId?: number) => ({ queryKey: ['notifications', userId], queryFn: async () => (await api.get<NotificationResponse>('/api/v1/notifications')).data, enabled: !!userId, refetchInterval: 30000 });
export type Admission = {
    id: number;
    participant_identifier: string;
    display_name: string;
    status: 'pending' | 'approved' | 'rejected';
};
export type Member = {
    id: number;
    identity: string;
    display_name: string;
    role: string;
    left_at: string | null;
    removed_at: string | null;
};
/** Host-only: brings an ended or expired meeting back under the same code. */
export async function reopenMeeting(code: string): Promise<Meeting> {
    await csrf();
    return (await api.post<{ meeting: Meeting }>(`/api/v1/meetings/${encodeURIComponent(code)}/reopen`)).data.meeting;
}
export const meetingQuery = (code: string) => ({ queryKey: ['meeting', code], queryFn: async () => (await api.get<{
        meeting: Meeting;
    }>(`/api/v1/meetings/${encodeURIComponent(code)}`)).data.meeting });
export type AdminMeeting = {
    meeting_code: string;
    title: string;
    status: string;
    access_mode: string;
    locked: boolean;
    max_participants: number;
    host: { id: number; name: string; email: string; username: string | null } | null;
    scheduled_at: string | null;
    started_at: string | null;
    ended_at: string | null;
    expires_at: string;
    created_at: string;
    participants_count: number;
    admissions_count: number;
    bookings_count: number;
};
export type AdminMeetingRecord = {
    meeting: {
        meeting_code: string;
        title: string;
        status: string;
        access_mode: string;
        locked: boolean;
        max_participants: number;
        timezone: string;
        duration_minutes: number;
        host: { id: number; name: string; email: string; username: string | null } | null;
        scheduled_at: string | null;
        started_at: string | null;
        ended_at: string | null;
        expires_at: string;
        created_at: string;
    };
    participants: { id: number; display_name: string; role: string; joined_at: string | null; left_at: string | null; removed_at: string | null }[];
    admissions: { id: number; display_name: string; status: string; created_at: string }[];
    bookings: { id: number; user: { id: number; name: string; email: string } | null; timezone: string; cancelled_at: string | null; created_at: string }[];
    events: { id: number; event_type: string; payload: Record<string, unknown>; created_at: string }[];
};
export type AdminUser = {
    id: number;
    name: string;
    username: string | null;
    email: string;
    status: string;
    is_admin: boolean;
    meetings_count: number;
    created_at: string;
};
export const adminMeetingsQuery = () => ({ queryKey: ['admin', 'meetings'], queryFn: async () => (await api.get<{ meetings: AdminMeeting[] }>('/api/v1/admin/meetings')).data.meetings });
export const adminMeetingRecordsQuery = (code: string) => ({ queryKey: ['admin', 'meeting', code], queryFn: async () => (await api.get<AdminMeetingRecord>(`/api/v1/admin/meetings/${encodeURIComponent(code)}/records`)).data });
export const adminUsersQuery = () => ({ queryKey: ['admin', 'users'], queryFn: async () => (await api.get<{ users: AdminUser[] }>('/api/v1/admin/users')).data.users });
