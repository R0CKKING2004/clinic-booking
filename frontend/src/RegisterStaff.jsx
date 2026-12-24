import { useState } from "react";
import api from "./api";
import AuthLayout, { Field } from "./AuthLayout";

export default function RegisterStaff({ onSwitch, onBack }) {
  const [form, setForm] = useState({ staff_id: "VH-DOC-", username: "", email: "", phone: "", specialization: "", password: "" });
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
      await api.post("register/doctor/", form);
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
      theme="doctor"
      title={done ? "Doctor account created" : "Doctor registration"}
      subtitle={done ? "Your account is ready." : "Use the staff ID given by the hospital admin."}
      heading="JOIN THE TEAM"
      kicker="VAIRAM HOSPITAL"
      text="Register with your hospital staff ID to start adding slots and seeing your patients."
      onBack={onBack}
    >
      {done ? (
        <div>
          <p className="auth-msg success">You can now log in through the Staff / Doctor login.</p>
          <button className="auth-submit" onClick={onSwitch}>Go to staff login</button>
        </div>
      ) : (
        <div>
          <form onSubmit={submit}>
            <Field icon="id" label="Hospital staff ID" name="staff_id" value={form.staff_id} onChange={change} required />
            <Field icon="user" label="Username" name="username" value={form.username} onChange={change} required />
            <Field icon="mail" label="Email" name="email" type="email" value={form.email} onChange={change} required />
            <Field icon="phone" label="Phone (optional)" name="phone" value={form.phone} onChange={change} />
            <Field icon="med" label="Specialization, e.g. Cardiologist" name="specialization" value={form.specialization} onChange={change} required />
            <Field icon="lock" label="Password (8+ characters)" name="password" type="password" value={form.password} onChange={change} required />
            <button type="submit" className="auth-submit" disabled={busy}>{busy ? "Registering..." : "Register"}</button>
            {error && <p className="auth-msg error">{error}</p>}
          </form>
          <p className="auth-switch">Already registered? <button className="auth-link" onClick={onSwitch}>Staff login</button></p>
        </div>
      )}
    </AuthLayout>
  );
}
