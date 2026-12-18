export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="auth">
      <div className="auth__panel card">
        <div className="brand brand--center">
          <span className="brand__logo">J</span> JobTrack
        </div>
        <h1>{title}</h1>
        <p className="muted">{subtitle}</p>
        {children}
      </div>
    </div>
  );
}
