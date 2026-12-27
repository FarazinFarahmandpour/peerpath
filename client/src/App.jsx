import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import MobileContainer from "./components/MobileContainer";
import Header from "./components/Header";
import SignUp from "./pages/auth/SignUp";
import VerifyEmail from "./pages/auth/VerifyEmail";
import Login from "./pages/auth/Login";
import ProfileSetup1 from "./pages/profile/ProfileSetup1";
import ProfileSetup2 from "./pages/profile/ProfileSetup2";
import AddMySkill from "./pages/profile/AddMySkill";
import AddNeededSkill from "./pages/profile/AddNeededSkill";
import AddTime from "./pages/booking/AddTime";
import GetTime from "./pages/booking/GetTime";
import BookingSuccess from "./pages/booking/BookingSuccess";
import ClassCompleted from "./pages/booking/ClassCompleted";
import MySchedule from "./pages/booking/MySchedule";
import FindMentor from "./pages/mentors/FindMentor";
import MentorProfile from "./pages/mentors/MentorProfile";
import AdminDashboard from "./pages/admin/AdminDashboard";

function Placeholder({ title }) {
    return (
        <MobileContainer>
            <Header />
            <main className="flex-1 flex flex-col items-center justify-center p-6 text-center">
                <h1 className="text-2xl font-bold text-navy">{title}</h1>
                <p className="text-sm text-gray-500 mt-2">Coming Soon</p>
            </main>
        </MobileContainer>
    );
}

export default function App() {
    return (
        <AuthProvider>
            <BrowserRouter>
                <Routes>
                    <Route path="/" element={<FindMentor />} />
                    <Route path="/mentors/:id" element={<MentorProfile />} />
                    <Route path="/signup" element={<SignUp />} />
                    <Route path="/verify-email/:token?" element={<VerifyEmail />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/profile-setup-1" element={<ProfileSetup1 />} />
                    <Route path="/profile-setup-2" element={<ProfileSetup2 />} />
                    <Route path="/add-my-skill" element={<AddMySkill />} />
                    <Route path="/add-needed-skill" element={<AddNeededSkill />} />
                    <Route path="/add-time" element={<AddTime />} />
                    <Route path="/get-time/:mentorId" element={<GetTime />} />
                    <Route path="/booking-success/:id" element={<BookingSuccess />} />
                    <Route path="/class-completed/:id" element={<ClassCompleted />} />
                    <Route path="/schedule" element={<MySchedule />} />
                    <Route path="/chat" element={<Placeholder title="Chat (Person 2)" />} />
                    <Route path="/admin" element={<AdminDashboard />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </BrowserRouter>
        </AuthProvider>
    );
}
