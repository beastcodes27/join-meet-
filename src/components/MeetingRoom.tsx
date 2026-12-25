import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { GridLayout, ParticipantTile, RoomAudioRenderer, StartAudio, TrackToggle, MediaDeviceMenu, useConnectionState, useIsSpeaking, useParticipants, useRoomContext, useTrackRefContext, useTracks } from '@livekit/components-react';
import { ConnectionState, Track, type Participant } from 'livekit-client';
import { useQuery } from '@tanstack/react-query';
import { Video, MonitorUp, Maximize2, Minimize2, Users, MessageSquare, Copy, Info, Phone, LockKeyhole, X, Check, Ban, LogOut } from 'lucide-react';
import { api, csrf, errorMessage, type Admission, type Meeting, type Member } from '../lib/api';
import { Modal, ErrorNotice, useToast } from './ui';
import { MeetingChat } from './MeetingChat';
import { NotificationBell } from './NotificationBell';
import { useInCallChat } from '../hooks/useInCallChat';
export default function MeetingRoom({ meeting, code, error, onLeave }: {
    meeting: Meeting;
    code: string;
    error: string;
    onLeave: () => void;
}) {
    const room = useRoomContext();
    const state = useConnectionState();
    const participants = useParticipants();
    const toast = useToast();
    const tracks = useTracks([{ source: Track.Source.Camera, withPlaceholder: true }, { source: Track.Source.ScreenShare, withPlaceholder: false }], { onlySubscribed: false });
    const screenShares = tracks.filter(track => track.source === Track.Source.ScreenShare);
    const cameras = tracks.filter(track => track.source === Track.Source.Camera);
    const mainShare = screenShares.find(track => track.participant.isLocal) ?? screenShares[0];
    const stripTracks = mainShare ? [...screenShares.filter(track => track !== mainShare), ...cameras] : cameras;
    const [panel, setPanel] = useState<'people' | 'chat' | null>(null);
    const chat = useInCallChat(panel === 'chat');
    const chatButton = useRef<HTMLButtonElement>(null);
    const [info, setInfo] = useState(false);
    const [end, setEnd] = useState(false);
    const [busy, setBusy] = useState(false);
    const [actionError, setActionError] = useState('');
    const [removeTarget, setRemoveTarget] = useState<Member>();
    const host = useQuery({ queryKey: ['participants', code], queryFn: async () => (await api.get<{
            participants: Member[];
            admissions: Admission[];
        }>(`/api/v1/meetings/${code}/participants`)).data, enabled: meeting.is_host, refetchInterval: 3000 });
    async function action(name: string, payload: object = {}) {
        setBusy(true);
        setActionError('');
        try {
            await csrf();
            await api.post(`/api/v1/meetings/${code}/${name}`, payload);
            await host.refetch();
            return true;
        }
        catch (e) {
            setActionError(errorMessage(e));
            return false;
        }
        finally {
            setBusy(false);
        }
    }
    async function leave() {
        setBusy(true);
        try {
            await csrf();
            await api.post(`/api/v1/meetings/${code}/leave`);
        }
        catch (e) {
            toast(errorMessage(e));
        }
        finally {
            await room.disconnect();
            onLeave();
        }
    }
    async function endMeeting() {
        if (await action('end')) {
            await room.disconnect();
            onLeave();
        }
    }
    async function copy() {
        try {
            await navigator.clipboard.writeText(meeting.share_url);
            toast('Meeting link copied.');
        }
        catch {
            setInfo(true);
        }
    }
    const pending = host.data?.admissions.length ?? 0;
    return <>
        <header className="room-header">
            <div className="room-title">
                <span className="room-brand">
                    <Video size={21}/>
                </span>
                <div>
                    <h1>
                        {meeting.title}
                    </h1>
                    <p><span className={`status-dot ${state !== ConnectionState.Connected ? 'warning' : ''}`}/>{state} · {participants.length} {participants.length === 1 ? 'person' : 'people'}</p>
                </div>
            </div>
            <div>
                <NotificationBell/>
                <button className="room-button" onClick={copy}>
                    <Copy size={17}/>
                    <span>Copy invite</span>
                </button>
                <button className="room-button icon-button" aria-label="Meeting information" onClick={() => setInfo(true)}>
                    <Info size={20}/>
                </button>
            </div>
        </header>
        {state !== ConnectionState.Connected && <div className="connection-banner" role="status">
            {state === ConnectionState.Reconnecting ? 'Connection interrupted. Reconnecting automatically…' : 'Connecting to your meeting…'}
        </div>}
        {(error || actionError) && <ErrorNotice>
            {actionError || error}
        </ErrorNotice>}
        {pending > 0 && panel !== 'people' && <button className="admission-banner" onClick={() => setPanel('people')}>{pending} {pending === 1 ? 'person is' : 'people are'} waiting. Review requests <ArrowIcon /></button>}
        <div className="room-body">
            <div className="video-stage">
                {mainShare ? <div className="stage-spotlight">
                    <PresenterStage presenter={mainShare.participant}>
                        <div className="tile-wrap">
                            <ParticipantTile trackRef={mainShare}/>
                            <SpeakingBadge participant={mainShare.participant}/>
                        </div>
                    </PresenterStage>
                    <div className="stage-strip" aria-label="Participants">
                        {stripTracks.map((track, index) => <div className="tile-wrap" key={`${track.participant.identity}-${track.source}-${index}`}>
                            <ParticipantTile trackRef={track}/>
                            <SpeakingBadge participant={track.participant}/>
                        </div>)}
                    </div>
                </div> : <GridLayout tracks={tracks} className="video-grid">
                    <SpeakingTile />
                </GridLayout>}
                <RoomAudioRenderer />
                <StartAudio label="Enable meeting audio"/>
            </div>
            {panel && <aside className={`room-panel ${panel === 'chat' ? 'room-chat-panel' : ''}`} id="meeting-side-panel">
                <div className="section-heading">
                    <h2>
                        {panel === 'people' ? 'People' : 'In-meeting chat'}
                    </h2>
                    <button className="icon-button" aria-label="Close panel" onClick={() => { if (panel === 'chat') chatButton.current?.focus(); setPanel(null); }}>
                        <X size={20}/>
                    </button>
                </div>
                {panel === 'chat' ? <MeetingChat chat={chat}/> : <div className="people-content">
                    {meeting.is_host && <>
                        <h3>Waiting room <span>
                                {pending}
                            </span></h3>
                        {host.isError && <ErrorNotice>
                            {errorMessage(host.error)}
                        </ErrorNotice>}
                        {host.data?.admissions.map(a => <div className="admission-row" key={a.id}>
                            <span>
                                {a.display_name}
                            </span>
                            <button className="icon-button" disabled={busy} aria-label={`Admit ${a.display_name}`} onClick={() => action('admit', { admission_id: a.id })}>
                                <Check size={18}/>
                            </button>
                            <button className="icon-button" disabled={busy} aria-label={`Reject ${a.display_name}`} onClick={() => action('reject', { admission_id: a.id })}>
                                <Ban size={17}/>
                            </button>
                        </div>)}
                        {pending === 0 && <p className="muted">No one is waiting.</p>}
                        <button className="room-button lock-button" disabled={busy} onClick={() => action('access', { locked: !meeting.locked })}>
                            <LockKeyhole size={17}/>
                            {meeting.locked ? 'Unlock meeting' : 'Lock meeting'}
                        </button>
                    </>}
                    <h3>In this meeting · {participants.length}</h3>
                    {participants.map(p => <div className="participant-row" key={p.identity}>
                        <span className="user-avatar">
                            {(p.name || p.identity).charAt(0).toUpperCase()}
                        </span>
                        <span>
                            {p.name || p.identity}
                            {p.isLocal ? ' (you)' : ''}
                        </span>
                        <SpeakingBadge participant={p}/>
                        {meeting.is_host && !p.isLocal && <button className="icon-button" aria-label={`Remove ${p.name}`} disabled={busy} onClick={() => {
                            const member = host.data?.participants.find(m => m.identity === p.identity);
                            if (member)
                                setRemoveTarget(member);
                        }}>
                            <LogOut size={17}/>
                        </button>}
                    </div>)}
                </div>}
            </aside>}
        </div>
        <span className="sr-only" role="status" aria-live="polite">{chat.unread > 0 ? `${chat.unread} unread chat messages` : ''}</span>
        <footer className="room-toolbar">
            <div className="toolbar-meta">
                <span>JOIN MEETING</span>
                <small>by DevTZ</small>
            </div>
            <div className="primary-controls">
                <div className="device-control">
                    <TrackToggle source={Track.Source.Microphone} showIcon aria-label="Microphone">
                        <span>Mic</span>
                    </TrackToggle>
                    <MediaDeviceMenu kind="audioinput" aria-label="Choose microphone"/>
                </div>
                <div className="device-control">
                    <TrackToggle source={Track.Source.Camera} showIcon aria-label="Camera">
                        <span>Camera</span>
                    </TrackToggle>
                    <MediaDeviceMenu kind="videoinput" aria-label="Choose camera"/>
                </div>
                <TrackToggle source={Track.Source.ScreenShare} showIcon aria-label="Share screen">
                    <span>Share screen</span>
                </TrackToggle>
                <button className={`room-button ${panel === 'people' ? 'selected' : ''}`} aria-label={`People${pending ? `, ${pending} waiting` : ''}`} aria-pressed={panel === 'people'} onClick={() => setPanel(panel === 'people' ? null : 'people')}>
                    <Users size={20}/>
                    <span>People{pending ? ` (${pending})` : ''}</span>
                </button>
                <button ref={chatButton} className={`room-button chat-toggle ${panel === 'chat' ? 'selected' : ''}`} aria-label={`Chat${chat.unread ? `, ${chat.unread} unread messages` : ''}`} aria-pressed={panel === 'chat'} aria-expanded={panel === 'chat'} aria-controls="meeting-side-panel" onClick={() => setPanel(panel === 'chat' ? null : 'chat')}>
                    <MessageSquare size={20}/>
                    <span>Chat</span>
                    {chat.unread > 0 && <span className="chat-unread" aria-hidden="true">{chat.unread > 99 ? '99+' : chat.unread}</span>}
                </button>
            </div>
            <div className="leave-controls">
                {meeting.is_host && <button className="end-button" onClick={() => setEnd(true)} disabled={busy} aria-label="End meeting for everyone"><span className="end-long">End for all</span><span className="end-short">End</span></button>}
                <button className="leave-button" onClick={leave} disabled={busy} aria-label="Leave meeting">
                    <Phone size={19}/>
                    <span>Leave</span>
                </button>
            </div>
        </footer>
        {info && <Modal title="Meeting details" onClose={() => setInfo(false)}>
            <dl className="meeting-details">
                <dt>Title</dt>
                <dd>
                    {meeting.title}
                </dd>
                <dt>Host</dt>
                <dd>
                    {meeting.host.name}
                </dd>
                <dt>People here</dt>
                <dd>
                    {participants.length}
                </dd>
                <dt>Meeting ID</dt>
                <dd>
                    {code}
                </dd>
                <dt>Shareable link</dt>
                <dd>
                    <a href={meeting.share_url}>
                        {meeting.share_url}
                    </a>
                </dd>
            </dl>
            <button className="button" onClick={copy}><Copy size={17}/> Copy link</button>
            <p className="muted">Guests need host approval. Chat is not saved.</p>
        </Modal>}
        {end && <Modal title="End this meeting for everyone?" onClose={() => setEnd(false)}>
            <p>Everyone will be disconnected and this link will close to new joins.</p>
            {actionError && <ErrorNotice>
                {actionError}
            </ErrorNotice>}
            <div className="dialog-actions">
                <button className="button secondary" onClick={() => setEnd(false)}>Keep meeting open</button>
                <button className="button danger" onClick={endMeeting} disabled={busy}>End for everyone</button>
            </div>
        </Modal>}
        {removeTarget && <Modal title={`Remove ${removeTarget.display_name}?`} onClose={() => setRemoveTarget(undefined)}>
            <p>This participant will be disconnected and their current admission will be revoked.</p>
            <div className="dialog-actions">
                <button className="button secondary" onClick={() => setRemoveTarget(undefined)}>Cancel</button>
                <button className="button danger" disabled={busy} onClick={async () => {
                if (await action('remove', { identity: removeTarget.identity }))
                    setRemoveTarget(undefined);
            }}>Remove participant</button>
            </div>
            {actionError && <ErrorNotice>
                {actionError}
            </ErrorNotice>}
        </Modal>}
    </>;
}
/**
 * The presenter's screen, with a full-screen toggle (button, double-click, Esc to leave).
 * Browsers without element full screen (iPhone Safari) get a fixed overlay that fills the window.
 */
