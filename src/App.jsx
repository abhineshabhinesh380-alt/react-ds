import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import "./App.css";
import "./pages/home.css";
import AuthProvider from "./components/AuthProvider";
import CatalogProvider from "./components/CatalogProvider";
import SiteLayout from "./components/SiteLayout";
import Home from "./pages/Home";
import Login from "./pages/Login";
import ForgotPassword from "./pages/ForgotPassword";
import MovieDetails from "./pages/MovieDetails";
import Movies from "./pages/Movies";
import Games from "./pages/Games";
import MyPlaylist from "./pages/MyPlaylist";
import Profile from "./pages/Profile";
import Search from "./pages/Search";
import Shuffle from "./pages/Shuffle";
import Signup from "./pages/Signup";
import Trending from "./pages/Trending";
import TVShows from "./pages/TVShows";
import Children from "./pages/Children";
import VerifyOtp from "./pages/VerifyOtp";
import Membership from "./pages/Membership";
import MockGateway from "./pages/MockGateway";
import PaymentMethods from "./pages/PaymentMethods";
import PaymentResult from "./pages/PaymentResult";
import ResetPassword from "./pages/ResetPassword";
import useAuth from "./components/useAuth";

function CatalogLayout() {
  const { user } = useAuth();
  return (
    <CatalogProvider key={user?.id || "guest"}>
      <SiteLayout />
    </CatalogProvider>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<CatalogLayout />}>
            <Route path="/" element={<Navigate to="/home" replace />} />
            <Route path="/home" element={<Home />} />
            <Route path="/search" element={<Search />} />
            <Route path="/movies" element={<Movies />} />
            <Route path="/games" element={<Games />} />
            <Route path="/tv-shows" element={<TVShows />} />
            <Route path="/children" element={<Children />} />
            <Route path="/trending" element={<Trending />} />
            <Route path="/playlist" element={<MyPlaylist />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/membership" element={<Membership />} />
            <Route path="/mockgateway" element={<MockGateway />} />
            <Route path="/payment-methods" element={<PaymentMethods />} />
            <Route path="/payment-result" element={<PaymentResult />} />
            <Route path="/shuffle" element={<Shuffle />} />
            <Route path="/movie/:id" element={<MovieDetails />} />
            <Route path="/featured" element={<Navigate to="/movies" replace />} />
          </Route>
          <Route path="/login" element={<Login />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/verify-otp" element={<VerifyOtp />} />
          <Route path="*" element={<Navigate to="/home" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
