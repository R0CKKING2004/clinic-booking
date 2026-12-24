import { useState } from "react";
import "./auth.css";

const svg = (children) => (
  <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{children}</svg>
);

const ICONS = {
  user: svg(<><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 4-6 8-6s8 2 8 6" /></>),
  mail: svg(<><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></>),
  lock: svg(<><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>),
  phone: svg(<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />),
  id: svg(<><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="9" cy="11" r="2" /><path d="M6 16c0-2 6-2 6 0M15 10h3M15 13h3" /></>),
  med: svg(<path d="M12 5v14M5 12h14" />),
  key: svg(<><circle cx="8" cy="15" r="4" /><path d="m11 12 9-9M16 7l3 3" /></>),
};

export function Field({ icon, label, type = "text", value, onChange, name, required, maxLength, inputMode, autoComplete }) {
  const [show, setShow] = useState(false);
  const isPassword = type === "password";
  return (
    <label className="field">
      <span className="field-icon">{ICONS[icon]}</span>
      <span className="field-body">
        <small>{label}</small>
        <input
          name={name}
          type={isPassword && show ? "text" : type}
          value={value}
          onChange={onChange}
          required={required}
          maxLength={maxLength}
          inputMode={inputMode}
          autoComplete={autoComplete}
        />
      </span>
      {isPassword && (
        <button type="button" className="field-show" onClick={() => setShow(!show)}>
          {show ? "HIDE" : "SHOW"}
        </button>
      )}
    </label>
  );
}

export default function AuthLayout({ title, subtitle, heading, kicker, text, onBack, theme = "patient", children }) {
  return (
    <div className={`auth-page t-${theme}`}>
      <div className="auth-card">
        <div className="auth-form">
          {onBack && <button type="button" className="auth-back" onClick={onBack}>&larr; Back</button>}
          <h2>{title}</h2>
          <p className="auth-sub">{subtitle}</p>
          {children}
        </div>
        <div className="auth-art">
          <div className="auth-brand"><i /> Vairam Hospital</div>
          <div className="art-copy">
            <h3>{heading}</h3>
            <p className="art-kicker">{kicker}</p>
            <p className="art-text">{text}</p>
          </div>
          <span className="sphere s-main" />
          <span className="sphere s-big" />
        </div>
      </div>
    </div>
  );
}
