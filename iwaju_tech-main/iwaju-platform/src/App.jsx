import { useEffect } from 'react';
import { Link, Route, Routes, useNavigate } from 'react-router-dom';
import HomeMenu from './components/HomeMenu';
import KeyboardTV from './modules/keyboard-master/components/tv/KeyboardTV';
import KeyboardRemote from './modules/keyboard-master/components/smartphone/KeyboardRemote';
import BoardTV from './modules/board/BoardTV';
import BoardRemote from './modules/board/BoardRemote';
import { logger } from './logger';

const requestFullscreen = () => {
  const root = document.documentElement;
  const request = root.requestFullscreen || root.webkitRequestFullscreen;
  if (request) request.call(root);
};

function App() {
  const navigate = useNavigate();

  useEffect(() => {
    logger.info('IWAJU Platform started');
    const onKeyDown = (event) => {
      logger.info('Platform key pressed', { key: event.key });
      if (event.key === 'f' || event.key === 'F') {
        requestFullscreen();
      }
      if ((event.key === 'Escape' || event.key === 'Backspace') && window.location.pathname !== '/') {
        navigate('/');
      }
      if (event.key === 'Enter') {
        document.activeElement?.click?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [navigate]);

  return (
    <Routes>
      <Route path="/" element={<HomeMenu />} />
      <Route path="/keyboard-master" element={<KeyboardTV />} />
      <Route path="/keyboard-master/remote" element={<KeyboardRemote />} />
      <Route path="/board" element={<BoardTV />} />
      <Route path="/board/remote" element={<BoardRemote />} />
      <Route path="*" element={<div className="not-found"><h1>Page introuvable</h1><Link to="/">Retour menu</Link></div>} />
    </Routes>
  );
}

export default App;
