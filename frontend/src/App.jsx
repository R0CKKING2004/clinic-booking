import { useState, useEffect } from "react";
import api from "./api";
import Login from "./Login";
import Slots from "./Slots";                                // new import
import MyAppointments from "./MyAppointments";              // new import

export default function App() {
  const [loggedIn, setLoggedIn] = useState(!!localStorage.getItem("access"));
  const [doctors, setDoctors] = useState([]);
  const [refresh, setRefresh] = useState(0);                // new line: a number we increase to reload the lists

  useEffect(() => {
    if (loggedIn) {
      api.get("doctors/")
        .then((res) => setDoctors(res.data))
        .catch(() => {
          localStorage.removeItem("access");
          setLoggedIn(false);
        });
    }
  }, [loggedIn]);

  function logout() {
    localStorage.removeItem("access");
    setLoggedIn(false);
  }

  if (!loggedIn) return <Login onLogin={() => setLoggedIn(true)} />;

  return (
    <div>
      <h1>Clinic Booking</h1>
      <button onClick={logout}>Logout</button>
      <h2>Doctors</h2>
      {doctors.map((d) => (
        <p key={d.id}>{d.name} - {d.specialization}</p>
      ))}
      <Slots refresh={refresh} onChange={() => setRefresh(refresh + 1)} />               {/* new */}
      <MyAppointments refresh={refresh} onChange={() => setRefresh(refresh + 1)} />      {/* new */}
    </div>
  );
}