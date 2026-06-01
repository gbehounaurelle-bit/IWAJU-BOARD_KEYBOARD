import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { logger } from '../../../../logger';
import { keyboardSupabase } from '../../supabaseClient';

const letters = ['a', 'z', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p', 'q', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'm', 'w', 'x', 'c', 'v', 'b', 'n', '.', ',', "'", '-', ' '];
const navKeys = [
  { value: 'UP', label: 'Haut' },
  { value: 'OK', label: 'OK' },
  { value: 'DOWN', label: 'Bas' },
  { value: 'LEFT', label: 'Gauche' },
  { value: 'RIGHT', label: 'Droite' },
  { value: 'Backspace', label: 'Retour' }
];

const createEventId = () => `${Date.now()}-${Math.random().toString(36).slice(2)}`;

function KeyboardRemote() {
  const channelRef = useRef(null);
  const [code, setCode] = useState('');
  const [connected, setConnected] = useState(false);
  const [typedText, setTypedText] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  useEffect(() => () => {
    if (channelRef.current) keyboardSupabase.removeChannel(channelRef.current);
  }, []);

  const join = () => {
    const roomCode = code.trim().toUpperCase();
    logger.info('Platform keyboard remote join', { roomCode });
    keyboardSupabase
      .from('sessions')
      .select('*')
      .eq('room_code', roomCode)
      .single()
      .then(({ data, error: supabaseError }) => {
        if (supabaseError || !data) {
          const message = supabaseError?.message || 'Code invalide';
          setError(message);
          logger.warn('Platform keyboard remote join failed', { roomCode, message });
          return;
        }
        const channel = keyboardSupabase.channel(`platform-keyboard-${roomCode}`).subscribe((realtimeStatus) => {
          logger.info('Platform keyboard remote realtime status', { realtimeStatus, roomCode });
          if (realtimeStatus === 'SUBSCRIBED') setStatus('Connecte au direct');
        });
        channelRef.current = channel;
        setConnected(true);
        setStatus('Connecte');
        setError('');
      })
      .catch((err) => {
        logger.error('Platform keyboard remote join error', err);
        setError(err.message || 'Connexion Supabase impossible');
      });
  };

  const send = (value) => {
    const roomCode = code.trim().toUpperCase();
    const eventId = createEventId();
    logger.info('Platform keyboard remote key', { value, code: roomCode, eventId });

    if (value === 'Backspace') {
      setTypedText((current) => current.slice(0, -1));
    } else if (!['UP', 'DOWN', 'LEFT', 'RIGHT', 'OK'].includes(value)) {
      setTypedText((current) => `${current}${value}`);
    }

    channelRef.current?.send({
      type: 'broadcast',
      event: 'keypress',
      payload: { value, eventId }
    });

    keyboardSupabase
      .from('sessions')
      .update({ last_keypress: value, game_state: { last_keypress_id: eventId } })
      .eq('room_code', roomCode)
      .then(({ error: sendError }) => {
        if (sendError) {
          logger.error('Platform keyboard remote send error', sendError);
          setError(sendError.message || 'Envoi impossible');
          return;
        }
        setStatus('Touche envoyee');
      })
      .catch((err) => {
        logger.error('Platform keyboard remote send failed', err);
        setError(err.message || 'Envoi impossible');
      });
  };

  if (!connected) {
    return (
      <main className="remote-screen">
        <Link to="/" tabIndex={0}>Menu</Link>
        <h1>Controleur IWAJU</h1>
        <input tabIndex={0} value={code} maxLength={4} placeholder="AB12" onChange={(e) => setCode(e.target.value.toUpperCase())} />
        {error ? <p className="error-text">{error}</p> : null}
        <button type="button" tabIndex={0} onClick={join}>Connecter</button>
      </main>
    );
  }

  return (
    <main className="remote-screen keyboard-remote">
      <header><strong>Connecte: {code}</strong><Link to="/" tabIndex={0}>Menu</Link></header>
      <section className="remote-typed-preview" aria-live="polite">
        <span>{status || 'Pret a ecrire'}</span>
        <strong>{typedText || 'Ton texte apparait ici'}</strong>
        {error ? <small>{error}</small> : null}
      </section>
      <section className="key-grid">
        {letters.map((letter) => (
          <button type="button" tabIndex={0} key={letter || 'space'} onClick={() => send(letter)}>
            {letter === ' ' ? 'Espace' : letter}
          </button>
        ))}
      </section>
      <section className="nav-grid">
        {navKeys.map((key) => (
          <button type="button" tabIndex={0} key={key.value} onClick={() => send(key.value)}>
            {key.label}
          </button>
        ))}
      </section>
    </main>
  );
}

export default KeyboardRemote;
