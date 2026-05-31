import { Link } from 'react-router-dom';
import LogsPanel from './LogsPanel';

const requestFullscreen = () => {
  const root = document.documentElement;
  const request = root.requestFullscreen || root.webkitRequestFullscreen;
  if (request) request.call(root);
};

function HomeMenu() {
  return (
    <main className="home-menu">
      <button className="fullscreen-button" type="button" tabIndex={0} onClick={requestFullscreen}>
        Plein ecran
      </button>
      <section className="home-content">
        <p className="kicker">Console tele</p>
        <h1>Plateforme IWAJU</h1>
        <div className="module-grid">
          <Link className="module-card" tabIndex={0} to="/keyboard-master">
            <span className="module-icon">KM</span>
            <strong>Maitre du clavier</strong>
            <small>Jeu de frappe synchronise avec un controle mobile</small>
          </Link>
          <Link className="module-card" tabIndex={0} to="/board">
            <span className="module-icon">IB</span>
            <strong>Tableau IWAJU</strong>
            <small>Tableau partage pour dessiner en temps reel</small>
          </Link>
        </div>
      </section>
      <LogsPanel />
    </main>
  );
}

export default HomeMenu;
