import { useState } from "react";
import api from "./api";

export default function Login({ onLogin, onSwitch }) {      // onSwitch opens the signup page
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    localStorage.removeItem("access");                       // clear any old token before logging in
    try {
      const res = await api.post("login/", { username, password });
      localStorage.setItem("access", res.data.access);
      onLogin();
    } catch (err) {
      if (err.response?.status === 401) setError("Wrong username or password");   // a real wrong login
      else setError("Cannot reach the server. Wait a minute and try again.");      // network or sleeping server
    }
  }

  return (
    <div className="card auth-box">
      <h2>Login</h2>
      <form onSubmit={handleSubmit}>
        <input placeholder="Username" value={username} onChange={(e) => setUsername(e.target.value)} />
        <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <button type="submit">Login</button>
        {error && <p className="error">{error}</p>}
      </form>
      <p>New patient? <button className="link-btn" onClick={onSwitch}>Create an account</button></p>
    </div>
  );
}