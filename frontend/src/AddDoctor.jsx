import { useState } from "react";
import api from "./api";

export default function AddDoctor({ onChange }) {
  const empty = { name: "", email: "", phone: "", specialization: "" };
  const [form, setForm] = useState(empty);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function change(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await api.post("doctors/create/", form);
      setResult(res.data);
      setForm(empty);
      onChange();
    } catch (err) {
      setError(err.response?.data?.error || "Could not create the doctor");
    }
    setBusy(false);
  }

  if (result) {
    return (
      <div>
        <h2>Doctor account created</h2>
        <div className="cred-box">
          <div><small>Doctor ID</small><b>{result.doctor_id}</b></div>
          <div><small>Login with</small><b>Doctor ID or {result.email}</b></div>
          <div><small>Temporary password</small><b>{result.temporary_password}</b></div>
        </div>
        <p className="note">The temporary password is the doctor's name exactly as typed. The doctor must set a new password at the first login. We also emailed these details to the doctor.</p>
        <button style={{ marginLeft: 0 }} onClick={() => setResult(null)}>Add another doctor</button>
      </div>
    );
  }

  return (
    <div>
      <h2>Add a doctor</h2>
      <p className="note">The Doctor ID (VH-DOC-...) is created automatically. The temporary password is the doctor's name.</p>
      <form onSubmit={submit}>
        <input name="name" placeholder="Doctor's full name" value={form.name} onChange={change} required />
        <input name="email" type="email" placeholder="Email" value={form.email} onChange={change} required />
        <input name="phone" placeholder="Phone (optional)" value={form.phone} onChange={change} />
        <input name="specialization" placeholder="Specialization, e.g. Cardiologist" value={form.specialization} onChange={change} required />
        <button type="submit" disabled={busy} style={{ marginLeft: 0 }}>{busy ? "Creating..." : "Create doctor"}</button>
        {error && <p className="error">{error}</p>}
      </form>
    </div>
  );
}
