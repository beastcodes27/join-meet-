import { useCallback, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PreJoin, type LocalUserChoices } from '@livekit/components-react';
import { ArrowLeft, ShieldCheck, Clock3 } from 'lucide-react';
import { Logo, PageLoading, ErrorNotice, Spinner } from '../components/ui';
import { api, csrf, errorMessage, meetingQuery, reopenMeeting, type Admission, type Meeting } from '../lib/api';
import { useAuth } from '../lib/auth';
import MeetingRoom from '../components/MeetingRoom';
import { MeetingBooking } from '../components/MeetingBooking';
import { NotificationBell } from '../components/NotificationBell';
import { MeetingConnection } from '../components/MeetingConnection';
import { type ConnectionIssue } from '../lib/connection';
import { isMeetingCode } from '../lib/meeting-code';
import '@livekit/components-styles';
type Connection = {
    token: string;
    server_url: string;
    meeting: Meeting;
};
export default function MeetingPage() {
    const { code = '' } = useParams();
    const { user } = useAuth();
    const [choices, setChoices] = useState<LocalUserChoices>();
    const [waiting, setWaiting] = useState(false);
    const [connection, setConnection] = useState<Connection>();
    const [error, setError] = useState('');
    const [closed, setClosed] = useState('');
    const [issue, setIssue] = useState<ConnectionIssue>();
    const handleIssue = useCallback((value: ConnectionIssue) => setIssue(value), []);
    const handleMediaError = useCallback((message: string) => setError(message), []);
    const client = useQueryClient();
    const metadata = useQuery({ ...meetingQuery(code), enabled: isMeetingCode(code), refetchInterval: 5000, retry: false });
    const join = useMutation({ mutationFn: async (values: LocalUserChoices) => { await csrf(); return (await api.post<Connection>(`/api/v1/meetings/${code}/join`, { display_name: values.username.trim() })).data; }, onSuccess: data => { setConnection(data); setIssue(undefined); setWaiting(false); setError(''); }, onError: e => { setWaiting(false); setError(errorMessage(e)); } });
    const admission = useQuery({ queryKey: ['admission', code, choices?.username], queryFn: async () => (await api.post<{
            admission: Admission;
        }>(`/api/v1/meetings/${code}/admission-request`, { display_name: choices?.username.trim() })).data.admission, enabled: waiting, refetchInterval: query => query.state.data?.status === 'pending' ? 3000 : false, retry: false });
    const mediaError = useCallback((e: Error) => setError(`Camera or microphone unavailable: ${e.message}. Check your browser permissions or join with them turned off.`), []);
    const endMessage = closed || (metadata.data?.status === 'ended' ? 'The host has ended this meeting.' : metadata.data && new Date(metadata.data.expires_at) < new Date() ? 'This meeting has expired.' : '');
    async function request(values: LocalUserChoices) {
        if (!values.username.trim() || values.username.trim().length > 80) {
            setError('Enter a display name between 1 and 80 characters.');
            return;
        }
        setError('');
        setChoices(values);
        if (metadata.data?.is_host || metadata.data?.access_mode === 'open' || (metadata.data?.access_mode === 'signed_in' && user)) {
            join.mutate(values);
            return;
        }
        if (metadata.data?.access_mode === 'signed_in' && !user) {
            setError('This meeting is limited to signed-in accounts. Sign in to join.');
            return;
        }
        try {
            await csrf();
            setWaiting(true);
        }
        catch (e) {
            setError(errorMessage(e));
        }
    }
    const meeting = metadata.data ?? connection?.meeting;
    const closedForGood = !!metadata.data && (metadata.data.status === 'ended' || new Date(metadata.data.expires_at) < new Date());
    const reopen = useMutation({ mutationFn: () => reopenMeeting(code), onSuccess: m => { client.setQueryData(['meeting', code], m); setClosed(''); setConnection(undefined); setIssue(undefined); setWaiting(false); setError(''); }, onError: e => setError(errorMessage(e)) });
    // Admission polling stops after approval; joining remains an explicit action to avoid duplicate token requests.
    if (endMessage)
        return <main className="meeting-exit">
        <Logo />
        <h1>
            {endMessage}
        </h1>
        <p>{metadata.data?.is_host && closedForGood ? 'You can reopen it with the same link. Everyone will need to be admitted again.' : 'Thanks for being part of the conversation.'}</p>
        {error && <ErrorNotice>{error}</ErrorNotice>}
        {metadata.data?.is_host && closedForGood && <button className="button" disabled={reopen.isPending} onClick={() => reopen.mutate()}>{reopen.isPending ? 'Reopening…' : 'Reopen meeting'}</button>}
        <Link className={metadata.data?.is_host && closedForGood ? 'text-link' : 'button'} to={user ? '/dashboard' : '/'}>Return {user ? 'to dashboard' : 'home'}</Link>
    </main>;
    if (!isMeetingCode(code) || (metadata.isError && !meeting))
        return <main className="meeting-exit">
        <Logo />
        <h1>We couldn’t open that meeting.</h1>
        <ErrorNotice>
            {metadata.error ? errorMessage(metadata.error) : 'The meeting code is invalid. Ask your host for the full link.'}
        </ErrorNotice>
        <Link to="/">Return home</Link>
    </main>;
    if (!meeting)
        return <PageLoading />;
    if (meeting.scheduled_at && !meeting.can_join) return <main className="prejoin-page"><header className="nav wrap"><Logo/><NotificationBell/></header><MeetingBooking meeting={meeting}/></main>;
    if (issue) return <main className="meeting-exit">
        <Logo/><h1>{issue.message}</h1><p>Connection status: {issue.code.replaceAll('_', ' ').toLowerCase()}</p>
        {error && <ErrorNotice>{error}</ErrorNotice>}
        {issue.retry && choices && <button className="button" disabled={join.isPending} onClick={() => join.mutate(choices)}>{join.isPending ? 'Reconnecting…' : 'Reconnect to meeting'}</button>}
        <Link to={user ? '/dashboard' : '/'}>Return {user ? 'to dashboard' : 'home'}</Link>
    </main>;
    if (connection && choices) return <MeetingConnection token={connection.token} serverUrl={connection.server_url} choices={choices} onIssue={handleIssue} onMediaError={handleMediaError}>
        <MeetingRoom meeting={meeting} code={code} error={metadata.isError ? 'Meeting details could not refresh. You can keep using the call.' : error} onLeave={() => setClosed('You left the meeting.')}/>
    </MeetingConnection>;
    return <main className="prejoin-page">
        <header className="nav wrap">
            <Logo />
            <Link className="text-link" to={user ? '/dashboard' : '/'}><ArrowLeft size={16}/> Go back</Link>
        </header>
        <div className="prejoin-content">
            <div>
                <span className="eyebrow">A MOMENT BEFORE YOU CONNECT</span>
                <h1>Ready when you are.</h1>
                <p>Check your camera and microphone. Get comfortable.</p>
            </div>
            <div className="prejoin-card">
                <div className="prejoin-preview" data-lk-theme="default">
                    {!waiting && !join.isPending ? <PreJoin defaults={{ username: user?.name ?? '', audioEnabled: false, videoEnabled: false }} persistUserChoices={false} onSubmit={request} onError={mediaError} onValidate={values => !!values.username.trim() && values.username.trim().length <= 80} joinLabel={meeting.is_host ? 'Enter meeting' : meeting.access_mode === 'open' ? 'Join meeting' : meeting.access_mode === 'signed_in' && !user ? 'Sign in to join' : 'Ask to join'} userLabel="Your display name"/> : <div className="waiting-state">
                        <Clock3 size={44}/>
                        <h2>
                            {join.isPending ? 'Connecting you…' : admission.data?.status === 'approved' ? 'You’re welcome to join.' : admission.data?.status === 'rejected' ? 'Your request was declined.' : 'Your host will be with you soon.'}
                        </h2>
                        <p>
                            {admission.data?.status === 'approved' ? 'Your camera and microphone settings are ready.' : admission.data?.status === 'rejected' ? 'Contact the host if you think this was a mistake.' : 'Keep this page open while your host reviews your request.'}
                        </p>
                        {admission.data?.status === 'approved' && choices && <button className="button" onClick={() => join.mutate(choices)} disabled={join.isPending}>Join meeting</button>}
                        {admission.isError && <ErrorNotice>
                            {errorMessage(admission.error)} 
                            <button onClick={() => admission.refetch()}>Try again</button>
                        </ErrorNotice>}
                        {!join.isPending && admission.data?.status !== 'approved' && admission.data?.status !== 'rejected' && <Spinner />}
                        <button className="text-link" onClick={() => setWaiting(false)} disabled={join.isPending}>Back to device settings</button>
                    </div>}
                </div>
                <aside className="prejoin-info">
                    <span className="feature-icon">
                        <ShieldCheck />
                    </span>
                    <h2>
                        {meeting.title}
                    </h2>
                    <p>Hosted by <b>
                            {meeting.host.name}
                        </b></p>
                    <div className="prejoin-detail">
                        <span>Meeting access</span>
                        <b>
                            {meeting.locked ? 'Locked by host' : meeting.access_mode === 'open' ? 'Anyone with the link' : meeting.access_mode === 'signed_in' ? 'Signed-in accounts only' : 'Host approval required'}
                        </b>
                    </div>
                    <div className="prejoin-detail">
                        <span>Room capacity</span>
                        <b>{meeting.max_participants} people</b>
                    </div>
                    <div className="prejoin-detail">
                        <span>Privacy</span>
                        <b>No recording in this MVP</b>
                    </div>
                    <small>Your camera and microphone start off. Enable them in the preview when you’re ready.</small>
                    {meeting.access_mode === 'signed_in' && !user && <Link className="button secondary small prejoin-signin" to={`/login?returnTo=${encodeURIComponent('/m/' + code)}`}>Sign in to join this meeting</Link>}
                </aside>
            </div>
            {error && <ErrorNotice>
                {error}
            </ErrorNotice>}
        </div>
    </main>;
}
