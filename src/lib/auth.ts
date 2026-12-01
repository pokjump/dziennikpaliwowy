export const AUTH_COOKIE = "dp_auth";
export const AUTH_COOKIE_MAX_AGE = 400 * 24 * 60 * 60;

const encoder = new TextEncoder();

export function getAppPassword(): string | undefined {
    return process.env.APP_PASSWORD || undefined;
}

export async function sessionToken(password: string): Promise<string> {
    const key = await crypto.subtle.importKey(
        "raw",
        encoder.encode(password),
        { name: "HMAC", hash: "SHA-256" },
        false,
        ["sign"]
    );
    const signature = await crypto.subtle.sign("HMAC", key, encoder.encode("dziennikpaliwowy-session-v1"));
    return Array.from(new Uint8Array(signature), (b) => b.toString(16).padStart(2, "0")).join("");
}

export function safeEqual(a: string, b: string): boolean {
    if (a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return diff === 0;
}

export async function isValidSession(cookie: string | undefined, password: string): Promise<boolean> {
    if (!cookie) return false;
    return safeEqual(cookie, await sessionToken(password));
}
