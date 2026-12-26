import { useState } from "react";
import { ArrowLeft, ChevronDown } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import MobileContainer from "../../components/MobileContainer";
import Header from "../../components/Header";
import CalendarPicker from "../../components/CalendarPicker";
import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";
import { addDays, formatDate, getEndTime, toDateKey } from "../../utils/dates";

const LOCATIONS = [
    { value: "Online", label: "Online" },
    { value: "In-Person", label: "In person" },
    { value: "Room", label: "Meeting room" },
];
const DURATIONS = [
    { value: 30, label: "30 min" },
    { value: 45, label: "45 min" },
    { value: 60, label: "1 hour" },
];
// 00:00, 00:15, 00:30 ... 23:45
const START_TIMES = Array.from({ length: 96 }, (_, i) =>
    `${String(Math.floor(i / 4)).padStart(2, "0")}:${String((i % 4) * 15).padStart(2, "0")}`
);

export default function AddTime() {
    const navigate = useNavigate();
    const { user } = useAuth();
    const mySkills = user?.mySkills || [];

    const [chosenSkill, setChosenSkill] = useState("");
    const [location, setLocation] = useState("Online");
    const [duration, setDuration] = useState(30);
    const [date, setDate] = useState(() => toDateKey(addDays(new Date(), 1)));
    const [startTime, setStartTime] = useState("09:00");
    const [calendarOpen, setCalendarOpen] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [added, setAdded] = useState([]);

    const skillName = chosenSkill || mySkills[0]?.name || "";
    const endTime = getEndTime(startTime, duration);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        try {
            setSaving(true);
            const res = await api.post("/availability", {
                skillName,
                location,
                date,
                startTime,
                duration,
            });
            setAdded((slots) => [res.data, ...slots]);
        } catch (err) {
            setError(err.response?.data?.message || "Could not add this time. Please try again.");
        } finally {
            setSaving(false);
        }
    };

    return (
        <MobileContainer>
            <Header />
            <main className="flex-1 px-6 pb-8">
                <div className="flex items-center gap-3 mb-6">
                    <button
                        onClick={() => navigate("/profile-setup-2")}
                        aria-label="Go Back"
                        className="w-9 h-9 rounded-xl border border-primary/30 flex items-center justify-center text-primary"
                    >
                        <ArrowLeft className="w-4 h-4" />
                    </button>
                    <div>
                        <h1 className="text-sm font-bold text-navy">Add Time</h1>
                        <p className="text-xs text-gray-500">Choose when you can teach</p>
                    </div>
                </div>

                {mySkills.length === 0 ? (
                    <div className="bg-white p-5 rounded-xl border border-dashed text-center">
                        <p className="text-sm text-navy">You need a skill before you can add a time.</p>
                        <Link
                            to="/add-my-skill"
                            className="inline-block mt-3 text-sm text-primary font-semibold hover:underline"
                        >
                            Add My skill
                        </Link>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div>
                            <label htmlFor="skill" className="text-xs font-semibold text-navy">Skills List</label>
                            <select
                                id="skill"
                                value={skillName}
                                onChange={(e) => setChosenSkill(e.target.value)}
                                className="mt-1.5 w-full bg-white border border-gray-200 rounded-xl px-3 py-3 text-sm text-navy"
                            >
                                {[...new Set(mySkills.map((skill) => skill.name))].map((name) => (
                                    <option key={name} value={name}>{name}</option>
                                ))}
                            </select>
                        </div>

                        <section className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 space-y-4">
                            <h2 className="text-base font-bold text-navy">Schedule an appointment</h2>

                            <div>
                                <label htmlFor="location" className="text-xs font-semibold text-navy">
                                    Select location
                                </label>
                                <select
                                    id="location"
                                    value={location}
                                    onChange={(e) => setLocation(e.target.value)}
                                    className="mt-1.5 w-full bg-white border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-navy"
                                >
                                    {LOCATIONS.map((item) => (
                                        <option key={item.value} value={item.value}>{item.label}</option>
                                    ))}
                                </select>
                            </div>

                            <fieldset>
                                <legend className="text-xs font-semibold text-navy">Time</legend>
                                <div className="mt-1.5 grid grid-cols-3 gap-1 bg-gray-100 rounded-lg p-1">
                                    {DURATIONS.map((item) => (
                                        <button
                                            key={item.value}
                                            type="button"
                                            onClick={() => setDuration(item.value)}
                                            aria-pressed={duration === item.value}
                                            className={`py-2 rounded-md text-xs font-semibold transition ${
                                                duration === item.value
                                                    ? "bg-white text-navy shadow-sm"
                                                    : "text-gray-600"
                                            }`}
                                        >
                                            {item.label}
                                        </button>
                                    ))}
                                </div>
                            </fieldset>

                            <div>
                                <p className="text-xs font-semibold text-navy">Date</p>
                                <button
                                    type="button"
                                    onClick={() => setCalendarOpen(!calendarOpen)}
                                    aria-expanded={calendarOpen}
                                    aria-label={`Date: ${formatDate(date)}`}
                                    className="mt-1.5 w-full flex items-center justify-between border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-navy"
                                >
                                    {formatDate(date)}
                                    <ChevronDown
                                        className={`w-4 h-4 transition ${calendarOpen ? "rotate-180" : ""}`}
                                    />
                                </button>
                                {calendarOpen && (
                                    <CalendarPicker
                                        value={date}
                                        onSelect={(day) => {
                                            setDate(day);
                                            setCalendarOpen(false);
                                        }}
                                    />
                                )}
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label htmlFor="from" className="block text-xs font-semibold text-navy">From</label>
                                    <select
                                        id="from"
                                        value={startTime}
                                        onChange={(e) => setStartTime(e.target.value)}
                                        className="mt-1.5 w-full bg-white border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-navy"
                                    >
                                        {START_TIMES.map((time) => (
                                            <option key={time} value={time}>{time}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <p className="text-xs font-semibold text-navy">To</p>
                                    <p className="mt-1.5 bg-gray-100 rounded-lg px-3 py-2.5 text-sm text-navy">
                                        {endTime || "Too late"}
                                    </p>
                                </div>
                            </div>
                        </section>

                        {error && (
                            <div role="alert" className="p-3 text-xs text-red-700 bg-red-50 rounded-lg border border-red-200">
                                {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={saving || !endTime}
                            className="w-full py-3 rounded-full bg-primary hover:bg-primaryDark text-white font-semibold text-sm transition disabled:opacity-60"
                        >
                            {saving ? "Adding..." : "Add to my Times"}
                        </button>
                    </form>
                )}

                {added.length > 0 && (
                    <section className="mt-6" aria-live="polite">
                        <h2 className="text-sm font-bold text-navy mb-3">Just added:</h2>
                        <ul className="space-y-2">
                            {added.map((slot) => (
                                <li key={slot._id} className="bg-white p-3 rounded-xl border border-gray-100 shadow-sm">
                                    <p className="text-sm font-semibold text-navy">{slot.skillName}</p>
                                    <p className="text-xs text-gray-500 mt-0.5">
                                        {formatDate(slot.date)}, {slot.startTime} - {slot.endTime}
                                    </p>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}
            </main>
        </MobileContainer>
    );
}
