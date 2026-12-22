import { useEffect, useRef, useState } from 'react';
import { ErrorNotice, Spinner } from './ui';
import { useAuth } from '../lib/auth';
import { errorMessage } from '../lib/api';
import { promptOneTap, renderGoogleButton } from '../lib/google';

/** Google's "Continue with Google" button, plus One Tap when the browser already has a Google session. */
export default function GoogleSignIn({ oneTap = true }: { oneTap?: boolean }) {
    const { signInWithGoogle } = useAuth();
    const button = useRef<HTMLDivElement>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        let cancelOneTap: (() => void) | undefined;
        let active = true;
        async function onCredential(credential: string) {
            setBusy(true);
            setError('');
            try {
                await signInWithGoogle(credential);
            }
            catch (e) {
                if (active) setError(errorMessage(e));
            }
            finally {
                if (active) setBusy(false);
            }
        }
        const element = button.current;
        if (!element) return;
        const width = Math.min(360, Math.max(200, Math.floor(element.getBoundingClientRect().width) || 320));
        renderGoogleButton(element, onCredential, width)
            .then(async () => { if (oneTap && active) cancelOneTap = await promptOneTap(onCredential); })
            .catch((e: unknown) => { if (active) setError(errorMessage(e)); });
        return () => {
            active = false;
            cancelOneTap?.();
        };
    }, [oneTap, signInWithGoogle]);

    return <div className="google-sign-in">
        <div ref={button} className="google-button-slot" aria-busy={busy}/>
        {busy && <p className="google-sign-in-status" role="status"><Spinner/> Signing you in…</p>}
        {error && <ErrorNotice>{error}</ErrorNotice>}
    </div>;
}
