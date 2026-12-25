import { useState, useEffect } from "react";
import api from "./api";
import "./theme.css";
import Landing from "./Landing";
import Login from "./Login";
import Register from "./Register";
import PatientBooking from "./PatientBooking";
import AddSlot from "./AddSlot";
import AddDoctor from "./AddDoctor";
import MyAppointments from "./MyAppointments";
import Profile from "./Profile";
import DoctorPanel from "./DoctorPanel";
import ForcePassword from "./ForcePassword";
import AdminOverview from "./AdminOverview";
import AdminPeople from "./AdminPeople";

const TABS = {
  admin: [["overview", "Overview"], ["appointments", "Appointments"], ["doctors", "Doctors"], ["patients", "Patients"]],
  doctor: [["overview", "Overview"], ["appointments", "Appointments"], ["slots", "My slots"]],
  patient: [["book", "Book appointment"], ["appointments", "My appointments"]],
};

export default function App() {
  const [loggedIn, setLoggedIn] = useState(!!localStorage.getItem("access"));
  const [view, setView] = useState("landing");
  const [page, setPage] = useState("home");
  const [tab, setTab] = useState("");
  const [me, setMe] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [refresh, setRefresh] = useState(0);

  function logout() {
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    setMe(null);
    setPage("home");
    setTab("");
    setView("landing");
    setLoggedIn(false);
  }

  useEffect(() => {
    if (loggedIn) {
      api.get("me/").then((res) => setMe(res.data)).catch((err) => { if (err.response?.status === 401) logout(); });
      api.get("doctors/").then((res) => setDoctors(res.data)).catch((err) => { if (err.response?.status === 401) logout(); });
    }
  }, [loggedIn, refresh]);

  // Live updates: refresh every 10 seconds, and when the tab becomes visible again
  useEffect(() => {
    if (!loggedIn) return;
    const bump = () => {
      if (document.visibilityState === "visible") setRefresh((r) => r + 1);
    };
    const timer = setInterval(bump, 10000);
    document.addEventListener("visibilitychange", bump);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", bump);
    };
  }, [loggedIn]);

  if (!loggedIn) {
    if (view === "landing") return <Landing onChoose={setView} />;
    const back = () => setView("landing");
    if (view === "register") return <Register onBack={back} onSwitch={() => setView("login-patient")} />;
    const portal = view === "login-patient" || view === "register" ? "patient" : "staff";
    return (
      <Login portal={portal}
             onBack={back}
             onLogin={() => setLoggedIn(true)}
             onRegister={() => setView("register")} />
    );
  }
  if (!me) return <p className="container">Loading...</p>;

  const reload = () => setRefresh((r) => r + 1);
  if (me.must_change_password) {
    return <ForcePassword me={me} onDone={reload} onLogout={logout} />;
  }
  const tabs = TABS[me.role] || TABS.patient;
  const current = tabs.some((t) => t[0] === tab) ? tab : tabs[0][0];

  return (
    <div className={`theme-${me.role}`}>
      <div className="navbar">
        <div className="brand"><h1>Vairam Hospital</h1><span>Appointment Booking</span></div>
        <div className="nav-right">
          <span className="who">{me.username}</span> <span className="badge">{me.role}</span>
          <button className="outline" onClick={() => setPage(page === "profile" ? "home" : "profile")}>
            {page === "profile" ? "Home" : "My profile"}
          </button>
          <button className="outline" onClick={logout}>Logout</button>
        </div>
      </div>

      {page === "profile" ? (
        <Profile me={me} onSaved={(data) => setMe(data)} onBack={() => setPage("home")} />
      ) : (
        <div>
          <div className="tabbar">
            <div className="tabs">
              {tabs.map(([key, label]) => (
                <button key={key} className={`tab ${current === key ? "active" : ""}`} onClick={() => setTab(key)}>
                  {label}
                </button>
              ))}
            </div>
            <span className="live" title="This page updates automatically every 10 seconds"><i /> Live</span>
          </div>

          <div className="container">
            {me.role === "admin" && current === "overview" && <AdminOverview refresh={refresh} />}
            {me.role === "admin" && current === "doctors" && (
              <div>
                <div className="card"><AddDoctor onChange={reload} /></div>
                <AdminPeople which="doctors" refresh={refresh} onChange={reload} />
              </div>
            )}
            {me.role === "admin" && current === "patients" && <AdminPeople which="patients" refresh={refresh} onChange={reload} />}

            {me.role === "doctor" && current === "overview" && <DoctorPanel refresh={refresh} onChange={reload} />}
            {me.role === "doctor" && current === "slots" && <div className="card"><AddSlot onChange={reload} /></div>}

            {me.role === "patient" && current === "book" && (
              <PatientBooking doctors={doctors} refresh={refresh} onChange={reload} />
            )}

            {current === "appointments" && (
              <div className="card"><MyAppointments refresh={refresh} onChange={reload} role={me.role} /></div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
