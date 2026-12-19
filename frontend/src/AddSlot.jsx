import { useState } from "react";
import api from "./api";

export default function AddSlot({ onChange }) {
  const [time, setTime] = useState("");                          // the date and time the doctor picks
  const [message, setMessage] = useState("");
  const [ok, setOk] = useState(false);

  async function add() {
    try {
      await api.post("slots/create/", { start_time: time });     // send the time to Django
      setOk(true);
      setMessage("Slot added");
      setTime("");
      onChange();                                                // refresh the lists
    } catch (err) {
      setOk(false);
      const data = err.response?.data;
      setMessage(data ? Object.values(data).flat().join(" ") : "Could not add slot");
    }
  }

  return (
    <div>
      <h2>Add a slot</h2>
      <input type="datetime-local" value={time}
             onChange={(e) => setTime(e.target.value)} />
      <button onClick={add} disabled={!time}>Add slot</button>
      {message && <p className={ok ? "success" : "error"}>{message}</p>}
    </div>
  );
}