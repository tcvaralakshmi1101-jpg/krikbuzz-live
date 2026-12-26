const baseUrl = import.meta.env.VITE_WS_URL || 'ws://localhost:5000';

export function connectMatchSocket({ matchId = 'demo', token, onMessage, onStatus }) {
  let socket;
  let disposed = false;
  let retry = 0;
  let timer;
  const key = `krikbuzz-seq-${matchId}`;
  const open = async () => {
    if (disposed) return;
    const since = Number(localStorage.getItem(key) || 0);
    onStatus?.('connecting');
    let tokenValue;
    try { tokenValue = typeof token === 'function' ? await token() : token; }
    catch (_error) {
      onStatus?.('reconnecting');
      timer = setTimeout(open, Math.min(1000 * (2 ** retry++), 15000));
      return;
    }
    if (disposed) return;
    const url = new URL('/ws', baseUrl);
    url.searchParams.set('matchId', matchId);
    url.searchParams.set('since', String(since));
    if (tokenValue) url.searchParams.set('token', tokenValue);
    socket = new WebSocket(url);
    socket.onopen = () => { retry = 0; onStatus?.('connected'); };
    socket.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        if (message.type === 'ball' && Number.isInteger(message.seq)) {
          const last = Number(localStorage.getItem(key) || 0);
          if (message.seq <= last) return;
          localStorage.setItem(key, String(message.seq));
        }
        onMessage?.(message);
      } catch (_error) { /* Ignore malformed frames and keep the live connection. */ }
    };
    socket.onerror = () => onStatus?.('error');
    socket.onclose = () => {
      if (disposed) return;
      onStatus?.('reconnecting');
      const delay = Math.min(1000 * (2 ** retry++), 15000);
      timer = setTimeout(open, delay);
    };
  };
  open();
  return () => { disposed = true; clearTimeout(timer); socket?.close(); };
}
