import { useEffect } from "react";
import "./auth.css";

export default function Landing({ onChoose }) {
  useEffect(() => {
    const base = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api/";
    fetch(base.replace(/api\/?$/, "")).catch(() => {});
  }, []);

  return (
    <div>
      <div className="hero">
        <h1>Vairam Hospital</h1>
        <p>Appointment Booking</p>
      </div>
      <div className="container">
        <h2 className="center">How would you like to continue?</h2>
        <div className="role-grid">
          <div className="card role-card">
            <div className="role-icon">🧑</div>
            <h2>Patient</h2>
            <p>Book appointments and see your visits.</p>
            <button onClick={() => onChoose("login-patient")}>Login as patient</button>
            <button className="outline" onClick={() => onChoose("register")}>Create an account</button>
          </div>
          <div className="card role-card">
            <div className="role-icon">🩺</div>
            <h2>Doctor</h2>
            <p>Manage your slots, appointments and patients.</p>
            <button className="btn-doctor" onClick={() => onChoose("login-doctor")}>Doctor login</button>
            <button className="outline-doctor" onClick={() => onChoose("register-staff")}>New doctor? Register</button>
          </div>
          <div className="card role-card">
            <div className="role-icon">🛡️</div>
            <h2>Admin</h2>
            <p>Manage doctors, staff IDs, patients and revenue.</p>
            <button className="btn-admin" onClick={() => onChoose("login-admin")}>Admin login</button>
          </div>
        </div>
      </div>
    </div>
  );
}
