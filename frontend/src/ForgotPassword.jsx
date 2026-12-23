import { useState, useEffect } from "react";
import api from "./api";

export default function ForgotPassword({ portal, onBack }) {
  const [step, setStep] = useState("username");
  const [username, setUsername] = useState("");
  const [maskedEmail, setMaskedEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  async function sendCode(e) {
    if (e) e.preventDefault();
    setError("");
    setBusy(true);
    localStorage.removeItem("access");
    try {
      const res = await api.post("password/forgot/", { username, portal });
      setMaskedEmail(res.data.email);
      setStep("otp");
      setWait(60);
    } catch (err) {
      setError(err.response?.data?.error || "Cannot reach the server. Wait a minute and try again.");
    }
    setBusy(false);
  }

  async function reset(e) {
    e.preventDefault();
    setError("");
    if (password !== confirm) {
      setError("The two passwords do not match");
      return;
    }
    setBusy(true);
    try {
      await api.post("password/reset/", { username, portal, otp, new_password: password });
      setStep("done");
    } catch (err) {
      setError(err.response?.data?.error || "Cannot reach the server. Wait a minute and try again.");
    }
    setBusy(false);
  }

  if (step === "done") {
    return (
      <div className="card auth-box">
        <h2>Password changed</h2>
        <p className="success">Your password was updated. You can log in now.</p>
        <button onClick={onBack} style={{ marginLeft: 0 }}>Back to login</button>
      </div>
    );
  }

  if (step === "otp") {
    return (
      <div className="card auth-box">
        <h2>Enter the code</h2>
        <p className="note">We sent a 6-digit code to <b>{maskedEmail}</b>. It is valid for 10 minutes.</p>
        <form onSubmit={reset}>
          <input placeholder="6-digit code" inputMode="numeric" maxLength={6} value={otp}
                 onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} required />
          <input type="password" placeholder="New password (8+ characters)" value={password}
                 onChange={(e) => setPassword(e.target.value)} required />
          <input type="password" placeholder="Confirm new password" value={confirm}
                 onChange={(e) => setConfirm(e.target.value)} required />
          <button type="submit" disabled={busy}>{busy ? "Please wait..." : "Change password"}</button>
          {error && <p className="error">{error}</p>}
        </form>
        <p>
          <button className="link-btn" onClick={sendCode} disabled={wait > 0 || busy}>
            {wait > 0 ? `Send a new code in ${wait}s` : "Send a new code"}
          </button>
        </p>
        <p><button className="link-btn" onClick={onBack}>Back to login</button></p>
      </div>
    );
  }

  return (
    <div className="card auth-box">
      <h2>Forgot password</h2>
      <p className="note">Enter your username. We will email a code to the address saved on your account.</p>
      <form onSubmit={sendCode}>
        <input placeholder="Username" value={username} onChange={(e) => setUsername(e.target.value)} required />
        <button type="submit" disabled={busy}>{busy ? "Sending..." : "Send code"}</button>
        {error && <p className="error">{error}</p>}
      </form>
      <p><button className="link-btn" onClick={onBack}>Back to login</button></p>
    </div>
  );
}
