import { useState, useEffect } from "react";
import api from "./api";

const FEE = 25;

export default function PatientBooking({ doctors, refresh, onChange }) {
  const [doctor, setDoctor] = useState(null);
  const [slots, setSlots] = useState([]);
  const [slot, setSlot] = useState(null);
  const [reason, setReason] = useState("");
  const [step, setStep] = useState("doctor");
  const [error, setError] = useState("");
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    if (doctor) {
      api.get(`slots/?doctor=${doctor.id}`).then((r) => setSlots(r.data));
    }
  }, [doctor, refresh]);

  function chooseDoctor(d) {
    setDoctor(d);
    setSlot(null);
    setError("");
    setStep("slots");
  }

  function chooseSlot(s) {
    setSlot(s);
    setError("");
    setStep("pay");
  }

  function reset() {
    setDoctor(null);
    setSlot(null);
    setReason("");
    setError("");
    setStep("doctor");
  }

  async function pay() {
    setPaying(true);
    setError("");
    try {
      await api.post("book/", { slot_id: slot.id, reason, payment: "demo" });
      setStep("done");
      onChange();
    } catch (err) {
      setError(err.response?.data?.error || "Payment failed. Please try again.");
      setStep("slots");
      api.get(`slots/?doctor=${doctor.id}`).then((r) => setSlots(r.data));
    }
    setPaying(false);
  }

  const when = slot ? new Date(slot.start_time).toLocaleString() : "";

  if (step === "done") {
    return (
      <div className="card center">
        <h2>Appointment booked</h2>
        <p className="success">Payment of Rs {FEE} received (demo). A confirmation email was sent to you and to Dr. {doctor.name}.</p>
        <p>Dr. {doctor.name} - {when}</p>
        <button onClick={reset} style={{ marginLeft: 0 }}>Book another appointment</button>
      </div>
    );
  }

  if (step === "pay") {
    return (
      <div className="card">
        <h2>Confirm and pay</h2>
        <p>Doctor: <b>Dr. {doctor.name}</b> ({doctor.specialization})</p>
        <p>Time: <b>{when}</b></p>
        <input placeholder="Reason for visit" value={reason} onChange={(e) => setReason(e.target.value)} style={{ marginTop: 12 }} />
        <div className="pay-box">
          <div>Consultation fee</div>
          <b>Rs {FEE}</b>
        </div>
        <p className="note">Demo payment: no real money is charged.</p>
        {error && <p className="error">{error}</p>}
        <button onClick={pay} disabled={paying} style={{ marginLeft: 0 }}>
          {paying ? "Processing..." : `Pay Rs ${FEE} and book`}
        </button>
        <button className="outline" onClick={() => setStep("slots")}>Back</button>
      </div>
    );
  }

  if (step === "slots") {
    return (
      <div className="card">
        <h2>Dr. {doctor.name} - {doctor.specialization}</h2>
        <p className="note">{slots.length} free slot{slots.length === 1 ? "" : "s"} available</p>
        {error && <p className="error">{error}</p>}
        {slots.length === 0 && <p>No free slots right now. Please choose another doctor.</p>}
        {slots.map((s) => (
          <p key={s.id}>
            {new Date(s.start_time).toLocaleString()}
            <button onClick={() => chooseSlot(s)}>Select</button>
          </p>
        ))}
        <button className="outline" onClick={reset} style={{ marginLeft: 0, marginTop: 10 }}>&larr; Choose another doctor</button>
      </div>
    );
  }

  return (
    <div className="card">
      <h2>Choose a doctor</h2>
      <p className="note">{doctors.length} doctor{doctors.length === 1 ? "" : "s"} available</p>
      <div className="doctor-grid">
        {doctors.map((d) => (
          <div className="doctor-card pick" key={d.id} onClick={() => chooseDoctor(d)}>
            <strong>Dr. {d.name}</strong>
            <span>{d.specialization}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
