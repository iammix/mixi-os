import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { deskLift } from './desk';
import { SHADE_NAME, landing } from './lightsOut';
import { useDarkness } from './useDarkness';
import { useReadingLight } from './useReadingLight';

// The lights that only matter with the room's lights out (see lightsOut): the monitor's glow
// spilling onto the desk, and the desk lamp turned into a spotlight that follows the mouse round
// the room, its shade tilting after it. The lamp casts no shadows: it stands so low on the desk
// that the desk would hide most of the floor from it, and the beam should land where the mouse is
// (it pools on the desk under the lamp on the way, as a desk lamp does). Left alone (or on a touch screen) the lamp wanders slowly
// on its own; while the computer is in use it points at the keyboard.
//
// Positions are three.js (Blender x, z, -y), with the standing desk down: the glow and the lamp ride up
// with it.

RectAreaLightUniformsLib.init();

/** The monitor's panel: its centre, and its size. */
const SCREEN = { x: -1.03, y: 1.15, z: -1.585, width: 0.72, height: 0.4 };
const SCREEN_GLOW = 12;
/** The desk lamp's shade, where the beam comes from. */
const SHADE = new THREE.Vector3(-0.36, 1.1, -1.52);
const LAMP = 30;
/** Where the lamp points while the computer is in use: the keyboard. */
const KEYBOARD = new THREE.Vector3(-1.08, 0.8, -1.18);
/** How far the shade turns towards the beam (1 would point it straight at it). */
const SHADE_FOLLOW = 0.55;
// How quickly the beam catches up with the mouse (per second).
const SWEEP = 6;
// After this long without the mouse moving, the lamp wanders by itself (ms).
const IDLE_MS = 5000;

const LightsOutLights: React.FC<{ scene: THREE.Object3D; zoomed: boolean }> = ({ scene, zoomed }) => {
    const darkness = useDarkness();
    const readingLight = useReadingLight();
    const camera = useThree((s) => s.camera);
    const canvas = useThree((s) => s.gl.domElement);
    const screen = useRef<THREE.RectAreaLight>(null);
    const lamp = useRef<THREE.SpotLight>(null);
    const target = useMemo(() => {
        const t = new THREE.Object3D();
        t.position.set(-0.6, 0, -0.4);
        return t;
    }, []);
    const shade = useMemo(() => {
        const mesh = scene.getObjectByName(SHADE_NAME);
        return mesh ? { mesh, rest: mesh.quaternion.clone() } : null;
    }, [scene]);
    const pointer = useRef({ ndc: new THREE.Vector2(), moved: -Infinity });
    const tmp = useMemo(
        () => ({
            raycaster: new THREE.Raycaster(),
            aim: new THREE.Vector3(),
            shade: new THREE.Vector3(),
            dir: new THREE.Vector3(),
            turn: new THREE.Quaternion(),
            down: new THREE.Vector3(0, -1, 0),
            none: new THREE.Quaternion(),
        }),
        [],
    );

    // The mouse anywhere on the page (the app on the monitor sits on top of the canvas).
    useEffect(() => {
        const move = (e: PointerEvent) => {
            if (e.pointerType === 'touch') return;
            const rect = canvas.getBoundingClientRect();
            pointer.current.ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
            pointer.current.moved = performance.now();
        };
        window.addEventListener('pointermove', move, { passive: true });
        return () => window.removeEventListener('pointermove', move);
    }, [canvas]);

    // Aim the light at its target (the spot needs the target in the scene to follow it).
    useEffect(() => {
        if (lamp.current) lamp.current.target = target;
        screen.current?.lookAt(SCREEN.x, SCREEN.y, SCREEN.z + 1);
    }, [target]);

    useFrame(({ clock }, rawDelta) => {
        // Out of the way while someone reads by the floor lamp.
        const d = Math.max(0, darkness.current) * (1 - Math.max(0, readingLight.current));
        const delta = Math.min(rawDelta, 0.1);
        const lift = deskLift();
        tmp.shade.copy(SHADE);
        tmp.shade.y += lift;
        lamp.current?.position.copy(tmp.shade);
        if (screen.current) {
            screen.current.position.y = SCREEN.y + lift;
            // A screen's light breathes a little as what's on it changes.
            const flicker = 1 + 0.04 * Math.sin(clock.elapsedTime * 1.7) + 0.025 * Math.sin(clock.elapsedTime * 4.3);
            screen.current.intensity = SCREEN_GLOW * d * flicker;
        }
        // Always in the scene (switching a light off with `visible` recompiles every material).
        if (lamp.current) lamp.current.intensity = LAMP * d;
        if (d <= 0.001) {
            shade?.mesh.quaternion.copy(shade.rest);
            return;
        }

        // Where the beam should be: the keyboard, the spot under the mouse, or a slow wander.
        const { aim } = tmp;
        const t = clock.elapsedTime;
        if (zoomed) {
            aim.copy(KEYBOARD);
            aim.y += lift;
        } else if (performance.now() - pointer.current.moved < IDLE_MS) {
            tmp.raycaster.setFromCamera(pointer.current.ndc, camera);
            if (!landing(tmp.raycaster.ray, aim)) aim.copy(target.position);
        } else aim.set(-0.7 + 1.1 * Math.sin(t * 0.21), 0, -0.5 + 0.8 * Math.sin(t * 0.13 + 1));
        target.position.lerp(aim, 1 - Math.exp(-SWEEP * delta));
        target.updateMatrixWorld();

        // The shade turns part of the way towards the beam.
        if (shade) {
            tmp.dir.copy(target.position).sub(tmp.shade).normalize();
            tmp.turn.setFromUnitVectors(tmp.down, tmp.dir);
            tmp.none.identity().slerp(tmp.turn, SHADE_FOLLOW * d);
            shade.mesh.quaternion.copy(shade.rest).premultiply(tmp.none);
        }
    });

    return (
        <>
            <rectAreaLight
                ref={screen}
                position={[SCREEN.x, SCREEN.y, SCREEN.z]}
                width={SCREEN.width}
                height={SCREEN.height}
                color="#a9c0ff"
                intensity={0}
            />
            <spotLight
                ref={lamp}
                position={SHADE}
                color="#ffd49a"
                intensity={0}
                angle={0.42}
                penumbra={0.4}
                distance={6}
                decay={1.6}
            />
            <primitive object={target} />
        </>
    );
};

export default LightsOutLights;
