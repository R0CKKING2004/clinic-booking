import { useState } from "react";
import api from "./api";

export default function RegisterStaff({ onSwitch }) {
  const [form, setForm] = useState({ staff_id: "VH-DOC-", username: "", email: "", phone: "", specialization: "", password: "" });
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  function change(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function submit(e) {
    e.preventDefault();
    setError("");
    localStorage.removeItem("access");
    try {
      await api.post("register/doctor/", form);
      setDone(true);
    } catch (err) {
      const data = err.response?.data;
      setError(typeof data === "object" && data
        ? Object.values(data).flat().join(" ")
        : "Cannot reach the server. Wait a minute and try again.");
    }
  }

  if (done) return (
    <div className="card auth-box">
      <h2>Doctor account created</h2>
      <p className="success">You can now log in.</p>
      <button onClick={onSwitch}>Go to staff login</button>
    </div>
  );

  return (
    <div className="card auth-box">
      <h2>Doctor registration</h2>
      <form onSubmit={submit}>
        <input name="staff_id" placeholder="Hospital staff ID" value={form.staff_id} onChange={change} required />
        <input name="username" placeholder="Username" value={form.username} onChange={change} required />
        <input name="email" type="email" placeholder="Email" value={form.email} onChange={change} required />
        <input name="phone" placeholder="Phone (optional)" value={form.phone} onChange={change} />
        <input name="specialization" placeholder="Specialization, e.g. Cardiologist" value={form.specialization} onChange={change} required />
        <input name="password" type="password" placeholder="Password (8+ characters)" value={form.password} onChange={change} required />
        <button type="submit">Register</button>
        {error && <p className="error">{error}</p>}
      </form>
      <p>Already registered? <button className="link-btn" onClick={onSwitch}>Staff login</button></p>
    </div>
  );
}

