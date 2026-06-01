import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import LogsPanel from '../../components/LogsPanel';
import { logger } from '../../logger';
import { boardSupabase } from './supabaseClient';
import QRPanel from './QRPanel';

const getSessionId = () => {
  const params = new URLSearchParams(window.location.search);
  return params.get('session') || Math.random().toString(36).slice(2, 8);
};

function BoardTV() {
  const [sessionId] = useState(() => getSessionId());
  const canvasRef = useRef(null);
  const isDrawing = useRef(false);
  const channelRef = useRef(null);
  const colorRef = useRef('#ffffff');
  const sizeRef = useRef(6);
  const eraserRef = useRef(false);

  const [color, setColor] = useState('#ffffff');
  const [size, setSize] = useState(6);
  const [eraserMode, setEraserMode] = useState(false);
  const [connStatus, setConnStatus] = useState('connecting');

  useEffect(() => { colorRef.current = color; }, [color]);
  useEffect(() => { sizeRef.current = size; }, [size]);
  useEffect(() => { eraserRef.current = eraserMode; }, [eraserMode]);

  const drawPayload = useCallback((payload) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (payload.type === 'clear') {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }
    const x = (payload.x || 0) * canvas.width;
    const y = (payload.y || 0) * canvas.height;
    if (payload.type === 'start') {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.strokeStyle = payload.color;
      ctx.lineWidth = payload.size;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
    }
    if (payload.type === 'move') {
      ctx.lineTo(x, y);
      ctx.stroke();
    }
    if (payload.type === 'end') {
      ctx.closePath();
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      logger.info('Board canvas resized', { size: `${window.innerWidth}x${window.innerHeight}` });
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const channel = boardSupabase
      .channel(`platform-board-${sessionId}`)
      .on('broadcast', { event: 'draw' }, ({ payload }) => drawPayload(payload))
      .subscribe((status) => {
        logger.info('Board realtime status', { status });
        if (status === 'SUBSCRIBED') setConnStatus('connected');
      });
    channelRef.current = channel;

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      channel.unsubscribe();
    };
  }, [drawPayload, sessionId]);

  const sendPoint = (type, clientX, clientY) => {
    const payload = {
      type,
      x: clientX === undefined ? undefined : clientX / window.innerWidth,
      y: clientY === undefined ? undefined : clientY / window.innerHeight,
      color: eraserRef.current ? '#1a1a1a' : colorRef.current,
      size: eraserRef.current ? sizeRef.current * 3 : sizeRef.current,
    };
    logger.info('Board draw action', { type });
    drawPayload(payload);
    channelRef.current?.send({ type: 'broadcast', event: 'draw', payload });
  };

  const clearBoard = () => {
    sendPoint('clear');
  };

  const exportImage = () => {
    const link = document.createElement('a');
    link.download = `iwaju-board-${Date.now()}.png`;
    link.href = canvasRef.current.toDataURL('image/png');
    link.click();
    logger.info('Board exported');
  };

  return (
    <main className="board-screen">
      <canvas
        ref={canvasRef}
        tabIndex={0}
        onPointerDown={(e) => { isDrawing.current = true; sendPoint('start', e.clientX, e.clientY); }}
        onPointerMove={(e) => { if (isDrawing.current) sendPoint('move', e.clientX, e.clientY); }}
        onPointerUp={() => { if (isDrawing.current) { isDrawing.current = false; sendPoint('end'); } }}
      />
      <div className={`status-badge ${connStatus}`}>{connStatus === 'connected' ? `Session: ${sessionId}` : 'Connexion...'}</div>
      <QRPanel sessionId={sessionId} />
      <nav className="top-nav">
        <Link to="/" tabIndex={0}>Menu</Link>
        <Link to={`/board/remote?session=${sessionId}`} tabIndex={0}>Telecommande</Link>
      </nav>
      <div className="toolbar">
        <label>Couleur</label>
        <input tabIndex={0} type="color" value={color} onChange={(e) => setColor(e.target.value)} />
        <label>Epaisseur</label>
        <input tabIndex={0} type="range" min="1" max="30" value={size} onChange={(e) => setSize(Number(e.target.value))} />
        <button type="button" tabIndex={0} onClick={() => setEraserMode((value) => !value)}>{eraserMode ? 'Dessiner' : 'Gomme'}</button>
        <button type="button" tabIndex={0} onClick={clearBoard}>Effacer</button>
        <button type="button" tabIndex={0} onClick={exportImage}>Exporter</button>
      </div>
      <LogsPanel />
    </main>
  );
}

export default BoardTV;
