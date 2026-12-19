import { useState } from "react";
import api from "./api";

export default function Register({ onSwitch }) {            // onSwitch goes back to the login page
  const [form, setForm] = useState({ username: "", email: "", phone: "", password: "" });  // all four fields in one object
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);                  // true after a successful signup

  function change(e) {
    setForm({ ...form, [e.target.name]: e.target.value });  // update only the field that was typed in
  }

  async function submit(e) {
    e.preventDefault();
    setError("");
    localStorage.removeItem("access");                      // an old token would make Django reject the request
    try {
      await api.post("signup/", form);                      // send the form to /api/signup/
      setDone(true);
    } catch (err) {
      const data = err.response?.data;
      setError(typeof data === "object" && data
        ? Object.values(data).flat().join(" ")              // join Django's messages, like "username already exists"
        : "Cannot reach the server. Wait a minute and try again.");
    }
  }

  if (done) return (
    <div className="card auth-box">
      <h2>Account created</h2>
      <p className="success">You can now log in.</p>
      <button onClick={onSwitch}>Go to login</button>
    </div>
  );

  return (
    <div className="card auth-box">
      <h2>Create patient account</h2>
      <form onSubmit={submit}>
        <input name="username" placeholder="Username" value={form.username} onChange={change} required />
        <input name="email" type="email" placeholder="Email" value={form.email} onChange={change} required />
        <input name="phone" placeholder="Phone (optional)" value={form.phone} onChange={change} />
        <input name="password" type="password" placeholder="Password (8+ characters)" value={form.password} onChange={change} required />
        <button type="submit">Sign up</button>
        {error && <p className="error">{error}</p>}
      </form>
      <p>Already registered? <button className="link-btn" onClick={onSwitch}>Login</button></p>
    </div>
  );
}