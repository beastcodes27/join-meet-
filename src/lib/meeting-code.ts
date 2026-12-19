/** New meetings use 7 characters without look-alikes; meetings created earlier keep 32-character hex codes. */
export const MEETING_CODE = /^(?:[a-hjkmnp-z2-9]{7}|[a-f0-9]{32})$/;

export const isMeetingCode = (value: string) => MEETING_CODE.test(value);

/** Accept a canonical meeting code or a shareable URL; never navigate to an input URL. */
export function parseMeetingCode(input: string): string | null {
    const raw = input.trim();
    try {
        const value = raw.includes('://')
            ? new URL(raw).pathname.split('/').filter(Boolean).at(-1)
            : raw;
        return value && isMeetingCode(value) ? value : null;
    }
    catch {
        return null;
    }
}
