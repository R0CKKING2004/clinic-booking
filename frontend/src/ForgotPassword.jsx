import { useState, useEffect } from "react";
import api from "./api";
import AuthLayout, { Field } from "./AuthLayout";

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
    localStorage.removeItem("refresh");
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

  const art = {
    heading: "NO WORRIES",
    kicker: "WE WILL HELP YOU GET BACK IN",
    text: "We email a 6-digit code to the address saved on your account. It is valid for 10 minutes.",
    onBack,
    theme: portal === "staff" ? "doctor" : portal,
  };

  if (step === "done") {
    return (
      <AuthLayout title="Password changed" subtitle="Your password was updated." {...art}>
        <p className="auth-msg success">You can log in with your new password now.</p>
        <button className="auth-submit" onClick={onBack}>Back to login</button>
      </AuthLayout>
    );
  }

  if (step === "otp") {
    return (
      <AuthLayout title="Enter the code" subtitle={`We sent a 6-digit code to ${maskedEmail}.`} {...art}>
        <form onSubmit={reset}>
          <Field icon="key" label="6-digit code" value={otp} inputMode="numeric" maxLength={6}
                 onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} required />
          <Field icon="lock" label="New password (8+ characters)" type="password" value={password}
                 onChange={(e) => setPassword(e.target.value)} required />
          <Field icon="lock" label="Confirm new password" type="password" value={confirm}
                 onChange={(e) => setConfirm(e.target.value)} required />
          <button type="submit" className="auth-submit" disabled={busy}>{busy ? "Please wait..." : "Change password"}</button>
          {error && <p className="auth-msg error">{error}</p>}
        </form>
        <p className="auth-switch">
          <button className="auth-link" onClick={sendCode} disabled={wait > 0 || busy}>
            {wait > 0 ? `Send a new code in ${wait}s` : "Send a new code"}
          </button>
        </p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Forgot password" subtitle="Enter your ID, email or username and we will email you a code." {...art}>
      <form onSubmit={sendCode}>
        <Field icon="user" label={portal === "staff" ? "Doctor ID, email or username" : "Username or email"} value={username} onChange={(e) => setUsername(e.target.value)} required />
        <button type="submit" className="auth-submit" disabled={busy}>{busy ? "Sending..." : "Send code"}</button>
        {error && <p className="auth-msg error">{error}</p>}
      </form>
    </AuthLayout>
  );
}
