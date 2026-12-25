import { useEffect } from "react";
import "./landing.css";

export default function Landing({ onChoose }) {
  useEffect(() => {
    const base = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api/";
    fetch(base.replace(/api\/?$/, "")).catch(() => {});
  }, []);

  return (
    <div className="lp">
      <span className="orb o1" />
      <span className="orb o2" />
      <span className="orb o3" />
      <div className="lp-inner">
        <div className="lp-badge"><i /> Online appointment booking</div>
        <div className="lp-titlebox">
          <h1 className="lp-title">Vairam<span>Hospital</span></h1>
        </div>
        <p className="lp-tag">Compassionate care, booked in a minute. Choose your doctor, pick a time and walk in with your token.</p>
        <div className="lp-chips">
          <span>Easy booking</span>
          <span>Token and queue</span>
          <span>Email confirmations</span>
          <span>Secure login</span>
        </div>

        <div className="lp-ask">How would you like to continue?</div>
        <div className="lp-doors">
          <div className="lp-door patient">
            <div className="ico">🧑</div>
            <h2>Patient</h2>
            <p>Find a doctor, book a slot, pay the consultation fee and track your token.</p>
            <button className="lp-btn main" onClick={() => onChoose("login-patient")}>Login as patient</button>
            <button className="lp-btn alt" onClick={() => onChoose("register")}>Create an account</button>
          </div>
          <div className="lp-door staff">
            <div className="ico">🩺</div>
            <h2>Staff / Doctor</h2>
            <p>Doctors manage slots and patients. Hospital admins manage the whole hospital.</p>
            <button className="lp-btn main" onClick={() => onChoose("login-staff")}>Staff / Doctor login</button>
            <p className="fine">Doctor accounts are created by the hospital admin.</p>
          </div>
        </div>
        <div className="lp-foot">VAIRAM HOSPITAL &nbsp;|&nbsp; CARING FOR YOU, ALWAYS</div>
      </div>
    </div>
  );
}
