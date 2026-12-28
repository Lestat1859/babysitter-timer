import { isValid, parseISO, startOfDay } from "date-fns";
import { onValue, ref } from "firebase/database";
import { useEffect, useState } from "react";
import { useRecoilState } from "recoil";
import type { IPriceTimeInterval } from "../interfaces/IPriceTimeInterval";
import { priceTimeIntervalState } from "../recoil/recoil_states";
import { firebaseDatabase } from "../utils/firebase";

function calendarDate(value: unknown) {
    // Les premiers tarifs utilisaient des timestamps Firebase en millisecondes.
    if (typeof value === "number") return startOfDay(new Date(value));
    if (typeof value === "string") return parseISO(value.slice(0, 10));
    return new Date(NaN);
}

export function usePriceIntervals() {
    const [priceIntervals, setIntervals] = useRecoilState(priceTimeIntervalState);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => onValue(ref(firebaseDatabase, "PriceTimeInterval/"), snapshot => {
        const intervals: IPriceTimeInterval[] = [];
        let invalid = false;
        snapshot.forEach(child => {
            const value = child.val();
            const begin = calendarDate(value.begin);
            const end = value.end == null ? undefined : calendarDate(value.end);
            if (!isValid(begin) || (end && !isValid(end)) || !Number.isFinite(value.price)) {
                invalid = true;
                return;
            }
            intervals.push({ id: child.key!, begin, end, price: value.price, userId: value.userId });
        });
        setIntervals(intervals);
        setError(invalid ? "Certains tarifs ont une date ou un montant invalide." : "");
        setLoading(false);
    }, () => {
        setIntervals([]);
        setError("Impossible de charger les tarifs. Réessayez en actualisant la page.");
        setLoading(false);
    }), [setIntervals]);

    return { priceIntervals, loading, error };
}
