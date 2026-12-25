import { useState, useEffect } from "react";
import api from "./api";
import "./slots.css";

const LABEL = { free: "Free", booked: "Booked", visited: "Visited", blocked: "Closed (leave)" };

function pretty(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString([], { weekday: "short", day: "2-digit", month: "short", year: "numeric" })
    + ", " + d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function forInput(iso) {
  const d = new Date(iso);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

export default function DoctorSlots({ doctor, refresh }) {
  const [scope, setScope] = useState("upcoming");
  const [slots, setSlots] = useState([]);
  const [time, setTime] = useState("");
  const [editId, setEditId] = useState(null);
  const [editTime, setEditTime] = useState("");
  const [message, setMessage] = useState("");
  const [ok, setOk] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    api.get(`manage/doctors/${doctor.id}/slots/?scope=${scope}`).then((r) => setSlots(r.data));
  }, [doctor.id, scope, refresh, tick]);

  function report(success, text) {
    setOk(success);
    setMessage(text);
  }

  async function add(e) {
    e.preventDefault();
    try {
      await api.post(`manage/doctors/${doctor.id}/slots/`, { start_time: time });
      report(true, "Slot added");
      setTime("");
      setTick(tick + 1);
    } catch (err) {
      report(false, err.response?.data?.error || "Could not add the slot");
    }
  }

  async function saveEdit(id) {
    try {
      await api.patch(`manage/slots/${id}/`, { start_time: editTime });
      report(true, "Slot updated");
      setEditId(null);
      setTick(tick + 1);
    } catch (err) {
      report(false, err.response?.data?.error || "Could not update the slot");
    }
  }

  async function remove(id) {
    if (!window.confirm("Delete this free slot?")) return;
    try {
      await api.delete(`manage/slots/${id}/`);
      report(true, "Slot deleted");
      setTick(tick + 1);
    } catch (err) {
      report(false, err.response?.data?.error || "Could not delete the slot");
    }
  }

  return (
    <div className="slots-panel">
      <h3>Slots for Dr. {doctor.username}</h3>
      <form className="slots-add" onSubmit={add}>
        <input type="datetime-local" value={time} onChange={(e) => setTime(e.target.value)} required />
        <button type="submit" disabled={!time}>Add slot</button>
      </form>
      {message && <p className={ok ? "success" : "error"} style={{ margin: "4px 0" }}>{message}</p>}

      <div className="slots-tabs">
        <button className={`chip ${scope === "upcoming" ? "active" : ""}`} style={{ marginLeft: 0 }} onClick={() => setScope("upcoming")}>Upcoming</button>
        <button className={`chip ${scope === "past" ? "active" : ""}`} onClick={() => setScope("past")}>Past</button>
      </div>

      {slots.length === 0 && <p className="note">No {scope} slots.</p>}
      {slots.map((s) => (
        <div className="slot-row" key={s.id}>
          <div className="slot-main">
            {editId === s.id ? (
              <input type="datetime-local" value={editTime} onChange={(e) => setEditTime(e.target.value)} />
            ) : (
              <b>{pretty(s.start_time)}</b>
            )}
            <span className={`slot-state ${s.state}`}>{LABEL[s.state]}</span>
            {s.patient_name && (
              <span className="slot-pat">{s.patient_name}{s.patient_phone && ` - ${s.patient_phone}`}</span>
            )}
          </div>
          <div className="slot-actions">
            {s.state === "free" && editId !== s.id && scope === "upcoming" && (
              <>
                <button className="outline" onClick={() => { setEditId(s.id); setEditTime(forInput(s.start_time)); setMessage(""); }}>Edit</button>
                <button className="outline danger-o" onClick={() => remove(s.id)}>Delete</button>
              </>
            )}
            {editId === s.id && (
              <>
                <button onClick={() => saveEdit(s.id)}>Save</button>
                <button className="outline" onClick={() => setEditId(null)}>Cancel</button>
              </>
            )}
          </div>
        </div>
      ))}
      <p className="note">Booked slots can be changed from the Appointments tab.</p>
    </div>
  );
}
