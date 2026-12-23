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

  useEffect(() => {
    api.get("appointments/").then((res) => setItems(res.data));
  }, [refresh]);

  async function act(id, action) {
    await api.post(`appointments/${id}/${action}/`);
    onChange();
  }

  return (
    <div>
      <h2>{role === "patient" ? "My appointments" : "Appointments"}</h2>
      {items.length === 0 && <p>No appointments yet</p>}
      {items.map((a) => (
        <div className="appt" key={a.id}>
          <div className="appt-top">
            {a.token ? <span className="token">Token {a.token}</span> : <span />}
            <span className={`status ${a.status}`}>{a.status}</span>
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
          <div>
            {a.status === "booked" && role !== "admin" && (
              <button className="outline" style={{ marginLeft: 0 }} onClick={() => act(a.id, "cancel")}>Cancel</button>
            )}
            {a.status === "booked" && role === "doctor" && (
              <button onClick={() => act(a.id, "complete")}>Mark as visited</button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
