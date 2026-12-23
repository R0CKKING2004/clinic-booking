import { useState, useEffect } from "react";
import api from "./api";

export default function Management({ refresh, onChange }) {
  const [stats, setStats] = useState(null);
  const [staffIds, setStaffIds] = useState([]);
  const [patients, setPatients] = useState([]);
  const [form, setForm] = useState({ staff_id: "", name: "" });
  const [message, setMessage] = useState("");
  const [ok, setOk] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    api.get("manage/stats/").then((r) => setStats(r.data));
    api.get("manage/staff-ids/").then((r) => setStaffIds(r.data));
    api.get("manage/patients/").then((r) => setPatients(r.data));
  }, [refresh, tick]);

  function change(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function addId(e) {
    e.preventDefault();
    try {
      await api.post("manage/staff-ids/", form);
      setOk(true);
      setMessage("Staff ID added");
      setForm({ staff_id: "", name: "" });
      setTick(tick + 1);
    } catch (err) {
      setOk(false);
      setMessage(err.response?.data?.error || "Could not add");
    }
  }

  async function remove(id) {
    try {
      await api.delete(`manage/staff-ids/${id}/`);
      setMessage("");
      setTick(tick + 1);
    } catch (err) {
      setOk(false);
      setMessage(err.response?.data?.error || "Could not delete");
    }
  }

  return (
    <div>
      {stats && (
        <div className="stat-grid">
          <div className="stat"><b>{stats.patients}</b><span>Patients</span></div>
          <div className="stat"><b>{stats.doctors}</b><span>Doctors</span></div>
          <div className="stat"><b>{stats.booked}</b><span>Upcoming bookings</span></div>
          <div className="stat"><b>{stats.today}</b><span>Today</span></div>
          <div className="stat"><b>{stats.free_staff_ids}</b><span>Unused staff IDs</span></div>
        </div>
      )}

      <div className="card">
        <h2>Hospital staff IDs</h2>
        <p style={{ border: "none" }}>A doctor can register only with an ID from this list. Each ID works once.</p>
        <form onSubmit={addId}>
          <input name="staff_id" placeholder="Staff ID, e.g. VH-DOC-101" value={form.staff_id} onChange={change} required />
          <input name="name" placeholder="Doctor's name (optional)" value={form.name} onChange={change} />
          <button type="submit" style={{ marginLeft: 0 }}>Add staff ID</button>
        </form>
        {message && <p className={ok ? "success" : "error"}>{message}</p>}
        {staffIds.length === 0 && <p>No staff IDs yet</p>}
        {staffIds.map((s) => (
          <p key={s.id}>
            <b>{s.staff_id}</b> {s.name && `- ${s.name}`} -{" "}
            {s.is_used ? `used by ${s.used_by}` : "available"}
            {!s.is_used && <button className="outline" onClick={() => remove(s.id)}>Delete</button>}
          </p>
        ))}
      </div>

      <div className="card">
        <h2>Patients</h2>
        {patients.length === 0 && <p>No patients yet</p>}
        {patients.map((p) => (
          <p key={p.id}>{p.username} - {p.email || "no email"} {p.phone && `- ${p.phone}`}</p>
        ))}
      </div>
    </div>
  );
}
