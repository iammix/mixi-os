import React, { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { lampPulledAt } from './lampPull';

// The floor lamp's pull-cord (scripts/build_reading_corner.py): it dips and springs back when it's
// pulled, and has an invisible target round it, as the cord itself is only a pixel wide. Clicks are
// handled by RoomScene, and the lamp by RoomLights.

const DIP = 0.035;
// How long the pull takes, and then how it bobs (radians per second) and settles (per second).
const PULL_SECONDS = 0.12;
const BOB = 22;
const SETTLE = 7;
// The target: how wide round the cord, and how far down it reaches (metres).
const TARGET_RADIUS = 0.05;
const TARGET_HEIGHT = 0.26;

/** How far down the cord is, `t` seconds after it was pulled. */
const dip = (t: number) => {
    if (t < PULL_SECONDS) return DIP * Math.sin((t / PULL_SECONDS) * (Math.PI / 2));
    const u = t - PULL_SECONDS;
    return u > 1.2 ? 0 : DIP * Math.cos(u * BOB) * Math.exp(-u * SETTLE);
};

const LampCord: React.FC<{ scene: THREE.Object3D }> = ({ scene }) => {
    const cord = useMemo(() => {
        const object = scene.getObjectByName('Lamp_pull_cord');
        // The model is cached, so remember where it rests rather than where it is if this remounts.
        return object ? { object, rest: (object.userData.restY ??= object.position.y) as number } : null;
    }, [scene]);

    useEffect(() => {
        if (!cord) return;
        const target = new THREE.Mesh(
            new THREE.CylinderGeometry(TARGET_RADIUS, TARGET_RADIUS, TARGET_HEIGHT, 12),
            new THREE.MeshBasicMaterial({ visible: false }),
        );
        target.name = 'Lamp pull cord target';
        target.position.y = -TARGET_HEIGHT / 2;
        cord.object.add(target);
        return () => {
            target.removeFromParent();
            target.geometry.dispose();
            target.material.dispose();
        };
    }, [cord]);

    useFrame(() => {
        if (cord) cord.object.position.y = cord.rest - dip((performance.now() - lampPulledAt()) / 1000);
    });

    return null;
};

export default LampCord;
