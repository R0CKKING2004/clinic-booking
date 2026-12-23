import { useState, useEffect } from "react";
import api from "./api";

export default function Management({ refresh }) {
  const [stats, setStats] = useState(null);
  const [staffIds, setStaffIds] = useState([]);
  const [name, setName] = useState("");
  const [pick, setPick] = useState({});
  const [message, setMessage] = useState("");
  const [ok, setOk] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    api.get("manage/stats/").then((r) => setStats(r.data));
    api.get("manage/staff-ids/").then((r) => setStaffIds(r.data));
  }, [refresh, tick]);

  async function generate(e) {
    e.preventDefault();
    try {
      const res = await api.post("manage/staff-ids/", { name });
      setOk(true);
      setMessage(`New staff ID created: ${res.data.staff_id}. Give it to the doctor.`);
      setName("");
      setTick(tick + 1);
    } catch (err) {
      setOk(false);
      setMessage(err.response?.data?.error || "Could not create");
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

  async function assign(id) {
    try {
      await api.post(`manage/staff-ids/${id}/assign/`, { doctor_id: pick[id] });
      setOk(true);
      setMessage("Staff ID assigned to the doctor");
      setPick({ ...pick, [id]: "" });
      setTick(tick + 1);
    } catch (err) {
      setOk(false);
      setMessage(err.response?.data?.error || "Could not assign");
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
        <p className="note">Type the doctor's name and click the button. The next ID (VH-DOC-...) is created automatically. Each ID works once. For a doctor who already has an account, choose the doctor and click Assign.</p>
        <form onSubmit={generate}>
          <input placeholder="Doctor's name" value={name} onChange={(e) => setName(e.target.value)} required />
          <button type="submit" style={{ marginLeft: 0 }}>Generate staff ID</button>
        </form>
        {message && <p className={ok ? "success" : "error"}>{message}</p>}
        {staffIds.length === 0 && <p>No staff IDs yet</p>}
        {staffIds.map((s) => (
          <p key={s.id}>
            <b>{s.staff_id}</b> {s.name && `- ${s.name}`} -{" "}
            {s.is_used ? `used by ${s.used_by}` : "available"}
            {!s.is_used && (
              <span>
                {" "}
                <select value={pick[s.id] || ""} onChange={(e) => setPick({ ...pick, [s.id]: e.target.value })}>
                  <option value="">Assign to doctor...</option>
                  {stats && stats.unassigned_doctors.map((d) => (
                    <option key={d.id} value={d.id}>Dr. {d.name} - {d.specialization}</option>
                  ))}
                </select>
                <button onClick={() => assign(s.id)} disabled={!pick[s.id]}>Assign</button>
                <button className="outline" onClick={() => remove(s.id)}>Delete</button>
              </span>
            )}
          </p>
        ))}
      </div>
    </div>
  );
}
