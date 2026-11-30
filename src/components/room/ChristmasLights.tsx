import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { christmasOverride, isChristmas } from './christmas';
import { daylight, roomNow, sunPosition } from './sun';
import { useDarkness } from './useDarkness';
import { WINDOW_PLACES, getWindowPlace } from './windowState';

// The Christmas lights round the window (scripts/build_christmas_lights.py). They're only up over
// Christmas (christmas.ts). By day they glow faintly; as it gets dark outside they come on properly
// and twinkle, one colour after another, and throw a little coloured light into the room. With the
// room's lights out (lightsOut) each colour casts its own pool from its stretch of the string, so
// the colours wash round the window as they twinkle.

const COLOURS = ['red', 'green', 'blue', 'amber', 'white'] as const;
const DAY_GLOW = 0.35;
const NIGHT_GLOW = 4;
// How fast the twinkle runs round the colours (cycles per second).
const TWINKLE = 0.35;
// With the lights out: where each colour's pool comes from, round the window (Blender x, y, z ->
// three.js x, z, -y), and how bright it is at the top of its twinkle.
const POOLS: Record<(typeof COLOURS)[number], [number, number, number]> = {
    red: [-1.95, 2.42, -0.3],
    green: [-1.95, 2.42, -1.4],
    blue: [-1.95, 1.75, -0.18],
    amber: [-1.95, 1.75, -1.52],
    white: [-1.95, 2.5, -0.85],
};
const POOL = 1.6;

const ChristmasLights: React.FC<{ scene: THREE.Object3D }> = ({ scene }) => {
    const parts = useMemo(() => {
        const root = scene.getObjectByName('Christmas_lights');
        const bulbs = COLOURS.map((name) => {
            const mesh = scene.getObjectByName(`Christmas_lights_${name}`) as THREE.Mesh | undefined;
            if (!mesh) return null;
            const material = (mesh.material as THREE.MeshStandardMaterial).clone();
            const color = material.color.clone();
            // The colour comes from the glow: a dark, matte bulb with no reflections keeps it from
            // washing out to pastel under the room's lights.
            material.emissive.copy(color);
            material.color.copy(color).multiplyScalar(0.15);
            material.roughness = 0.7;
            material.envMapIntensity = 0;
            mesh.material = material;
            return { material, color, name };
        }).filter((b): b is NonNullable<typeof b> => b !== null);
        return { root, bulbs };
    }, [scene]);

    const glow = useRef<THREE.PointLight>(null);
    const pools = useRef<Partial<Record<(typeof COLOURS)[number], THREE.PointLight | null>>>({});
    const darkness = useDarkness();
    const state = useRef({ up: false, light: 1, checked: -Infinity });
    const override = useMemo(() => christmasOverride(typeof location !== 'undefined' ? location.search : ''), []);
    const mixed = useMemo(() => new THREE.Color(), []);

    useFrame(({ clock }) => {
        const s = state.current;
        const t = clock.elapsedTime;
        // Whether they're up, and how dark it is outside: checked every half minute.
        if (t - s.checked > 30) {
            s.checked = t;
            const now = roomNow();
            s.up = override ?? isChristmas(now);
            const { lat, lon } = WINDOW_PLACES[getWindowPlace()];
            s.light = daylight(sunPosition(now, lat, lon).elevation);
        }
        if (parts.root) parts.root.visible = s.up;
        // The pools stay in the scene (hiding a light recompiles every material); they're just dark.
        if (!s.up) {
            if (glow.current) glow.current.intensity = 0;
            COLOURS.forEach((c) => pools.current[c] && (pools.current[c]!.intensity = 0));
            return;
        }

        const d = Math.max(0, darkness.current);
        // With the lights out they're at full glow whatever the time.
        const level = THREE.MathUtils.lerp(THREE.MathUtils.lerp(NIGHT_GLOW, DAY_GLOW, s.light), NIGHT_GLOW, d);
        mixed.setRGB(0, 0, 0);
        parts.bulbs.forEach(({ material, color, name }, i) => {
            // Each colour swells and dims in turn, so the twinkle runs along the string.
            const wave = 0.5 + 0.5 * Math.sin(2 * Math.PI * (TWINKLE * t - i / parts.bulbs.length));
            const brightness = level * (0.45 + 0.55 * wave * wave);
            material.emissiveIntensity = brightness;
            const pool = pools.current[name];
            if (pool) {
                pool.color.copy(color);
                pool.intensity = POOL * d * (brightness / NIGHT_GLOW);
            }
            mixed.r += color.r * brightness;
            mixed.g += color.g * brightness;
            mixed.b += color.b * brightness;
        });
        if (glow.current) {
            const total = Math.max(mixed.r, mixed.g, mixed.b, 1e-3);
            glow.current.color.setRGB(mixed.r / total, mixed.g / total, mixed.b / total);
            glow.current.intensity = 0.9 * (1 - s.light) * (1 - d);
        }
    });

    // A soft glow on the wall and the floor round the window (Blender x, y, z -> three.js x, z, -y).
    return (
        <>
            <pointLight ref={glow} position={[-1.9, 1.9, -0.85]} intensity={0} distance={2.4} decay={2} />
            {COLOURS.map((c) => (
                <pointLight key={c} ref={(l) => (pools.current[c] = l)} position={POOLS[c]} intensity={0} distance={1.9} decay={2} />
            ))}
        </>
    );
};

export default ChristmasLights;
