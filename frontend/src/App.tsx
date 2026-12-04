import { useSyncExternalStore } from "react";
import { monitorarAtividade, sessaoAtiva, sessionEvent } from "./services/api";
import { BrowserRouter, Navigate, Route, Routes, Outlet } from "react-router-dom";
import UsersPage from "./pages/Users/Users";
import Login from "./pages/Login/Login";
import Dashboard from "./pages/Dashboard/Dashboard";
import Clients from "./pages/Clients/Clients";
import Financial from "./pages/Financial/Financial";
import Management from "./pages/Management/Management";

function subscribe(listener: () => void) {
  window.addEventListener(sessionEvent, listener);
  window.addEventListener("storage", listener);
  const stopMonitoring = monitorarAtividade();
  return () => {
    window.removeEventListener(sessionEvent, listener);
    window.removeEventListener("storage", listener);
    stopMonitoring();
  };
}

function ProtectedRoutes() {
  const authenticated = useSyncExternalStore(subscribe, sessaoAtiva);
  return authenticated ? <Outlet /> : <Navigate to="/" replace />;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
          <Route path="/" element={<Login />} />
          <Route element={<ProtectedRoutes />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/clients" element={<Clients />} />
          <Route path="/financial" element={<Financial />} />
          <Route path="/management" element={<Management />} />
          <Route path="/users" element={<UsersPage />} />
          </Route>
          {/* endereço não encontrado */}
          <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;