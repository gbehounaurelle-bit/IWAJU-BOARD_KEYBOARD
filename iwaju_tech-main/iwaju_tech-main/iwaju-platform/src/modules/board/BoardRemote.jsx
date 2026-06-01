import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { logger } from '../../logger';
import { boardSupabase } from './supabaseClient';

function BoardRemote() {
  const params = new URLSearchParams(window.location.search);
  const sessionId = params.get('session') || '';
  const canvasRef = useRef(null);
  const channelRef = useRef(null);
  const drawing = useRef(false);
  const colorRef = useRef('#ffffff');
  const sizeRef = useRef(8);
  const eraserRef = useRef(false);
  const [color, setColor] = useState('#ffffff');
  const [size, setSize] = useState(8);
  const [eraserMode, setEraserMode] = useState(false);
  const [connected, setConnected] = useState(false);

  useEffect(() => { colorRef.current = color; }, [color]);
  useEffect(() => { sizeRef.current = size; }, [size]);
  useEffect(() => { eraserRef.current = eraserMode; }, [eraserMode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);
    const channel = boardSupabase.channel(`platform-board-${sessionId}`).subscribe((status) => {
      logger.info('Board remote realtime status', { status, sessionId });
      if (status === 'SUBSCRIBED') setConnected(true);
    });
    channelRef.current = channel;
    return () => {
      window.removeEventListener('resize', resize);
      channel.unsubscribe();
    };
  }, [sessionId]);

  const send = (type, clientX, clientY) => {
    const payload = {
      type,
      x: clientX === undefined ? undefined : clientX / window.innerWidth,
      y: clientY === undefined ? undefined : clientY / window.innerHeight,
      color: eraserRef.current ? '#1a1a1a' : colorRef.current,
      size: eraserRef.current ? sizeRef.current * 3 : sizeRef.current,
    };
    const ctx = canvasRef.current.getContext('2d');
    if (type === 'start') {
      ctx.beginPath();
      ctx.moveTo(clientX, clientY);
      ctx.strokeStyle = payload.color;
      ctx.lineWidth = payload.size;
    }
    if (type === 'move') {
      ctx.lineTo(clientX, clientY);
      ctx.stroke();
    }
    if (type === 'end') ctx.closePath();
    if (type === 'clear') ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    logger.info('Board remote draw action', { type });
    channelRef.current?.send({ type: 'broadcast', event: 'draw', payload });
  };

  return (
    <main className="board-remote">
      <canvas
        ref={canvasRef}
        tabIndex={0}
        onPointerDown={(e) => { drawing.current = true; send('start', e.clientX, e.clientY); }}
        onPointerMove={(e) => { if (drawing.current) send('move', e.clientX, e.clientY); }}
        onPointerUp={() => { if (drawing.current) { drawing.current = false; send('end'); } }}
      />
      <div className={`status-badge ${connected ? 'connected' : 'connecting'}`}>{connected ? 'Connecte' : 'Connexion...'}</div>
      <Link className="remote-menu-link" to="/" tabIndex={0}>Menu</Link>
      <div className="toolbar">
        <input tabIndex={0} type="color" value={color} onChange={(e) => setColor(e.target.value)} />
        <input tabIndex={0} type="range" min="2" max="30" value={size} onChange={(e) => setSize(Number(e.target.value))} />
        <button type="button" tabIndex={0} onClick={() => setEraserMode((value) => !value)}>{eraserMode ? 'Stylo' : 'Gomme'}</button>
        <button type="button" tabIndex={0} onClick={() => send('clear')}>Effacer</button>
      </div>
    </main>
  );
}

export default BoardRemote;
