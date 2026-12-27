import { useEffect, useState } from "react";
import api from "../services/api";

// Loads one booking for the receipt pages
export default function useBooking(id) {
    const [booking, setBooking] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        let ignore = false;
        api.get(`/bookings/${id}`)
            .then((res) => !ignore && setBooking(res.data))
            .catch((err) => {
                if (!ignore) setError(err.response?.data?.message || "Could not load this booking.");
            });
        return () => {
            ignore = true;
        };
    }, [id]);

    return { booking, setBooking, error };
}
