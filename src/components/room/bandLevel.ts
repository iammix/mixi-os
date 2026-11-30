/**
 * How loud a band of a spectrum is, 0..1: the loudest bin between `from` and `to` Hz, on a scale where
 * `quiet` dB (or less) is 0 and `loud` dB (or more) is 1. `hz` is the width of one bin.
 */
export function bandLevel(spectrum: Float32Array, hz: number, from: number, to: number, quiet: number, loud: number) {
    let peak = -Infinity;
    const last = Math.min(spectrum.length - 1, Math.floor(to / hz));
    for (let i = Math.ceil(from / hz); i <= last; i++) peak = Math.max(peak, spectrum[i]);
    return Math.min(1, Math.max(0, (peak - quiet) / (loud - quiet)));
}