function PresenterStage({ presenter, children }: { presenter: Participant; children: ReactNode }) {
    const stage = useRef<HTMLDivElement>(null);
    const [native, setNative] = useState(false);
    const [overlay, setOverlay] = useState(false);
    const full = native || overlay;
    const name = presenter.name || presenter.identity;

    useEffect(() => {
        const sync = () => setNative(fullscreenElement() === stage.current && stage.current !== null);
        document.addEventListener('fullscreenchange', sync);
        document.addEventListener('webkitfullscreenchange', sync);
        return () => {
            document.removeEventListener('fullscreenchange', sync);
            document.removeEventListener('webkitfullscreenchange', sync);
        };
    }, []);

    useEffect(() => {
        if (!overlay) return;
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOverlay(false); };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [overlay]);

    // Leaving the room view (presenter stops sharing) must not strand the page in full screen.
    useEffect(() => () => { if (fullscreenElement()) void exitFullscreen(); }, []);

    const toggle = useCallback(async () => {
        const el = stage.current;
        if (!el) return;
        if (overlay) return setOverlay(false);
        if (native) return void exitFullscreen();
        try {
            await requestFullscreen(el);
        }
        catch {
            setOverlay(true);
        }
    }, [native, overlay]);

    return <div ref={stage} className={`stage-main ${full ? 'is-fullscreen' : ''} ${overlay ? 'stage-overlay' : ''}`} onDoubleClick={() => void toggle()}>
        {children}
        <button type="button" className="stage-fullscreen-button" onClick={() => void toggle()} onDoubleClick={e => e.stopPropagation()} aria-label={full ? 'Exit full screen' : `Show ${name}'s screen full screen`} title={full ? 'Exit full screen (Esc)' : 'Full screen'}>
            {full ? <Minimize2 size={18}/> : <Maximize2 size={18}/>}
            <span>{full ? 'Exit full screen' : 'Full screen'}</span>
        </button>
    </div>;
}
type WebkitDocument = Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => Promise<void> };
type WebkitElement = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> };
function fullscreenElement() {
    const doc = document as WebkitDocument;
    return doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
}
async function requestFullscreen(el: WebkitElement) {
    if (el.requestFullscreen) return el.requestFullscreen();
    if (el.webkitRequestFullscreen) return el.webkitRequestFullscreen();
    throw new Error('Full screen is not supported');
}
async function exitFullscreen() {
    const doc = document as WebkitDocument;
    if (doc.exitFullscreen) return doc.exitFullscreen();
    return doc.webkitExitFullscreen?.();
}
function ArrowIcon() { return <MonitorUp size={15}/>; }
function SpeakingBadge({ participant }: {
    participant: Participant;
}) {
    const speaking = useIsSpeaking(participant);
    if (!speaking)
        return null;
    return <span className="speaking-badge" aria-hidden="true">
        <span/>
        <span/>
        <span/>
    </span>;
}
function SpeakingTile() {
    const trackRef = useTrackRefContext();
    return <div className="tile-wrap">
        <ParticipantTile/>
        <SpeakingBadge participant={trackRef.participant}/>
    </div>;
}
