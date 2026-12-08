const WS_BASE_URL =
  process.env.NEXT_PUBLIC_WS_URL?.replace(/\/$/, "") || "wss://hatsune-backend-8owt.onrender.com";

export type WebSocketStatus = "disconnected" | "connecting" | "connected" | "error";

export function buildWebSocketUrl(path: string): string {
  return `${WS_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
