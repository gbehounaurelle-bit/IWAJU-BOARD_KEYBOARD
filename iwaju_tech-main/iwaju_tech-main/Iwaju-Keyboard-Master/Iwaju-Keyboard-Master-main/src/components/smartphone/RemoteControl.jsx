import { useState } from 'react';
import { supabase } from '../../../supabaseClient';
import Keyboard from './Keyboard';
import { logger } from '../../logger';

const RemoteControl = () => {
    const [inputCode, setInputCode] = useState('');
    const [isConnected, setIsConnected] = useState(false);
    const [roomCode, setRoomCode] = useState('');
    const [error, setError] = useState('');

    const handleJoin = () => {
        setError('');
        const code = inputCode.trim();
        logger.info('Keyboard remote join attempt', { code });

        supabase
            .from('sessions')
            .select('*')
            .eq('room_code', code)
            .single()
            .then(({ data, error: supabaseError }) => {
                if (supabaseError || !data) {
                    logger.warn('Keyboard remote join failed', { code, error: supabaseError?.message });
                    setError("Code invalide. Verifie l'ecran TV.");
                    return;
                }

                logger.info('Keyboard remote connected', { code });
                setRoomCode(code);
                setIsConnected(true);
            })
            .catch((err) => {
                logger.error('Keyboard remote join error', err);
                setError('Connexion impossible.');
            });
    };

    if (isConnected) {
        return <Keyboard roomCode={roomCode} />;
    }

    return (
        <div
            style={{
                height: '100vh',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'center',
                background: '#0d0f18',
                color: '#fff',
                fontFamily: 'system-ui'
            }}
        >
            <h2 style={{ marginBottom: 10 }}>IWAJU Controller</h2>
            <p style={{ opacity: 0.6 }}>Entre le code affiche sur la TV</p>

            <input
                tabIndex={0}
                value={inputCode}
                onChange={(e) => setInputCode(e.target.value.toUpperCase())}
                maxLength={4}
                placeholder="AB12"
                style={{
                    marginTop: 20,
                    fontSize: '2rem',
                    textAlign: 'center',
                    width: 180,
                    padding: 14,
                    borderRadius: 10,
                    border: '1px solid #333',
                    background: '#111',
                    color: '#fff'
                }}
            />

            {error && <p style={{ color: '#ff6b6b' }}>{error}</p>}

            <button
                tabIndex={0}
                onClick={handleJoin}
                style={{
                    marginTop: 20,
                    padding: '16px 32px',
                    borderRadius: 10,
                    background: '#5715a2',
                    color: '#fff',
                    border: 'none',
                    fontWeight: 600
                }}
            >
                Connecter
            </button>
        </div>
    );
};

export default RemoteControl;
