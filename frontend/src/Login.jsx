import { useState } from "react";
import api from "./api";
import ForgotPassword from "./ForgotPassword";

export default function Login({ portal, onLogin, onRegister }) {
  const isStaff = portal === "staff";
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [forgot, setForgot] = useState(false);
  const [busy, setBusy] = useState(false);
  const [slow, setSlow] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    setSlow(false);
    const timer = setTimeout(() => setSlow(true), 4000);
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    try {
      const res = await api.post("login/", { username, password });
      localStorage.setItem("access", res.data.access);
      localStorage.setItem("refresh", res.data.refresh);
      const me = await api.get("me/");
      const isStaffAccount = me.data.role === "doctor" || me.data.role === "admin";
      if (isStaffAccount !== isStaff) {
        localStorage.removeItem("access");
        localStorage.removeItem("refresh");
        setError(isStaff
          ? "This is a patient account. Please use the Patient login."
          : "This is a staff account. Please use the Staff / Doctor login.");
        return;
      }
      onLogin();
    } catch (err) {
      if (err.response?.status === 401) setError("Wrong username or password");
      else setError("Cannot reach the server. Wait a minute and try again.");
    } finally {
      clearTimeout(timer);
      setBusy(false);
      setSlow(false);
    }
  }

  if (forgot) {
    return <ForgotPassword portal={isStaff ? "staff" : "patient"} onBack={() => setForgot(false)} />;
  }

  return (
    <div className="card auth-box">
      <h2>{isStaff ? "Staff / Doctor login" : "Patient login"}</h2>
      <form onSubmit={handleSubmit}>
        <input placeholder="Username" value={username} onChange={(e) => setUsername(e.target.value)} />
        <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <button type="submit" disabled={busy}>{busy ? "Logging in..." : "Login"}</button>
        {slow && <p className="note">The server is waking up. The first login after a quiet period can take up to a minute. Please wait.</p>}
        {error && <p className="error">{error}</p>}
      </form>
      <p><button className="link-btn" onClick={() => setForgot(true)}>Forgot password?</button></p>
      {!isStaff && (
        <p>New patient? <button className="link-btn" onClick={onRegister}>Create an account</button></p>
      )}
    </div>
  );
}
