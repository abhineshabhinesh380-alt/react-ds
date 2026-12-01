import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import "./App.css";
import "./pages/home.css";
import CatalogProvider from "./components/CatalogProvider";
import SiteLayout from "./components/SiteLayout";
import Home from "./pages/Home";
import Login from "./pages/Login";
import MovieDetails from "./pages/MovieDetails";
import Movies from "./pages/Movies";
import MyPlaylist from "./pages/MyPlaylist";
import Profile from "./pages/Profile";
import Search from "./pages/Search";
import Shuffle from "./pages/Shuffle";
import Signup from "./pages/Signup";
import Trending from "./pages/Trending";
import TVShows from "./pages/TVShows";

function CatalogLayout() {
  return (
    <CatalogProvider>
      <SiteLayout />
    </CatalogProvider>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<CatalogLayout />}>
          <Route path="/" element={<Navigate to="/home" replace />} />
          <Route path="/home" element={<Home />} />
          <Route path="/search" element={<Search />} />
          <Route path="/movies" element={<Movies />} />
          <Route path="/tv-shows" element={<TVShows />} />
          <Route path="/trending" element={<Trending />} />
          <Route path="/playlist" element={<MyPlaylist />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/shuffle" element={<Shuffle />} />
          <Route path="/movie/:id" element={<MovieDetails />} />
          <Route path="/featured" element={<Navigate to="/movies" replace />} />
        </Route>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="*" element={<Navigate to="/home" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
