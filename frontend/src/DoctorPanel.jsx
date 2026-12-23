import { useState, useEffect } from "react";
import api from "./api";

export default function DoctorPanel({ refresh, onChange }) {
  const [stats, setStats] = useState(null);
  const [message, setMessage] = useState("");
  const [ok, setOk] = useState(false);

  useEffect(() => {
    api.get("doctor/stats/").then((r) => setStats(r.data));
  }, [refresh]);

  async function leaveToday() {
    const sure = window.confirm(
      "Mark yourself on leave for today? Today's booked appointments will be cancelled, the patients will be emailed, and today's free slots will be removed."
    );
    if (!sure) return;
    try {
      const res = await api.post("doctor/leave-today/");
      setOk(true);
      setMessage(`You are on leave today. ${res.data.cancelled} appointment(s) cancelled.`);
      onChange();
    } catch (err) {
      setOk(false);
      setMessage(err.response?.data?.error || "Could not set leave");
    }
  }

  if (!stats) return null;

  return (
    <div>
      <div className="stat-grid">
        <div className="stat"><b>{stats.upcoming}</b><span>Upcoming</span></div>
        <div className="stat"><b>{stats.today}</b><span>Today</span></div>
        <div className="stat"><b>{stats.visited}</b><span>Visited</span></div>
        <div className="stat"><b>{stats.cancelled}</b><span>Cancelled</span></div>
        <div className="stat"><b>{stats.free_today}</b><span>Free slots today</span></div>
      </div>
      <div className="card">
        <h2>Today</h2>
        {stats.on_leave ? (
          <p className="leave-banner">You are on leave today. No new bookings are possible for today.</p>
        ) : (
          <div>
            <p style={{ border: "none" }}>Not available today? Mark leave to cancel today's bookings and close today's slots.</p>
            <button className="danger" style={{ marginLeft: 0 }} onClick={leaveToday}>Mark leave for today</button>
          </div>
        )}
        {message && <p className={ok ? "success" : "error"}>{message}</p>}
      </div>
    </div>
  );
}
