// Comunicação com o backend do Savora (FastAPI no Render).
// Todas as chamadas levam o token do login; o tempo real chega por SSE em /events.

export const API_URL = (process.env.EXPO_PUBLIC_API_URL || 'https://savora-6m9q.onrender.com').replace(/\/+$/, '');

let token: string | null = null;
let onUnauthorized: (() => void) | null = null;

export const setSessionToken = (value: string | null) => {
  token = value;
};

export const setUnauthorizedHandler = (handler: (() => void) | null) => {
  onUnauthorized = handler;
};

/** fetch com URL base, JSON e Authorization. Um 401 encerra a sessão. */
export async function api(path: string, init: RequestInit = {}): Promise<Response> {
  const headers: Record<string, string> = { ...(init.headers as Record<string, string>) };
  if (init.body && !headers['Content-Type']) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_URL}${path}`, { ...init, headers });
  if (res.status === 401 && token && path !== '/login') onUnauthorized?.();
  return res;
}

/** Lê a mensagem de erro do backend ({ error }) ou devolve a padrão. */
export async function errorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const data = await res.json();
    if (data && typeof data.error === 'string') return data.error;
  } catch {}
  return fallback;
}

export type ServerEvent = {
  type: 'order' | 'print' | string;
  orderId?: number;
  status?: string;
};

/**
 * Canal de eventos (SSE) do restaurante. Usa XMLHttpRequest porque o fetch do
 * React Native não entrega o corpo aos poucos; funciona igual na web.
 * Reconecta sozinho com espera crescente. Devolve a função que encerra o canal.
 */
export function subscribeEvents(onEvent: (event: ServerEvent) => void, onStatus?: (connected: boolean) => void) {
  let xhr: XMLHttpRequest | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let stopped = false;
  let attempt = 0;

  const schedule = () => {
    if (stopped) return;
    const wait = Math.min(30000, 1000 * 2 ** attempt) + Math.random() * 500;
    attempt += 1;
    timer = setTimeout(connect, wait);
  };

  const connect = () => {
    if (stopped || !token) return;
    let read = 0;
    let buffer = '';
    const request = new XMLHttpRequest();
    xhr = request;
    request.open('GET', `${API_URL}/events`);
    request.setRequestHeader('Accept', 'text/event-stream');
    request.setRequestHeader('Authorization', `Bearer ${token}`);

    const consume = () => {
      const text = request.responseText || '';
      buffer += text.slice(read);
      read = text.length;
      buffer = buffer.replace(/\r\n/g, '\n');
      let cut: number;
      while ((cut = buffer.indexOf('\n\n')) >= 0) {
        const block = buffer.slice(0, cut);
        buffer = buffer.slice(cut + 2);
        const data = block
          .split('\n')
          .filter((line) => line.startsWith('data:'))
          .map((line) => line.slice(5).trim())
          .join('');
        if (!data) continue;
        try {
          onEvent(JSON.parse(data));
        } catch {}
      }
    };

    request.onreadystatechange = () => {
      if (request.readyState === 2 && request.status === 200) {
        attempt = 0;
        onStatus?.(true);
      }
    };
    request.onprogress = consume;
    request.onload = () => {
      if (request.status === 200) consume();
      onStatus?.(false);
      if (request.status === 401) {
        onUnauthorized?.();
        return;
      }
      // 200: o servidor encerrou o canal (limite de duração); volta logo.
      if (request.status === 200) attempt = 0;
      schedule();
    };
    request.onerror = () => {
      onStatus?.(false);
      schedule();
    };
    request.send();
  };

  connect();
  return () => {
    stopped = true;
    if (timer) clearTimeout(timer);
    xhr?.abort();
    xhr = null;
  };
}
