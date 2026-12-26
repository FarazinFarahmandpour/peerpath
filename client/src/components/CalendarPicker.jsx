import { useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { MONTHS, fromDateKey, toDateKey } from "../utils/dates";

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

export default function CalendarPicker({ value, onSelect }) {
    const selected = fromDateKey(value);
    const [month, setMonth] = useState(new Date(selected.getFullYear(), selected.getMonth(), 1));

    const today = toDateKey(new Date());
    const year = month.getFullYear();
    const monthIndex = month.getMonth();
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    const emptyCells = (month.getDay() + 6) % 7; // the week starts on Monday
    const isCurrentMonth = toDateKey(month).slice(0, 7) <= today.slice(0, 7);

    const changeMonth = (step) => setMonth(new Date(year, monthIndex + step, 1));

    return (
        <div className="mt-2 bg-white border border-gray-100 rounded-xl shadow-lg p-4">
            <div className="flex items-center justify-between mb-3">
                <button
                    type="button"
                    onClick={() => changeMonth(-1)}
                    disabled={isCurrentMonth}
                    aria-label="Previous month"
                    className="w-8 h-8 rounded-full bg-gray-50 flex items-center justify-center text-primary disabled:opacity-30"
                >
                    <ArrowLeft className="w-4 h-4" />
                </button>
                <p className="text-sm font-semibold text-navy" aria-live="polite">
                    {MONTHS[monthIndex]} {year}
                </p>
                <button
                    type="button"
                    onClick={() => changeMonth(1)}
                    aria-label="Next month"
                    className="w-8 h-8 rounded-full bg-gray-50 flex items-center justify-center text-primary"
                >
                    <ArrowRight className="w-4 h-4" />
                </button>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center">
                {WEEKDAYS.map((day) => (
                    <span key={day} className="text-[11px] text-gray-500 py-1">{day}</span>
                ))}
                {Array.from({ length: emptyCells }, (_, i) => (
                    <span key={`empty-${i}`} />
                ))}
                {Array.from({ length: daysInMonth }, (_, i) => {
                    const key = toDateKey(new Date(year, monthIndex, i + 1));
                    const isSelected = key === value;
                    return (
                        <button
                            key={key}
                            type="button"
                            disabled={key < today}
                            onClick={() => onSelect(key)}
                            aria-label={key}
                            aria-pressed={isSelected}
                            className={`h-9 rounded-lg text-xs font-medium transition disabled:text-gray-300 ${
                                isSelected ? "bg-primary text-white" : "text-navy enabled:hover:bg-gray-100"
                            }`}
                        >
                            {i + 1}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
