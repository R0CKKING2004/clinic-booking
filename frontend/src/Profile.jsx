import { useState } from "react";
import api from "./api";

export default function Profile({ me, onSaved, onBack }) {
  const [form, setForm] = useState({
    first_name: me.first_name || "",
    last_name: me.last_name || "",
    email: me.email || "",
    phone: me.phone || "",
    specialization: me.specialization || "",
  });
  const [message, setMessage] = useState("");
  const [ok, setOk] = useState(false);
  const [pw, setPw] = useState({ old_password: "", new_password: "" });
  const [pwMessage, setPwMessage] = useState("");
  const [pwOk, setPwOk] = useState(false);

  function change(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function save(e) {
    e.preventDefault();
    try {
      const res = await api.patch("me/", form);
      onSaved(res.data);
      setOk(true);
      setMessage("Profile updated");
    } catch (err) {
      setOk(false);
      const data = err.response?.data;
      setMessage(data ? Object.values(data).flat().join(" ") : "Could not save");
    }
  }

  async function changePassword(e) {
    e.preventDefault();
    try {
      await api.post("me/password/", pw);
      setPwOk(true);
      setPwMessage("Password changed");
      setPw({ old_password: "", new_password: "" });
    } catch (err) {
      setPwOk(false);
      setPwMessage(err.response?.data?.error || "Could not change password");
    }
  }

  return (
    <div className="container">
      <button className="link-btn" onClick={onBack}>&larr; Back</button>
      <div className="card">
        <h2>My profile</h2>
        <form onSubmit={save}>
          <label>Username (cannot be changed)</label>
          <input value={me.username} disabled />
          <input name="first_name" placeholder="First name" value={form.first_name} onChange={change} />
          <input name="last_name" placeholder="Last name" value={form.last_name} onChange={change} />
          <input name="email" type="email" placeholder="Email" value={form.email} onChange={change} required />
          <input name="phone" placeholder="Phone" value={form.phone} onChange={change} />
          {me.role === "doctor" && (
            <input name="specialization" placeholder="Specialization" value={form.specialization} onChange={change} />
          )}
          <button type="submit">Save changes</button>
          {message && <p className={ok ? "success" : "error"}>{message}</p>}
        </form>
      </div>
      <div className="card">
        <h2>Change password</h2>
        <form onSubmit={changePassword}>
          <input type="password" placeholder="Current password" value={pw.old_password}
                 onChange={(e) => setPw({ ...pw, old_password: e.target.value })} required />
          <input type="password" placeholder="New password (8+ characters)" value={pw.new_password}
                 onChange={(e) => setPw({ ...pw, new_password: e.target.value })} required />
          <button type="submit">Change password</button>
          {pwMessage && <p className={pwOk ? "success" : "error"}>{pwMessage}</p>}
        </form>
      </div>
    </div>
  );
}
