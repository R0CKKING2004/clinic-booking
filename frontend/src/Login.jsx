import { useState, useEffect } from "react";
import api from "./api";
import AuthLayout, { Field } from "./AuthLayout";
import ForgotPassword from "./ForgotPassword";

const COPY = {
  patient: {
    subtitle: "Welcome back. Log in to book and manage your appointments.",
    heading: "WELCOME BACK", kicker: "YOUR HEALTH, ON TIME",
    text: "Pick a doctor, choose a free slot and get your token number in a minute.",
    idLabel: "Username or email",
  },
  staff: {
    subtitle: "Doctors and hospital admins log in here.",
    heading: "HELLO, TEAM", kicker: "VAIRAM HOSPITAL STAFF",
    text: "Doctors manage slots and patients. Admins manage the whole hospital.",
    idLabel: "Doctor ID, email or username",
  },
};

export default function Login({ portal, onLogin, onRegister, onBack }) {
  const isStaff = portal === "staff";
  const copy = COPY[portal];
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [forgot, setForgot] = useState(false);
  const [busy, setBusy] = useState(false);
  const [slow, setSlow] = useState(false);
  const [challenge, setChallenge] = useState("");
  const [otpEmail, setOtpEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  function finish(data) {
    localStorage.setItem("access", data.access);
    localStorage.setItem("refresh", data.refresh);
    onLogin();
  }

  function failure(err) {
    if (err.response?.status === 401) return "Wrong ID, username or password";
    return err.response?.data?.error || "Cannot reach the server. Wait a minute and try again.";
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    setSlow(false);
    const timer = setTimeout(() => setSlow(true), 4000);
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    try {
      const res = await api.post("login/", { username, password, portal });
      if (res.data.otp_required) {
        setChallenge(res.data.challenge);
        setOtpEmail(res.data.email);
        setOtp("");
        setWait(30);
      } else {
        finish(res.data);
      }
    } catch (err) {
      setError(failure(err));
    } finally {
      clearTimeout(timer);
      setBusy(false);
      setSlow(false);
    }
  }

  async function verify(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await api.post("login/verify/", { challenge, otp });
      finish(res.data);
    } catch (err) {
      setError(err.response?.data?.error || "Cannot reach the server. Wait a minute and try again.");
    }
    setBusy(false);
  }

  async function resend() {
    setError("");
    try {
      await api.post("login/resend/", { challenge });
      setWait(30);
    } catch (err) {
      setError(err.response?.data?.error || "Could not send a new code");
    }
  }

  if (forgot) {
    return <ForgotPassword portal={portal} onBack={() => setForgot(false)} />;
  }

  if (challenge) {
    return (
      <AuthLayout
        theme="admin"
        title="Admin verification"
        subtitle={`Enter the 6-digit code we emailed to ${otpEmail}.`}
        heading="SECURITY CHECK"
        kicker="ADMIN LOGIN"
        text="Admin logins need a one-time code sent to your email every time."
        onBack={() => { setChallenge(""); setOtp(""); setError(""); setPassword(""); }}
      >
        <form onSubmit={verify}>
          <Field icon="key" label="6-digit code" value={otp} inputMode="numeric" maxLength={6}
                 onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} required />
          <button type="submit" className="auth-submit" disabled={busy}>{busy ? "Checking..." : "Verify and log in"}</button>
          {error && <p className="auth-msg error">{error}</p>}
        </form>
        <p className="auth-switch">
          <button className="auth-link" onClick={resend} disabled={wait > 0}>
            {wait > 0 ? `Send a new code in ${wait}s` : "Send a new code"}
          </button>
        </p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      theme={isStaff ? "doctor" : "patient"}
      title={isStaff ? "Staff / Doctor login" : "Patient login"}
      subtitle={copy.subtitle}
      heading={copy.heading}
      kicker={copy.kicker}
      text={copy.text}
      onBack={onBack}
    >
      <form onSubmit={handleSubmit}>
        <Field icon="user" label={copy.idLabel} name="username" value={username} autoComplete="username"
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
      {isStaff ? (
        <p className="auth-switch">Doctor accounts are created by the hospital admin.</p>
      ) : (
        <p className="auth-switch">New patient? <button className="auth-link" onClick={onRegister}>Create an account</button></p>
      )}
    </AuthLayout>
  );
}
