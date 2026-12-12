import { useAuth } from "../security/AuthContext";

export function Header({ theme, setTheme, micro = false }) {
  const { logout } = useAuth();

  return (
    <header className="app-header">
      <div className="brand">
        <img src="/logo-dismat.jpg" alt="Laboratorio DISMAT" />
        <div>
          <p>LABORATORIO DISMAT</p>
          <small>Sperimentazione sulle Strutture e sui Materiali da Costruzione</small>
        </div>
      </div>

      <div className="header-title">
        <b>{micro ? "Prova di carico su micropalo" : "Prova di carico statica assiale su palo"}</b>
        <span>{micro ? "Visita di collaudo 2 · 11 dicembre 2026" : "Acquisizione letture · prova su minuta · PDF responsive con foto e grafico"}</span>
      </div>

      <div className="header-actions">
        <button
          type="button"
          className="theme-btn"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        >
          {theme === "dark" ? "☀️ Passa al chiaro" : "🌙 Passa allo scuro"}
        </button>

        <button
          type="button"
          className="logout-btn"
          onClick={logout}
        >
          🔒 Esci
        </button>
      </div>
    </header>
  );
}