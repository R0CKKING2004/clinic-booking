import { useState, useEffect } from "react";
import api from "./api";

export default function Revenue({ refresh }) {
  const [r, setR] = useState(null);

  useEffect(() => {
    api.get("manage/revenue/").then((res) => setR(res.data));
  }, [refresh]);

  if (!r) return null;

  return (
    <div className="card">
      <h2>Revenue</h2>
      <div className="stat-grid" style={{ marginBottom: 8 }}>
        <div className="stat"><b>Rs {r.total}</b><span>Total revenue</span></div>
        <div className="stat"><b>Rs {r.today}</b><span>Today</span></div>
        <div className="stat"><b>Rs {r.month}</b><span>This month</span></div>
        <div className="stat"><b>{r.paid_bookings}</b><span>Paid bookings</span></div>
      </div>
      <p className="note">Counts booked and visited appointments. Cancelled bookings (Rs {r.cancelled_amount}) are not counted. These are demo payments, so no real money was collected.</p>
    </div>
  );
}
