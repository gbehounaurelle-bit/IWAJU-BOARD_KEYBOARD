import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import LogsPanel from '../../../../components/LogsPanel';
import { logger } from '../../../../logger';
import { keyboardSupabase } from '../../supabaseClient';
import { generateRoomCode } from '../../utils/generateCode';

function KeyboardTV() {
  const seenKeypressesRef = useRef(new Set());
  const phrases = useMemo(() => [
    'Iwaju Tech est le futur.',
    'Le developpement web est un art.',
    'React et Supabase sont puissants.',
    'Comprendre avant de coder est essentiel.',
    'Un code lisible est un code utile.'
  ], []);

  const [roomCode, setRoomCode] = useState('');
  const [targetText, setTargetText] = useState(() => phrases[Math.floor(Math.random() * phrases.length)]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [errors, setErrors] = useState(0);
  const [typed, setTyped] = useState(0);
  const [typedText, setTypedText] = useState('');
  const [lastKey, setLastKey] = useState('');
  const [startTime, setStartTime] = useState(null);
  const [elapsed, setElapsed] = useState(0);
  const [finished, setFinished] = useState(false);
  const [status, setStatus] = useState('Connexion Supabase');
  const [connectionError, setConnectionError] = useState('');

  useEffect(() => {
    if (!startTime || finished) return undefined;
    const interval = setInterval(() => setElapsed(Math.floor((Date.now() - startTime) / 1000)), 1000);
    return () => clearInterval(interval);
  }, [finished, startTime]);

  const resetGame = useCallback(() => {
    setTargetText(phrases[Math.floor(Math.random() * phrases.length)]);
    setCurrentIndex(0);
    setErrors(0);
    setTyped(0);
    setTypedText('');
    setLastKey('');
    setElapsed(0);
    setStartTime(null);
    setFinished(false);
    logger.info('Keyboard phrase reset');
  }, [phrases]);

  const handleInput = useCallback((char) => {
    const key = String(char).toUpperCase();
    logger.info('Keyboard TV input', { key });
    if (finished) {
      if (key === 'OK') resetGame();
      return;
    }
    if (['UP', 'DOWN', 'LEFT', 'RIGHT'].includes(key)) return;
    if (key === 'OK') return;

    if (key === 'BACKSPACE') {
      setTypedText((value) => value.slice(0, -1));
      setCurrentIndex((index) => Math.max(0, index - 1));
      setLastKey('Retour');
      return;
    }

    setLastKey(char === ' ' ? 'Espace' : char);
    setTypedText((value) => `${value}${char}`);
    setTyped((value) => value + 1);
    setCurrentIndex((index) => {
      if (!startTime) setStartTime(Date.now());
      if (String(char).toLocaleLowerCase('fr-FR') === String(targetText[index]).toLocaleLowerCase('fr-FR')) {
        const next = index + 1;
        if (next === targetText.length) {
          setFinished(true);
          logger.info('Keyboard phrase finished', { typed: next, errors });
        }
        return next;
      }
      if (char !== 'Backspace') setErrors((value) => value + 1);
      return index;
    });
  }, [errors, finished, resetGame, startTime, targetText]);

  const handleRemoteInput = useCallback((value, eventId) => {
    if (eventId) {
      if (seenKeypressesRef.current.has(eventId)) return;
      seenKeypressesRef.current.add(eventId);
      if (seenKeypressesRef.current.size > 80) {
        seenKeypressesRef.current = new Set(Array.from(seenKeypressesRef.current).slice(-40));
      }
    }
    handleInput(value);
  }, [handleInput]);

  useEffect(() => {
    const code = generateRoomCode();
    logger.info('Creating platform keyboard session', { code });
    keyboardSupabase
      .from('sessions')
      .insert([{ room_code: code, game_state: { status: 'waiting', wpm: 0 } }])
      .then(({ error }) => {
        if (error) {
          logger.error('Platform keyboard session error', error);
          setStatus('Supabase indisponible');
          setConnectionError(error.message || 'Creation de session impossible');
          return;
        }
        setRoomCode(code);
        setStatus('Session prete');
      })
      .catch((err) => {
        logger.error('Platform keyboard init failed', err);
        setStatus('Supabase indisponible');
        setConnectionError(err.message || 'Connexion impossible');
      });
  }, []);

  useEffect(() => {
    if (!roomCode) return undefined;
    const channel = keyboardSupabase
      .channel(`platform-keyboard-${roomCode}`)
      .on('broadcast', { event: 'keypress' }, ({ payload }) => {
        if (payload?.value) handleRemoteInput(payload.value, payload.eventId);
      })
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'sessions',
        filter: `room_code=eq.${roomCode}`
      }, (payload) => {
        if (payload.new.last_keypress) {
          handleRemoteInput(payload.new.last_keypress, payload.new.game_state?.last_keypress_id);
        }
      })
      .subscribe((realtimeStatus) => logger.info('Keyboard realtime status', { realtimeStatus }));

    return () => {
      keyboardSupabase.removeChannel(channel);
    };
  }, [handleRemoteInput, roomCode]);

  const minutes = elapsed > 0 ? elapsed / 60 : 0;
  const wpm = minutes ? Math.round((currentIndex / 5) / minutes) : 0;
  const accuracy = typed ? Math.max(0, Math.round(((typed - errors) / typed) * 100)) : 100;

  return (
    <main className="module-screen keyboard-screen">
      <nav className="top-nav">
        <Link to="/" tabIndex={0}>Menu</Link>
        <Link to="/keyboard-master/remote" tabIndex={0}>Telecommande</Link>
      </nav>
      <section className="keyboard-header">
        <h1>Maitre du clavier</h1>
        <div className="room-code"><span>{status}</span><strong>{roomCode || '----'}</strong></div>
      </section>
      {connectionError ? (
        <p className="error-text">
          {connectionError}
        </p>
      ) : null}
      <section className="typing-card">
        <p>
          {targetText.split('').map((char, index) => (
            <span className={index < currentIndex ? 'typed' : index === currentIndex ? 'current' : ''} key={`${char}-${index}`}>
              {char === ' ' ? '\u00A0' : char}
            </span>
          ))}
        </p>
      </section>
      <section className="typed-preview" aria-live="polite">
        <span>Texte saisi</span>
        <strong>{typedText || 'En attente de frappe...'}</strong>
        <small>Derniere touche: {lastKey || 'aucune'}</small>
      </section>
      <section className="stats-row">
        <div><strong>{wpm}</strong><span>Mots/min</span></div>
        <div><strong>{accuracy}%</strong><span>Precision</span></div>
        <div><strong>{elapsed}s</strong><span>Temps</span></div>
      </section>
      <button className="primary-action" type="button" tabIndex={0} onClick={resetGame}>
        Nouvelle phrase
      </button>
      {finished ? <p className="finish-text">Termine. Appuie sur OK ou Entrer pour recommencer.</p> : null}
      <LogsPanel />
    </main>
  );
}

export default KeyboardTV;
