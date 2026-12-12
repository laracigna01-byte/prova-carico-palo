import { useAuth } from "../security/AuthContext";

export function Header({ theme, setTheme, micro = false, onSwitch }) {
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
        <button type="button" className="switch-test" onClick={()=>{onSwitch();window.scrollTo(0,0)}}>
          {micro ? "← Torna a Palo" : "Passa a Micropali →"}
        </button>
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