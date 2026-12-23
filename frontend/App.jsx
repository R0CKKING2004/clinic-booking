import { useState, useEffect } from "react";
import api from "./api";
import Landing from "./Landing";
import Login from "./Login";
import Register from "./Register";
import RegisterStaff from "./RegisterStaff";
import Slots from "./Slots";
import AddSlot from "./AddSlot";
import AddDoctor from "./AddDoctor";
import MyAppointments from "./MyAppointments";
import Profile from "./Profile";
import Management from "./Management";

export default function App() {
  const [loggedIn, setLoggedIn] = useState(!!localStorage.getItem("access"));
  const [view, setView] = useState("landing");
  const [page, setPage] = useState("home");
  const [me, setMe] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [refresh, setRefresh] = useState(0);

  function logout() {
    localStorage.removeItem("access");
    setMe(null);
    setPage("home");
    setView("landing");
    setLoggedIn(false);
  }

  useEffect(() => {
    if (loggedIn) {
      api.get("me/").then((res) => setMe(res.data)).catch(logout);
      api.get("doctors/").then((res) => setDoctors(res.data)).catch(logout);
    }
  }, [loggedIn, refresh]);

  if (!loggedIn) {
    if (view === "landing") return <Landing onChoose={setView} />;
    return (
      <div>
        <div className="navbar">
          <div className="brand"><h1>Vairam Hospital</h1><span>Appointment Booking</span></div>
          <button className="outline" onClick={() => setView("landing")}>&larr; Back</button>
        </div>
        {view === "register" ? (
          <Register onSwitch={() => setView("login-patient")} />
        ) : view === "register-staff" ? (
          <RegisterStaff onSwitch={() => setView("login-staff")} />
        ) : (
          <Login portal={view === "login-staff" ? "staff" : "patient"}
                 onLogin={() => setLoggedIn(true)}
                 onRegister={() => setView("register")} />
        )}
      </div>
    );
  }
  if (!me) return <p className="container">Loading...</p>;

  const reload = () => setRefresh(refresh + 1);

  return (
    <div>
      <div className="navbar">
        <div className="brand"><h1>Vairam Hospital</h1><span>Appointment Booking</span></div>
        <div>
          {me.username} <span className="badge">{me.role}</span>
          <button className="outline" onClick={() => setPage(page === "profile" ? "home" : "profile")}>
            {page === "profile" ? "Home" : "My profile"}
          </button>
          <button className="outline" onClick={logout}>Logout</button>
        </div>
      </div>
      {page === "profile" ? (
        <Profile me={me} onSaved={(data) => setMe(data)} onBack={() => setPage("home")} />
      ) : (
        <div className="container">
          {me.role === "admin" && <Management refresh={refresh} onChange={reload} />}
          <div className="card">
            <h2>Our doctors</h2>
            <div className="doctor-grid">
              {doctors.map((d) => (
                <div className="doctor-card" key={d.id}>
                  <strong>Dr. {d.name}</strong>
                  <span>{d.specialization}</span>
                </div>
              ))}
            </div>
          </div>
          {me.role === "patient" && <div className="card"><Slots refresh={refresh} onChange={reload} /></div>}
          {me.role === "doctor" && <div className="card"><AddSlot onChange={reload} /></div>}
          {me.role === "admin" && <div className="card"><AddDoctor onChange={reload} /></div>}
          <div className="card"><MyAppointments refresh={refresh} onChange={reload} role={me.role} /></div>
        </div>
      )}
    </div>
  );
}s