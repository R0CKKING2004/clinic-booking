import { useState } from "react";
import api from "./api";

export default function Login({ portal, onLogin, onRegister }) {
  const isStaff = portal === "staff";
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    localStorage.removeItem("access");
    try {
      const res = await api.post("login/", { username, password });
      localStorage.setItem("access", res.data.access);
      const me = await api.get("me/");
      const isStaffAccount = me.data.role === "doctor" || me.data.role === "admin";
      if (isStaffAccount !== isStaff) {
        localStorage.removeItem("access");
        setError(isStaff
          ? "This is a patient account. Please use the Patient login."
          : "This is a staff account. Please use the Staff / Doctor login.");
        return;
      }
      onLogin();
    } catch (err) {
      if (err.response?.status === 401) setError("Wrong username or password");
      else setError("Cannot reach the server. Wait a minute and try again.");
    }
  }

  return (
    <div className="card auth-box">
      <h2>{isStaff ? "Staff / Doctor login" : "Patient login"}</h2>
      <form onSubmit={handleSubmit}>
        <input placeholder="Username" value={username} onChange={(e) => setUsername(e.target.value)} />
        <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <button type="submit">Login</button>
        {error && <p className="error">{error}</p>}
      </form>
      {!isStaff && (
        <p>New patient? <button className="link-btn" onClick={onRegister}>Create an account</button></p>
      )}
    </div>
  );
}
