import { useState } from "react";
import api from "./api";
import AuthLayout, { Field } from "./AuthLayout";

export default function Register({ onSwitch, onBack }) {
  const [form, setForm] = useState({ username: "", email: "", phone: "", password: "" });
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  function change(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    try {
      await api.post("signup/", form);
      setDone(true);
    } catch (err) {
      const data = err.response?.data;
      setError(typeof data === "object" && data
        ? Object.values(data).flat().join(" ")
        : "Cannot reach the server. Wait a minute and try again.");
    }
    setBusy(false);
  }

  return (
    <AuthLayout
      title={done ? "Account created" : "Create account"}
      subtitle={done ? "Your patient account is ready." : "It takes a minute. Free to join."}
      heading="HELLO, FRIEND"
      kicker="START YOUR CARE JOURNEY"
      text="Create your patient account to book appointments with our doctors."
      onBack={onBack}
    >
      {done ? (
        <div>
          <p className="auth-msg success">You can now log in with your username and password.</p>
          <button className="auth-submit" onClick={onSwitch}>Go to login</button>
        </div>
      ) : (
        <div>
          <form onSubmit={submit}>
            <Field icon="user" label="Username" name="username" value={form.username} onChange={change} required />
            <Field icon="mail" label="Email" name="email" type="email" value={form.email} onChange={change} required />
            <Field icon="phone" label="Phone (optional)" name="phone" value={form.phone} onChange={change} />
            <Field icon="lock" label="Password (8+ characters)" name="password" type="password" value={form.password} onChange={change} required />
            <button type="submit" className="auth-submit" disabled={busy}>{busy ? "Creating..." : "Create account"}</button>
            {error && <p className="auth-msg error">{error}</p>}
          </form>
          <p className="auth-switch">Already have an account? <button className="auth-link" onClick={onSwitch}>Sign in</button></p>
        </div>
      )}
    </AuthLayout>
  );
}
