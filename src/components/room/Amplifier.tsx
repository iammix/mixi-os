import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getSignal, needleAngle } from './ampSignal';

// The stereo amplifier in the record console (scripts/build_amplifier.py). While music plays its
// power lamp and meters light up and the needles swing with the speakers; when it stops they sink
// back and the meters dim.

const STANDBY = 0.04;
const FACE_GLOW = 0.9;
const LAMP_GLOW = 1.6;
// How quickly (per second) the lights warm up, and the needles rise and fall: up with a beat, and
// back more slowly, like the real thing.
const WARM_UP = 2.5;
const RISE = 18;
const FALL = 5;

const Amplifier: React.FC<{ scene: THREE.Object3D }> = ({ scene }) => {
    const parts = useMemo(() => {
        const mesh = (name: string) => scene.getObjectByName(name) as THREE.Mesh | undefined;
        const material = (name: string) => mesh(name)?.material as THREE.MeshStandardMaterial | undefined;
        return {
            left: mesh('Amplifier_needle_left'),
            right: mesh('Amplifier_needle_right'),
            // Both meters share a material.
            face: material('Amplifier_meter_left'),
            lamp: material('Amplifier_power_lamp'),
        };
    }, [scene]);
    const state = useRef({ warm: 0, left: 0, right: 0 });

    useFrame((_, rawDelta) => {
        const delta = Math.min(rawDelta, 0.1);
        const s = state.current;
        const signal = getSignal();
        s.warm = THREE.MathUtils.damp(s.warm, signal.on > 0.02 ? 1 : 0, WARM_UP, delta);
        if (parts.face) parts.face.emissiveIntensity = THREE.MathUtils.lerp(STANDBY, FACE_GLOW, s.warm);
        if (parts.lamp) parts.lamp.emissiveIntensity = THREE.MathUtils.lerp(STANDBY, LAMP_GLOW, s.warm);

        (['left', 'right'] as const).forEach((side) => {
            s[side] = THREE.MathUtils.damp(s[side], signal[side], signal[side] > s[side] ? RISE : FALL, delta);
            // Clockwise as you look at it.
            const needle = parts[side];
            if (needle) needle.rotation.z = -needleAngle(s[side]);
        });
    });

    return null;
};

export default Amplifier;
