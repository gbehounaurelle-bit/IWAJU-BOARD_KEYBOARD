import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../../../supabaseClient';
import { generateRoomCode } from '../../utils/generateCode';
import { logger } from '../../logger';

const TVDisplay = () => {
    const phrases = useMemo(() => [
        "Iwaju Tech est le futur.",
        "Le developpement web est un art.",
        "React et Supabase sont puissants.",
        "La programmation demande de la rigueur.",
        "Le code propre est durable.",
        "Un bon developpeur apprend chaque jour.",
        "La perseverance fait la difference.",
        "Le travail en equipe ameliore les projets.",
        "Comprendre avant de coder est essentiel.",
        "Les erreurs font partie de l apprentissage.",
        "La logique est la base de tout programme.",
        "Un projet bien structure est plus facile a maintenir.",
        "La pratique reguliere ameliore les competences.",
        "Un bon design rend une application agreable.",
        "La simplicite est souvent la meilleure solution.",
        "Tester son code evite beaucoup de problemes.",
        "La curiosite pousse a progresser.",
        "Chaque bug est une opportunite d apprendre.",
        "Le developpement demande du temps et de la patience.",
        "Un code lisible est un code utile."
    ], []);

    const [roomCode, setRoomCode] = useState(null);
    const [loading, setLoading] = useState(true);
    const [gameState, setGameState] = useState('playing');
    const [targetText, setTargetText] = useState('');
    const [currentIndex, setCurrentIndex] = useState(0);
    const [errors, setErrors] = useState(0);
    const [totalCharsTyped, setTotalCharsTyped] = useState(0);
    const [startTime, setStartTime] = useState(null);
    const [wpm, setWpm] = useState(0);
    const [elapsed, setElapsed] = useState(0);
    const [focusedButton, setFocusedButton] = useState(0);
    const [restartFocused, setRestartFocused] = useState(false);

    useEffect(() => {
        if (gameState !== 'playing' || !startTime) return undefined;
        const interval = setInterval(() => setElapsed(Math.floor((Date.now() - startTime) / 1000)), 1000);
        return () => clearInterval(interval);
    }, [gameState, startTime]);

    const formattedTime = `${String(Math.floor(elapsed / 60)).padStart(2, '0')}:${String(elapsed % 60).padStart(2, '0')}`;
    const accuracy = totalCharsTyped > 0 ? Math.round(((totalCharsTyped - errors) / totalCharsTyped) * 100) : 100;

    const resetGame = useCallback(() => {
        setTargetText(phrases[Math.floor(Math.random() * phrases.length)]);
        setCurrentIndex(0);
        setErrors(0);
        setWpm(0);
        setStartTime(null);
        setTotalCharsTyped(0);
        setElapsed(0);
        setGameState('playing');
        setFocusedButton(0);
        setRestartFocused(false);
        logger.info('Keyboard game reset');
    }, [phrases]);

    useEffect(() => {
        const initSession = () => {
            const code = generateRoomCode();
            setTargetText(phrases[Math.floor(Math.random() * phrases.length)]);
            logger.info('Creating keyboard session', { code });
            supabase
                .from('sessions')
                .insert([{ room_code: code, game_state: { status: 'waiting', wpm: 0 } }])
                .then(({ error }) => {
                    if (error) {
                        logger.error('Keyboard session creation failed', error);
                        setLoading(false);
                        return;
                    }
                    logger.info('Keyboard session created', { code });
                    setRoomCode(code);
                    setLoading(false);
                })
                .catch((err) => {
                    logger.error('Keyboard session creation failed', err);
                    setLoading(false);
                });
        };
        initSession();
    }, [phrases]);

    const handleInput = useCallback((char) => {
        const key = char.toUpperCase();

        if (gameState === 'finished') {
            if (['LEFT', 'RIGHT', 'UP', 'DOWN'].includes(key)) {
                setFocusedButton((value) => (value === 0 ? 1 : 0));
            } else if (key === 'OK') {
                focusedButton === 0 ? resetGame() : window.location.reload();
            }
            return;
        }

        if (gameState !== 'playing') return;

        if (['UP', 'DOWN'].includes(key)) {
            setRestartFocused((value) => !value);
            return;
        }

        if (key === 'OK') {
            if (restartFocused) resetGame();
            return;
        }

        if (['LEFT', 'RIGHT'].includes(key)) return;

        setTotalCharsTyped((value) => value + 1);
        setCurrentIndex((prevIndex) => {
            const expectedChar = targetText[prevIndex];
            if (char === expectedChar) {
                const nextIndex = prevIndex + 1;
                if (prevIndex === 0 && !startTime) setStartTime(Date.now());
                if (startTime) {
                    const minutes = (Date.now() - startTime) / 60000;
                    setWpm(Math.round((nextIndex / 5) / minutes) || 0);
                }
                if (nextIndex === targetText.length) setGameState('finished');
                return nextIndex;
            }
            if (char !== 'Backspace') setErrors((value) => value + 1);
            return prevIndex;
        });
    }, [focusedButton, gameState, resetGame, restartFocused, startTime, targetText]);

    useEffect(() => {
        if (!roomCode) return undefined;
        const channel = supabase
            .channel('tv-room')
            .on('postgres_changes', {
                event: 'UPDATE',
                schema: 'public',
                table: 'sessions',
                filter: `room_code=eq.${roomCode}`
            }, (payload) => {
                const key = payload.new.last_keypress;
                if (key) {
                    logger.info('Keyboard realtime key received', { key });
                    handleInput(key);
                }
            })
            .subscribe((status) => logger.info('Keyboard realtime status', { status }));
        return () => supabase.removeChannel(channel);
    }, [handleInput, roomCode]);

    if (loading) {
        return (
            <main className="km-screen km-loading">
                <p>Initialisation de la session...</p>
            </main>
        );
    }

    if (gameState === 'finished') {
        return (
            <main className="km-screen">
                <section className="km-finish">
                    <p className="km-eyebrow">Session terminee</p>
                    <h1>Beau travail</h1>
                    <div className="km-stats">
                        <div><strong>{wpm}</strong><span>WPM</span></div>
                        <div><strong>{accuracy}%</strong><span>Precision</span></div>
                        <div><strong>{formattedTime}</strong><span>Temps</span></div>
                    </div>
                    <div className="km-actions">
                        <button className={focusedButton === 0 ? 'is-focused' : ''} type="button" tabIndex={0} onClick={resetGame}>
                            Nouvelle phrase
                        </button>
                        <button className={focusedButton === 1 ? 'is-focused' : ''} type="button" tabIndex={0} onClick={() => window.location.reload()}>
                            Recharger
                        </button>
                    </div>
                </section>
            </main>
        );
    }

    return (
        <main className="km-screen">
            <header className="km-header">
                <div>
                    <p className="km-eyebrow">Iwaju Keyboard Master</p>
                    <h1>Mode TV</h1>
                </div>
                <div className="km-code">
                    <span>Code mobile</span>
                    <strong>{roomCode}</strong>
                </div>
            </header>

            <section className="km-phrase" aria-label="Phrase a taper">
                <p>
                    {targetText.split('').map((char, index) => {
                        const display = char === ' ' ? '\u00A0' : char;
                        if (index < currentIndex) return <span className="typed" key={`${char}-${index}`}>{display}</span>;
                        if (index === currentIndex) return <span className="current" key={`${char}-${index}`}>{display}</span>;
                        return <span key={`${char}-${index}`}>{display}</span>;
                    })}
                </p>
            </section>

            <footer className="km-footer">
                <div className="km-stats">
                    <div><strong>{wpm}</strong><span>WPM</span></div>
                    <div><strong>{accuracy}%</strong><span>Precision</span></div>
                    <div><strong>{formattedTime}</strong><span>Temps</span></div>
                </div>
                <button
                    className={restartFocused ? 'is-focused' : ''}
                    type="button"
                    tabIndex={0}
                    onClick={resetGame}
                >
                    Changer de phrase
                </button>
            </footer>
        </main>
    );
};

export default TVDisplay;
