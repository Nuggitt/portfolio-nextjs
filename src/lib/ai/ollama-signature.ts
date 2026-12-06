export const OLLAMA_SIGNING_SECRET_PATTERN = /^[a-f0-9]{64}$/;
const SIGNATURE = "x-ollama-signature";
const TIMESTAMP = "x-ollama-timestamp";
const MAX_SKEW_SECONDS = 30;
const encoder = new TextEncoder();
const algorithm = { name: "HMAC", hash: "SHA-256" };

function hexBytes(hex: string) {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return bytes;
}

function signedBytes(timestamp: string, body: string) {
  return encoder.encode(`ask-philip-ollama-v1\nPOST\n/api/chat\n${timestamp}\n${body}`);
}

export function createOllamaSigner(secret: string) {
  let key: Promise<CryptoKey> | undefined;
  return async (body: string, now = Date.now()) => {
    const timestamp = String(Math.floor(now / 1000));
    key ??= crypto.subtle.importKey("raw", hexBytes(secret), algorithm, false, ["sign"]);
    const signature = await crypto.subtle.sign("HMAC", await key, signedBytes(timestamp, body));
    let hex = "";
    for (const byte of new Uint8Array(signature)) hex += byte.toString(16).padStart(2, "0");
    return { [TIMESTAMP]: timestamp, [SIGNATURE]: hex };
  };
}

export function readOllamaSignature(headers: Headers, now = Date.now()) {
  const timestamp = headers.get(TIMESTAMP);
  const signature = headers.get(SIGNATURE);
  if (!timestamp || !/^\d{10}$/.test(timestamp) || !signature || !/^[a-f0-9]{64}$/.test(signature)
    || Math.abs(Math.floor(now / 1000) - Number(timestamp)) > MAX_SKEW_SECONDS) return null;
  return { timestamp, signature };
}

export async function verifyOllamaSignature(secret: string, request: { timestamp: string; signature: string }, body: string) {
  if (Math.abs(Math.floor(Date.now() / 1000) - Number(request.timestamp)) > MAX_SKEW_SECONDS) return false;
  const key = await crypto.subtle.importKey("raw", hexBytes(secret), algorithm, false, ["verify"]);
  return crypto.subtle.verify("HMAC", key, hexBytes(request.signature), signedBytes(request.timestamp, body));
}
