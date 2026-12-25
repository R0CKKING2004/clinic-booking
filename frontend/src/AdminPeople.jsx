import { useState, useEffect } from "react";
import api from "./api";
import DoctorSlots from "./DoctorSlots";

function PersonRow({ person, url, isDoctor, refresh, onSaved }) {
  const [editing, setEditing] = useState(false);
  const [showSlots, setShowSlots] = useState(false);
  const [form, setForm] = useState({
    first_name: person.first_name, last_name: person.last_name,
    email: person.email, phone: person.phone,
    specialization: person.specialization || "",
  });
  const [error, setError] = useState("");

  async function makeId() {
    setError("");
    try {
      await api.post(`manage/doctors/${person.id}/doctor-id/`);
      onSaved();
    } catch (err) {
      setError(err.response?.data?.error || "Could not create the ID");
    }
  }

  function change(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function save(e) {
    e.preventDefault();
    setError("");
    try {
      await api.patch(url, form);
      setEditing(false);
      onSaved();
    } catch (err) {
      setError(err.response?.data?.error || "Could not save");
    }
  }

  if (!editing) {
    return (
      <div className="person-wrap">
        <div className="person">
          <div>
            <b>{isDoctor ? "Dr. " : ""}{person.username}</b>
            {(person.first_name || person.last_name) && ` (${person.first_name} ${person.last_name})`}
            {isDoctor && ` - ${person.specialization}`}
            <div className="note">{person.email || "no email"} {person.phone && `- ${person.phone}`}</div>
            {isDoctor && (
              <div className="note">
                Doctor ID: <b>{person.doctor_id || "not assigned"}</b>{" "}
                {!person.doctor_id && <button className="link-btn" onClick={makeId}>Generate ID</button>}
              </div>
            )}
            {error && <div className="error">{error}</div>}
          </div>
          <div className="actions">
            {isDoctor && (
              <button className="outline" onClick={() => setShowSlots(!showSlots)}>{showSlots ? "Hide slots" : "Slots"}</button>
            )}
            <button className="outline" onClick={() => setEditing(true)}>Edit</button>
          </div>
        </div>
        {isDoctor && showSlots && <DoctorSlots doctor={person} refresh={refresh} />}
      </div>
    );
  }

  return (
    <form className="person edit" onSubmit={save}>
      <b>{person.username} <span className="note">(username cannot be changed)</span></b>
      <input name="first_name" placeholder="First name" value={form.first_name} onChange={change} />
      <input name="last_name" placeholder="Last name" value={form.last_name} onChange={change} />
      <input name="email" type="email" placeholder="Email" value={form.email} onChange={change} />
      <input name="phone" placeholder="Phone" value={form.phone} onChange={change} />
      {isDoctor && (
        <input name="specialization" placeholder="Specialization" value={form.specialization} onChange={change} required />
      )}
      {error && <p className="error">{error}</p>}
      <div>
        <button type="submit" style={{ marginLeft: 0 }}>Save</button>
        <button type="button" className="outline" onClick={() => setEditing(false)}>Cancel</button>
      </div>
    </form>
  );
}

export default function AdminPeople({ which, refresh, onChange }) {
  const [doctors, setDoctors] = useState([]);
  const [patients, setPatients] = useState([]);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    api.get("manage/doctors/").then((r) => setDoctors(r.data));
    api.get("manage/patients/").then((r) => setPatients(r.data));
  }, [refresh, tick]);

  function saved() {
    setTick(tick + 1);
    onChange();
  }

  return (
    <div>
      {which === "doctors" && (
      <div className="card">
        <h2>Manage doctors</h2>
        {doctors.length === 0 && <p>No doctors yet</p>}
        {doctors.map((d) => (
          <PersonRow key={d.id} person={d} url={`manage/doctors/${d.id}/`} isDoctor refresh={refresh} onSaved={saved} />
        ))}
      </div>
      )}
      {which === "patients" && (
      <div className="card">
        <h2>Manage patients</h2>
        {patients.length === 0 && <p>No patients yet</p>}
        {patients.map((p) => (
          <PersonRow key={p.id} person={p} url={`manage/patients/${p.id}/`} onSaved={saved} />
        ))}
      </div>
      )}
    </div>
  );
}
