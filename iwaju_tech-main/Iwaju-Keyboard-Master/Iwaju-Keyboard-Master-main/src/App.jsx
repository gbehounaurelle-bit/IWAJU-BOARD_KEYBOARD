import { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import TVDisplay from './components/tv/TVDisplay';
import RemoteControl from './components/smartphone/RemoteControl';
import LogsPanel from './components/LogsPanel';
import { logger } from './logger';

const requestFullscreen = () => {
  const root = document.documentElement;
  const request = root.requestFullscreen || root.webkitRequestFullscreen;
  if (request) request.call(root);
};

function App() {
  useEffect(() => {
    logger.info('Keyboard Master app started');
    const onKeyDown = (event) => {
      logger.info('Key pressed', { key: event.key });
      if (event.key === 'f' || event.key === 'F') {
        requestFullscreen();
        return;
      }
      if (event.key === 'Enter') {
        document.activeElement?.click?.();
      }
      if (event.key === 'Escape' || event.key === 'Backspace') {
        window.history.back();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <Router>
      <button className="fullscreen-btn" type="button" tabIndex={0} onClick={requestFullscreen}>
        Plein ecran
      </button>
      <LogsPanel />
      <Routes>
        <Route path="/" element={<TVDisplay />} />
        <Route path="/remote" element={<RemoteControl />} />
        <Route path="*" element={<div>Page non trouvee - 404</div>} />
      </Routes>
    </Router>
  );
}

export default App;
