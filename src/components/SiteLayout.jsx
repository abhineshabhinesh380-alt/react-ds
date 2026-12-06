import { Outlet } from "react-router-dom";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";
import useCatalog from "./useCatalog";

function SiteLayout() {
  const { playlistError, clearPlaylistError } = useCatalog();
  return (
    <div className="app-shell">
      <Sidebar />
      {playlistError && (
        <div className="catalog-toast" role="alert">
          <span>{playlistError}</span>
          <button type="button" onClick={clearPlaylistError} aria-label="Dismiss notification">×</button>
        </div>
      )}
      <div className="main-shell">
        <Navbar />
        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default SiteLayout;
