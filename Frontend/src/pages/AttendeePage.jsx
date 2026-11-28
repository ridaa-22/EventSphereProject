import App from "../App";

export default function AttendeePage({ user, onLogout }) {
  return <App view="attendee" user={user} onLogout={onLogout} />;
}