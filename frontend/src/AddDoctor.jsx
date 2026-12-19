import { useState } from "react";
import api from "./api";

export default function AddDoctor({ onChange }) {
  const empty = { username: "", email: "", phone: "", password: "", specialization: "" };
  const [form, setForm] = useState(empty);                  // all five fields in one object
  const [message, setMessage] = useState("");
  const [ok, setOk] = useState(false);                      // true when the last attempt worked

  function change(e) {
    setForm({ ...form, [e.target.name]: e.target.value });  // update only the field that was typed in
  }

  async function submit(e) {
    e.preventDefault();
    try {
      await api.post("doctors/create/", form);              // send the form to Django
      setOk(true);
      setMessage("Doctor created. Share the username and password with the doctor.");
      setForm(empty);                                       // clear the form
      onChange();                                           // refresh the doctor list
    } catch (err) {
      setOk(false);
      const data = err.response?.data;
      setMessage(typeof data === "object" && data
        ? Object.values(data).flat().join(" ")              // join Django's messages
        : "Could not create doctor");
    }
  }

  return (
    <div>
      <h2>Add a doctor</h2>
      <form onSubmit={submit}>
        <input name="username" placeholder="Username" value={form.username} onChange={change} required />
        <input name="email" type="email" placeholder="Email" value={form.email} onChange={change} required />
        <input name="phone" placeholder="Phone (optional)" value={form.phone} onChange={change} />
        <input name="specialization" placeholder="Specialization, e.g. Dentist" value={form.specialization} onChange={change} required />
        <input name="password" type="password" placeholder="Temporary password" value={form.password} onChange={change} required />
        <button type="submit">Create doctor</button>
      </form>
      {message && <p className={ok ? "success" : "error"}>{message}</p>}
    </div>
  );
}