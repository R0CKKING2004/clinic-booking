import { useState } from "react";
import api from "./api";
import AuthLayout, { Field } from "./AuthLayout";

export default function ForcePassword({ me, onDone, onLogout }) {
  const [oldPassword, setOldPassword] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (password !== confirm) {
      setError("The two passwords do not match");
      return;
    }
    setBusy(true);
    try {
      await api.post("me/password/", { old_password: oldPassword, new_password: password });
      onDone();
    } catch (err) {
      setError(err.response?.data?.error || "Could not change the password. Try again.");
    }
    setBusy(false);
  }

  return (
    <AuthLayout
      theme={me.role === "admin" ? "admin" : "doctor"}
      title="Set a new password"
      subtitle={`Welcome, ${me.username}. Your temporary password must be changed before you continue.`}
      heading="ONE LAST STEP"
      kicker="SECURE YOUR ACCOUNT"
      text="Choose a new password that only you know. Use it with your Doctor ID or email from now on."
      onBack={onLogout}
    >
      <form onSubmit={submit}>
        <Field icon="key" label="Temporary password" type="password" value={oldPassword}
               onChange={(e) => setOldPassword(e.target.value)} required />
        <Field icon="lock" label="New password (8+ characters)" type="password" value={password}
               onChange={(e) => setPassword(e.target.value)} required />
        <Field icon="lock" label="Confirm new password" type="password" value={confirm}
               onChange={(e) => setConfirm(e.target.value)} required />
        <button type="submit" className="auth-submit" disabled={busy}>{busy ? "Saving..." : "Save and continue"}</button>
        {error && <p className="auth-msg error">{error}</p>}
      </form>
    </AuthLayout>
  );
}
