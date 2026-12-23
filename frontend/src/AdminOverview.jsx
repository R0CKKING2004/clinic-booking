import { useState, useEffect } from "react";
import api from "./api";
import Revenue from "./Revenue";

export default function AdminOverview({ refresh }) {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api.get("manage/stats/").then((r) => setStats(r.data));
  }, [refresh]);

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
      <Revenue refresh={refresh} />
    </div>
  );
}
