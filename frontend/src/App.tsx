import { NavLink, Route, Routes } from 'react-router-dom'
import { DashboardPage } from './pages/DashboardPage'
import { GameDetailPage } from './pages/GameDetailPage'
import { SubmitGamePage } from './pages/SubmitGamePage'
import './App.css'

function App() {
  return (
    <div className="app-shell">
      <nav className="top-nav">
        <NavLink to="/" className="brand" end>
          Scythe Stats
        </NavLink>
        <div className="nav-links">
          <NavLink to="/" end>
            Dashboard
          </NavLink>
          <NavLink to="/submit">Submit game</NavLink>
        </div>
      </nav>

      <main className="main">
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/submit" element={<SubmitGamePage />} />
          <Route path="/games/:gameId" element={<GameDetailPage />} />
        </Routes>
      </main>

      <footer className="footer muted">
        Resume project scaffold · CV-assisted scoring coming later · Manual entry works now
      </footer>
    </div>
  )
}

export default App
