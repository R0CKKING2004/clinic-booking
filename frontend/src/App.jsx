import { useState, useEffect } from "react";
import api from "./api";
import Login from "./Login";
import Register from "./Register";
import Slots from "./Slots";
import AddSlot from "./AddSlot";
import MyAppointments from "./MyAppointments";
import AddDoctor from "./AddDoctor";

export default function App() {
  const [loggedIn, setLoggedIn] = useState(!!localStorage.getItem("access"));
  const [mode, setMode] = useState("login");                // which logged-out page to show: login or register
  const [me, setMe] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [refresh, setRefresh] = useState(0);

  function logout() {
    localStorage.removeItem("access");
    setMe(null);
    setLoggedIn(false);
  }

  useEffect(() => {
    if (loggedIn) {
      api.get("me/").then((res) => setMe(res.data)).catch(logout);
      api.get("doctors/").then((res) => setDoctors(res.data)).catch(logout);
    }
  }, [loggedIn]);

  if (!loggedIn) {
    return mode === "login"
      ? <Login onLogin={() => setLoggedIn(true)} onSwitch={() => setMode("register")} />
      : <Register onSwitch={() => setMode("login")} />;
  }
  if (!me) return <p className="container">Loading...</p>;

  const reload = () => setRefresh(refresh + 1);

  return (
    <div>
      <div className="navbar">
        <h1>Clinic Booking</h1>
        <div>
          {me.username} <span className="badge">{me.role}</span>
          <button onClick={logout}>Logout</button>
        </div>
      </div>
      <div className="container">
        <div className="card">
          <h2>Our doctors</h2>
          {doctors.map((d) => <p key={d.id}>{d.name} - {d.specialization}</p>)}
        </div>
        {me.role === "patient" && <div className="card"><Slots refresh={refresh} onChange={reload} /></div>}
        {me.role === "doctor" && <div className="card"><AddSlot onChange={reload} /></div>}
        {me.role === "admin" && <div className="card"><AddDoctor onChange={reload} /></div>}
        <div className="card"><MyAppointments refresh={refresh} onChange={reload} role={me.role} /></div>
      </div>
    </div>
  );
}