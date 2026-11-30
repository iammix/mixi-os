import { useEffect, useState } from 'react';
import { lightsOut, subscribeLights } from './lightsOut';

/** Whether the lights are out, kept up to date: the switch, and the night coming and going. */
export function useLightsOut() {
    const [out, setOut] = useState(lightsOut);
    useEffect(() => {
        const check = () => setOut(lightsOut());
        const unsubscribe = subscribeLights(check);
        const timer = window.setInterval(check, 15000);
        return () => {
            unsubscribe();
            clearInterval(timer);
        };
    }, []);
    return out;
}
