import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';

/**
 * 0 or 1 as `on()` says, eased at `rate` (per second) so switching it fades. The first frame jumps
 * straight there. Read `.current` in useFrame (it's -1 until the first frame).
 */
export function useEased(on: () => boolean, rate: number) {
    const value = useRef(-1);
    useFrame((_, rawDelta) => {
        const target = on() ? 1 : 0;
        value.current = value.current < 0 ? target : value.current + (target - value.current) * (1 - Math.exp(-rate * Math.min(rawDelta, 0.1)));
    });
    return value;
}
