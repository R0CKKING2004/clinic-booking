import { useState, useEffect } from "react";
import api from "./api";

function dateOf(iso) {
  return new Date(iso).toLocaleDateString([], { day: "2-digit", month: "short", year: "numeric" });
}

function timeOf(iso) {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function MyAppointments({ refresh, onChange, role }) {
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    api.get("appointments/").then((res) => setItems(res.data));
  }, [refresh]);

  async function cancel(id) {
    await api.post(`appointments/${id}/cancel/`);
    onChange();
  }

  async function setStatus(id, status) {
    setError("");
    try {
      await api.post(`appointments/${id}/set-status/`, { status });
      onChange();
    } catch (err) {
      setError(err.response?.data?.error || "Could not change the status");
    }
  }

  const canEdit = role === "doctor" || role === "admin";
  const count = (s) => (s === "all" ? items.length : items.filter((a) => a.status === s).length);
  const shown = filter === "all" ? items : items.filter((a) => a.status === filter);
  const chips = [["all", "All"], ["booked", "Booked"], ["completed", "Visited"], ["cancelled", "Cancelled"]];

  return (
    <div>
      <h2>{role === "patient" ? "My appointments" : "Appointments"}</h2>
      {error && <p className="error">{error}</p>}
      <div className="chips">
        {chips.map(([key, label]) => (
          <button key={key} className={`chip ${filter === key ? "active" : ""}`} onClick={() => setFilter(key)}>
            {label} ({count(key)})
          </button>
        ))}
      </div>
      {shown.length === 0 && <p>No appointments here</p>}
      {shown.map((a) => (
        <div className="appt" key={a.id}>
          <div className="appt-top">
            {a.token ? <span className="token">Token {a.token}</span> : <span />}
            <span className={`status ${a.status}`}>{a.status === "completed" ? "visited" : a.status}</span>
          </div>
          <div className="appt-grid">
            <div><small>Patient</small><b>{a.patient_name}</b></div>
            <div><small>Doctor</small><b>Dr. {a.doctor_name}</b></div>
            <div><small>Date</small><b>{dateOf(a.start_time)}</b></div>
            <div><small>Time</small><b>{timeOf(a.start_time)}</b></div>
          </div>
          {a.reason && <div className="appt-line"><small>Reason:</small> {a.reason}</div>}
          {role !== "patient" && (a.patient_email || a.patient_phone) && (
            <div className="appt-line">
              <small>Contact:</small> {a.patient_email} {a.patient_phone && `- ${a.patient_phone}`}
            </div>
          )}
          {a.amount > 0 && (
            <div className="appt-line"><small>Payment:</small> Rs {a.amount} ({a.payment_status.replace("_", " ")})</div>
          )}
          {a.status === "booked" && a.token && (
            <div className="appt-line queue">
              {a.ahead === 0
                ? "First in the queue"
                : `${a.ahead} patient${a.ahead === 1 ? " is" : "s are"} ahead of this appointment`}
            </div>
          )}
          {canEdit && (
            <div className="appt-line">
              <small>Change status:</small>
              <select value={a.status} onChange={(e) => setStatus(a.id, e.target.value)}>
                <option value="booked">Booked</option>
                <option value="cancelled">Cancelled</option>
                <option value="completed">Visited</option>
              </select>
            </div>
          )}
          {role === "patient" && a.status === "booked" && (
            <button className="outline" style={{ marginLeft: 0 }} onClick={() => cancel(a.id)}>Cancel</button>
          )}
        </div>
      ))}
    </div>
  );
}
