import { useEffect, useState } from "react";
import { MailOpen } from "lucide-react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import MobileContainer from "../../components/MobileContainer";
import Header from "../../components/Header";
import api from "../../services/api";

export default function VerifyEmail() {
    const { token } = useParams();
    const location = useLocation();
    const navigate = useNavigate();
    const username = location.state?.username || "Student";
    const [status, setStatus] = useState(token ? "verifying" : "pending");

    useEffect(() => {
        if (!token) return;
        api
            .get(`/auth/verify/${token}`)
            .then(() => setStatus("verified"))
            .catch(() => setStatus("error"));
    }, [token]);

    return (
        <MobileContainer>
            <Header />
            <main className="flex-1 px-6 py-8 flex flex-col items-center justify-center text-center">
                <p className="text-xs font-semibold text-navy mb-6">Trade Time, Grow Minds.</p>

                <div className="w-28 h-28 rounded-3xl bg-amber-100 flex items-center justify-center shadow-sm mb-6">
                    <MailOpen className="w-14 h-14 text-amber-500" />
                </div>

                <h1 className="text-2xl font-extrabold text-navy">Hi! {username}</h1>
                <h2 className="text-lg font-bold text-navy mt-1">Welcome to PeerPath</h2>

                <p className="text-xs text-gray-500 mt-3 max-w-xs leading-relaxed">
                    {status === "verified"
                        ? "Your university email has been verified! You can now log in to your account."
                        : status === "error"
                            ? "Verification link is invalid or expired."
                            : "A confirmation link has been sent to your university inbox (and printed in server console for demo)."}
                </p>

                <button
                    onClick={() => navigate("/login")}
                    aria-label="Confirm your Email and go to Login"
                    className="mt-6 px-8 py-3 rounded-lg bg-receipt hover:bg-navy text-white text-sm font-semibold transition"
                >
                    {status === "verified" ? "Continue to Login" : "Confirm your Email"}
                </button>
            </main>

            <footer className="bg-navy text-white px-6 py-5">
                <p className="font-bold text-sm">PeerPath Campus Network</p>
                <p className="text-[11px] text-gray-300 mt-1">
                    Secure student-only environment (.edu verification).
                </p>
            </footer>
        </MobileContainer>
    );
}
