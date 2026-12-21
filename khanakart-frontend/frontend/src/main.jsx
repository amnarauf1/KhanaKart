import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { setUnauthorizedHandler } from "./api";
import { ToastProvider, useToast } from "./components/Toast";
import Navbar from "./components/Navbar";
import Auth from "./pages/Auth";
import Customer from "./pages/Customer";
import Owner from "./pages/Owner";
import Rider from "./pages/Rider";
import "./style.css";

function readStoredUser() {
  try {
    const raw = sessionStorage.getItem("user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    sessionStorage.removeItem("user");
    return null;
  }
}

function AppShell() {
  const toast = useToast();
  const [user, setUser] = useState(readStoredUser);

  const login = (u) => {
    sessionStorage.setItem("token", u.token);
    sessionStorage.setItem("user", JSON.stringify(u));
    setUser(u);
  };

  const updateUser = (updated) => {
    const merged = { ...user, ...updated };
    sessionStorage.setItem("user", JSON.stringify(merged));
    setUser(merged);
  };

  const logout = () => {
    sessionStorage.clear();
    setUser(null);
  };

  useEffect(() => {
    setUnauthorizedHandler(() => {
      sessionStorage.clear();
      setUser(null);
      toast?.error("Session expired. Please sign in again.");
    });
  }, [toast]);

  const Page = user && { customer: Customer, owner: Owner, rider: Rider }[user.role];

  return (
    <>
      <Navbar user={user} onLogout={logout} onUserUpdate={updateUser} />
      <main className="page-wrap">
        {Page ? <Page user={user} /> : <Auth onLogin={login} />}
      </main>
    </>
  );
}

createRoot(document.getElementById("root")).render(
  <ToastProvider>
    <AppShell />
  </ToastProvider>
);
