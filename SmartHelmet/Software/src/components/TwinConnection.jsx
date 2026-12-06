import { useEffect, useRef, useState } from 'react';
import { twinSnapshot } from '../utils/twinState';

export default function TwinConnection({ input }) {
  const [phase, setPhase] = useState('waiting');
  const [session] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get('lifelink-viewer'));
  const enabled = Boolean(window.opener && /^[a-f0-9]{32}$/.test(session || ''));
  const state = useRef(input);
  const pending = useRef(null);
  const connected = useRef(null);

  function send() {
    connected.current?.postMessage(twinSnapshot(state.current));
  }

  useEffect(() => {
    state.current = input;
    connected.current?.postMessage(twinSnapshot(state.current));
  }, [input]);

  useEffect(() => {
    if (!enabled) return undefined;
    function request(event) {
      if (event.source !== window.opener || event.origin !== 'null' ||
          event.data?.type !== 'lifelink.viewer.connect.v1' || event.data.session !== session || event.ports.length !== 1) return;
      if (connected.current) {
        event.ports[0].close();
        return;
      }
      pending.current?.close();
      pending.current = event.ports[0];
      setPhase('ready');
    }
    window.addEventListener('message', request);
    const interval = window.setInterval(() => {
      connected.current?.postMessage(twinSnapshot(state.current));
    }, 2500);
    return () => {
      window.removeEventListener('message', request);
      window.clearInterval(interval);
      pending.current?.close();
      connected.current?.close();
      pending.current = null;
      connected.current = null;
    };
  }, [enabled, session]);

  if (!enabled) return null;

  function changeConnection() {
    if (connected.current) {
      connected.current.postMessage({ type: 'lifelink.viewer.disconnect.v1' });
      connected.current.close();
      connected.current = null;
      setPhase('waiting');
      return;
    }
    if (!pending.current) return;
    connected.current = pending.current;
    pending.current = null;
    setPhase('connected');
    send();
  }

  return (
    <section aria-label="Windows walkthrough connection" style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 12, padding: '10px 14px', marginBottom: 14, background: '#101e2b', color: '#e7f5fb', borderRadius: 6 }}>
      <span>{phase === 'connected' ? 'Windows viewer connected - W001' : 'Share the W001 incident status with the Windows viewer'}</span>
      <button type="button" disabled={phase === 'waiting'} onClick={changeConnection} style={{ padding: '6px 10px', border: '1px solid #4a8398', borderRadius: 4 }}>
        {phase === 'connected' ? 'Disconnect viewer' : phase === 'waiting' ? 'Waiting for viewer' : 'Connect viewer'}
      </button>
    </section>
  );
}
