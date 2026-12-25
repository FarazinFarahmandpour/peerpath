import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import MobileContainer from "./components/MobileContainer";
import Header from "./components/Header";

function Placeholder({ title }) {
  return (
      <MobileContainer>
        <Header />
        <main className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <h1 className="text-2xl font-bold text-navy">{title}</h1>
          <p className="text-sm text-gray-500 mt-2">PeerPath Skeleton Ready</p>
        </main>
      </MobileContainer>
  );
}

export default function App() {
  return (
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Placeholder title="Find a Mentor (Home)" />} />
            <Route path="/signup" element={<Placeholder title="Sign Up" />} />
            <Route path="/verify-email/:token?" element={<Placeholder title="Verify Email" />} />
            <Route path="/login" element={<Placeholder title="Login" />} />
            <Route path="/profile-setup-1" element={<Placeholder title="Profile Setup 1/2" />} />
            <Route path="/profile-setup-2" element={<Placeholder title="Profile Setup 2/2" />} />
            <Route path="/add-my-skill" element={<Placeholder title="Add My Skill" />} />
            <Route path="/add-needed-skill" element={<Placeholder title="Add Needed Skill" />} />
            <Route path="/add-time" element={<Placeholder title="Add Time (Person 2)" />} />
            <Route path="/schedule" element={<Placeholder title="My Schedule (Person 2)" />} />
            <Route path="/chat" element={<Placeholder title="Chat (Person 2)" />} />
            <Route path="/admin" element={<Placeholder title="Admin Dashboard" />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
  );
}
