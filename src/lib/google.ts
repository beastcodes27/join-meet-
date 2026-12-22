/** Google Identity Services: the "Sign in with Google" button and One Tap, loaded on demand. */

type CredentialResponse = { credential?: string };
type GoogleId = {
    initialize(options: Record<string, unknown>): void;
    renderButton(element: HTMLElement, options: Record<string, unknown>): void;
    prompt(): void;
    cancel(): void;
    disableAutoSelect(): void;
};
declare global {
    interface Window { google?: { accounts: { id: GoogleId } } }
}

const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;
let loader: Promise<GoogleId> | null = null;
// GIS is initialized once per page; the active screen swaps in its own handler.
let handler: (credential: string) => void = () => { };

export const googleConfigured = Boolean(clientId);

function load(): Promise<GoogleId> {
    if (!clientId) return Promise.reject(new Error('Google sign-in is not configured. Ask the administrator to set the Google client ID.'));
    loader ??= new Promise<GoogleId>((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        script.onload = () => {
            const id = window.google?.accounts.id;
            if (!id) return reject(new Error('Google sign-in could not start. Please reload the page.'));
            id.initialize({
                client_id: clientId,
                callback: (response: CredentialResponse) => { if (response.credential) handler(response.credential); },
                auto_select: false,
                cancel_on_tap_outside: true,
                context: 'signin',
                itp_support: true,
                use_fedcm_for_prompt: true,
            });
            resolve(id);
        };
        script.onerror = () => {
            loader = null;
            reject(new Error('Google sign-in could not load. Check your connection and try again.'));
        };
        document.head.appendChild(script);
    });
    return loader;
}

/** Renders Google's own button into the element. */
export async function renderGoogleButton(element: HTMLElement, onCredential: (credential: string) => void, width = 320): Promise<void> {
    const id = await load();
    handler = onCredential;
    element.replaceChildren();
    id.renderButton(element, { type: 'standard', theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', logo_alignment: 'left', width });
}

/** Shows One Tap, the account chooser in the corner, when the browser has a Google session. */
export async function promptOneTap(onCredential: (credential: string) => void): Promise<() => void> {
    const id = await load();
    handler = onCredential;
    id.prompt();
    return () => id.cancel();
}

/** After sign-out, stops One Tap from signing the same account straight back in. */
export function forgetGoogleSelection(): void {
    window.google?.accounts.id.disableAutoSelect();
}
