import { useState } from "react";
import { Star } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import MobileContainer from "../../components/MobileContainer";
import Header from "../../components/Header";
import ReceiptCard from "../../components/ReceiptCard";
import { useAuth } from "../../context/AuthContext";
import useBooking from "../../hooks/useBooking";
import api from "../../services/api";

export default function ClassCompleted() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const { booking, setBooking, error: loadError } = useBooking(id);
    const [stars, setStars] = useState(0);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const handleSubmit = async () => {
        setError("");
        try {
            setSaving(true);
            const res = await api.post(`/bookings/${id}/rate`, { rating: stars });
            setBooking(res.data);
        } catch (err) {
            setError(err.response?.data?.message || "Could not save your rating. Please try again.");
        } finally {
            setSaving(false);
        }
    };

    const isDone = booking?.status === "completed";
    const isMentor = Boolean(user) && booking?.mentor?._id === user._id;
    const peer = isMentor ? booking?.learner : booking?.mentor;
    const canRate = isDone && !isMentor && !booking.ratingGiven;
    const message = loadError || error || (booking && !isDone ? "This class is not completed yet." : "");

    return (
        <MobileContainer>
            <div className="print:hidden">
                <Header />
            </div>
            <main className="flex-1 px-6 pb-8">
                {!booking && !loadError && <p className="text-sm text-gray-500 text-center">Loading...</p>}

                {isDone && (
                    <ReceiptCard
                        title="Class Completed"
                        subtitle={isMentor ? "Thanks for teaching!" : "Nice work!"}
                        amountLabel={isMentor ? "Credits earned" : "Credits spent"}
                        amount={`${isMentor ? "+" : "-"}${booking.creditsCost}`}
                        details={[
                            ["Ref Number", booking.refNumber],
                            [
                                "Payment Time",
                                new Date(booking.completedAt).toLocaleString("en-GB", {
                                    day: "numeric",
                                    month: "short",
                                    year: "numeric",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                }),
                            ],
                            ["Taught Skill", booking.skillName],
                            [isMentor ? "Learner" : "Mentor", peer?.fullName || peer?.username || "Deleted user"],
                        ]}
                    />
                )}

                {canRate && (
                    <fieldset className="mt-6 text-center print:hidden">
                        <legend className="w-full text-sm font-semibold text-navy">How was your class?</legend>
                        <div className="mt-2 flex justify-center gap-1">
                            {[1, 2, 3, 4, 5].map((value) => (
                                <label key={value} className="cursor-pointer p-1 rounded-lg focus-within:ring-2 ring-primary">
                                    <input
                                        type="radio"
                                        name="rating"
                                        value={value}
                                        checked={stars === value}
                                        onChange={() => setStars(value)}
                                        aria-label={`${value} star${value > 1 ? "s" : ""}`}
                                        className="sr-only"
                                    />
                                    <Star
                                        className={`w-9 h-9 ${value <= stars ? "text-fab fill-fab" : "text-gray-300"}`}
                                    />
                                </label>
                            ))}
                        </div>
                    </fieldset>
                )}

                {isDone && booking.ratingGiven && (
                    <p className="mt-6 flex items-center justify-center gap-1 text-sm font-semibold text-navy">
                        {isMentor ? "Your rating:" : "You rated this class:"} {booking.ratingGiven}
                        <Star className="w-4 h-4 text-fab fill-fab" aria-hidden="true" />
                    </p>
                )}

                {message && (
                    <p role="alert" className="mt-4 p-3 text-sm text-red-700 bg-red-50 rounded-lg border border-red-200">
                        {message}
                    </p>
                )}

                {canRate && (
                    <button
                        onClick={handleSubmit}
                        disabled={!stars || saving}
                        className="mt-5 w-full py-3 rounded-full bg-primary hover:bg-primaryDark text-white font-semibold text-sm transition disabled:opacity-60 print:hidden"
                    >
                        {saving ? "Sending..." : "Submit"}
                    </button>
                )}
                <button
                    onClick={() => navigate("/schedule")}
                    className="mt-3 w-full py-3 text-primary font-semibold text-sm hover:underline print:hidden"
                >
                    My Schedule
                </button>
            </main>
        </MobileContainer>
    );
}
