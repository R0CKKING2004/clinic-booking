import { useState, useEffect } from "react";
import api from "./api";

export default function MyAppointments({ refresh, onChange }) {
  const [items, setItems] = useState([]);                   // the user's appointments

  useEffect(() => {
    api.get("appointments/").then((res) => setItems(res.data));   // ask Django for my appointments
  }, [refresh]);

  async function cancel(id) {
    await api.post(`appointments/${id}/cancel/`);           // call the cancel address for this appointment
    onChange();                                             // refresh both lists
  }

  return (
    <div>
      <h2>My appointments</h2>
      {items.length === 0 && <p>No appointments yet</p>}
      {items.map((a) => (
        <p key={a.id}>
          {a.doctor_name} - {new Date(a.start_time).toLocaleString()} - {a.status}
          {a.status === "booked" && (                       // show Cancel only for booked ones
            <button onClick={() => cancel(a.id)}>Cancel</button>
          )}
        </p>
      ))}
    </div>
  );
}