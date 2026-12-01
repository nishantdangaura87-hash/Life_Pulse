import { useEffect } from "react";
import { Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Terms from "./pages/Terms";
import Dashboard from "./pages/Dashboard";
import Inventory from "./pages/Inventory";
import Donors from "./pages/Donors";
import Compatibility from "./pages/Compatibility";
import BloodRequests from "./pages/BloodRequests";
import RegisterDonor from "./pages/RegisterDonor";
import Transfers from "./pages/Transfers";
import NotFound from "./pages/NotFound";
import Layout from "./components/layout/Layout";
import AppLayout from "./components/layout/AppLayout";
import ProtectedRoute from "./routes/ProtectedRoutes";
import GuestRoute from "./routes/GuestRoute";
import { api } from "./api/client";

export default function App() {
  useEffect(() => {
    api("/health").then(console.log).catch(console.error);
  }, []);

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/terms" element={<Terms />} />
        <Route element={<GuestRoute />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/inventory" element={<Inventory />} />
          <Route path="/donors" element={<Donors />} />
          <Route path="/donors/new" element={<RegisterDonor />} />
          <Route path="/compatibility" element={<Compatibility />} />
          <Route path="/requests" element={<BloodRequests />} />
          <Route path="/transfers" element={<Transfers />} />
        </Route>
      </Route>
    </Routes>
  );
}
