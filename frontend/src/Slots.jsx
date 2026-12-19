import { useState, useEffect } from "react";               // tools to remember values and run code when the page loads
import api from "./api";                                    // our api tool from before

export default function Slots({ refresh, onChange }) {      // refresh and onChange are passed in by App
  const [slots, setSlots] = useState([]);                   // the list of free slots, empty at first
  const [reason, setReason] = useState("");                 // the visit reason the patient types
  const [message, setMessage] = useState("");               // a success or error message

  useEffect(() => {                                         // runs on page load and whenever refresh changes
    api.get("slots/").then((res) => setSlots(res.data));    // ask Django for free slots and save them
  }, [refresh]);

  async function book(id) {                                 // runs when a Book button is clicked
    try {
      await api.post("book/", { slot_id: id, reason });     // send the slot and reason to /api/book/
      setMessage("Appointment booked!");                    // show a success message
      setReason("");                                        // clear the reason box
      onChange();                                           // tell App to refresh both lists
    } catch (err) {
      setMessage(err.response?.data?.error || "Could not book");   // show Django's error message if there is one
    }
  }

  return (
    <div>
      <h2>Free slots</h2>
      <input placeholder="Reason for visit" value={reason}
             onChange={(e) => setReason(e.target.value)} />   {/* saves what the patient types */}
      {message && <p>{message}</p>}                         {/* show the message only if there is one */}
      {slots.length === 0 && <p>No free slots</p>}
      {slots.map((s) => (                                   // one line for each slot
        <p key={s.id}>
          {s.doctor_name} - {new Date(s.start_time).toLocaleString()}   {/* turns the date into a readable form */}
          {" "}<button onClick={() => book(s.id)}>Book</button>
        </p>
      ))}
    </div>
  );
}