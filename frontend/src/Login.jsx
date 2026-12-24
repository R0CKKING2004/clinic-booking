import { useState } from "react";
import api from "./api";
import AuthLayout, { Field } from "./AuthLayout";
import ForgotPassword from "./ForgotPassword";

const COPY = {
  patient: { subtitle: "Welcome back. Log in to book and manage your appointments.", heading: "WELCOME BACK", kicker: "YOUR HEALTH, ON TIME", text: "Pick a doctor, choose a free slot and get your token number in a minute." },
  doctor: { subtitle: "Log in to manage your slots, patients and appointments.", heading: "HELLO, DOCTOR", kicker: "VAIRAM HOSPITAL TEAM", text: "Manage your slots, appointments and patients in one place." },
  admin: { subtitle: "Log in to manage the hospital.", heading: "ADMIN ACCESS", kicker: "HOSPITAL MANAGEMENT", text: "Manage doctors, patients, staff IDs, appointments and revenue." },
};

export default function Login({ portal, onLogin, onRegister, onRegisterStaff, onBack }) {
  const LABEL = { patient: "Patient", doctor: "Doctor", admin: "Admin" };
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
      const role = me.data.role;
      if (role !== portal) {
        localStorage.removeItem("access");
        localStorage.removeItem("refresh");
        setError(`This is a ${role} account. Please use the ${LABEL[role]} login.`);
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
    return <ForgotPassword portal={portal} onBack={() => setForgot(false)} />;
  }

  return (
    <AuthLayout
      theme={portal}
      title={`${LABEL[portal]} login`}
      subtitle={COPY[portal].subtitle}
      heading={COPY[portal].heading}
      kicker={COPY[portal].kicker}
      text={COPY[portal].text}
      onBack={onBack}
    >
      <form onSubmit={handleSubmit}>
        <Field icon="user" label="Username" name="username" value={username} autoComplete="username"
               onChange={(e) => setUsername(e.target.value)} required />
        <Field icon="lock" label="Password" name="password" type="password" value={password} autoComplete="current-password"
               onChange={(e) => setPassword(e.target.value)} required />
        <div className="auth-row">
          <button type="button" className="auth-link" onClick={() => setForgot(true)}>Forgot password?</button>
        </div>
        <button type="submit" className="auth-submit" disabled={busy}>{busy ? "Logging in..." : "Login"}</button>
        {slow && <p className="auth-msg note">The server is waking up. The first login after a quiet period can take up to a minute. Please wait.</p>}
        {error && <p className="auth-msg error">{error}</p>}
      </form>
      {portal === "doctor" && (
        <p className="auth-switch">New doctor? <button className="auth-link" onClick={onRegisterStaff}>Register with your staff ID</button></p>
      )}
      {portal === "patient" && (
        <p className="auth-switch">New patient? <button className="auth-link" onClick={onRegister}>Create an account</button></p>
      )}
      {portal === "admin" && <p className="auth-switch">Admin accounts are created by the hospital owner.</p>}
    </AuthLayout>
  );
}
