import { isReading } from './reading';
import { useEased } from './useEased';

// How quickly the room settles down to read (per second): slow, like a lamp warming up.
const WARM = 1.5;

/** How far the room has settled down to read, 0 to 1. Read `.current` in useFrame. */
export const useReadingLight = () => useEased(isReading, WARM);
