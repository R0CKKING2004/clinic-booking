export default function Landing({ onChoose }) {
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
            <h2>Staff / Doctor</h2>
            <p>Manage your slots, appointments and patients.</p>
            <button onClick={() => onChoose("login-staff")}>Staff / Doctor login</button>
            <button className="outline" onClick={() => onChoose("register-staff")}>New doctor? Register</button>
          </div>
        </div>
      </div>
    </div>
  );
}
