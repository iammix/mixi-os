import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { deskLift } from './desk';
import { applyWeather, lookAt } from './skyLook';
import { getLampMode, lampLevel, setLampAuto } from './lampPull';
import { moonPhase } from './moon';
import { daylight, roomNow, sunPosition } from './sun';
import { useDarkness } from './useDarkness';
import { useReadingLight } from './useReadingLight';
import { getWeather } from './weather';
import { WINDOW_PLACES, getWindowPlace } from './windowState';

// The room's lights follow the sun over the place outside the window: by day the light comes in
// through the window and the lamps are off; as it gets dark outside the room dims, the floor lamp,
// desk lamp and picture lights come on and the window light turns to cool moonlight. Each light
// blends between a day and a night setting by how much daylight there is (sun.ts); switching the
// window to the other city fades over a couple of seconds. Try it with ?time=13:00 or ?time=22:00.
//
// With the lights out (lightsOut) the lamps and the soft fill go off: what's left is the light
// through the window (moonlight as bright as tonight's moon is full, or the day if it's daytime)
// and the lights in LightsOutLights and ChristmasLights.
//
// While someone reads in the lounge chair (reading) the floor lamp warms up, whatever the time or
// the light switch, and everything else dims. Its pull-cord (lampPull) switches just that lamp.

type Setting = { day: number; night: number };
const between = ({ day, night }: Setting, t: number) => night + (day - night) * t;

// Intensities by day and by night (approximations of the Blender lights; Blender Z-up -> three.js
// Y-up: x, z, -y).
const HEMI = { day: 0.6, night: 0.15 };
const KEY = { day: 2.6, night: 1.0 };
const FILL = { day: 1.1, night: 0.4 };
const WINDOW = { day: 2.0, night: 0.55 };
const BACK = { day: 0.5, night: 0.25 };
// With it lit; by day it's off.
const FLOOR_LAMP = 4;
const DESK_LAMP = { day: 0, night: 1.1 };
// With the standing desk down.
const DESK_LAMP_HEIGHT = 1.08;
const PICTURE_LIGHT = { day: 0.05, night: 0.32 };
const LAMP_GLOW = 2.4;
// How quickly the floor lamp follows its cord (per second).
const LAMP_SWITCH = 14;
const ENVIRONMENT = { day: 0.45, night: 0.25 };

// With the lights out, how much of each is left (0 is off). The window keeps the day, or by night
// takes the moonlight: MOON at a new moon, plus MOON_FULL more at a full one.
const LEFT_WHEN_OUT = { hemi: 0.07, key: 0.04, fill: 0.04, back: 0.12, environment: 0.12 };
const MOON = 0.06;
const MOON_FULL = 1.1;

// While reading: how much of every other light is left, and the floor lamp's light and glow.
const LEFT_WHEN_READING = 0.22;
const READING_LAMP = 5.5;
const READING_GLOW = 2.6;

const COLORS = {
    hemiSky: { day: new THREE.Color('#fff4e6'), night: new THREE.Color('#aab6e6') },
    hemiGround: { day: new THREE.Color('#4a3a2c'), night: new THREE.Color('#2a1f18') },
    key: { day: new THREE.Color('#fff0dc'), night: new THREE.Color('#ffb877') },
    fill: { day: new THREE.Color('#fff2e0'), night: new THREE.Color('#ffd4a3') },
    moon: new THREE.Color('#6f8fff'),
};

// The floor lamp's shade, whose glow follows it (set up in RoomScene's MATERIAL_TWEAKS).
const LAMP_MATERIALS = /lamp diffuser|backlit linen/i;
// How quickly the room catches up with the light outside (per second).
const EASE = 1.2;
// How often to look at the sun again, in seconds.
const CHECK_EVERY = 30;

const RoomLights: React.FC<{ scene: THREE.Object3D }> = ({ scene }) => {
    const { gl, scene: root } = useThree();
    const hemi = useRef<THREE.HemisphereLight>(null);
    const key = useRef<THREE.DirectionalLight>(null);
    const fill = useRef<THREE.DirectionalLight>(null);
    const windowLight = useRef<THREE.DirectionalLight>(null);
    const back = useRef<THREE.DirectionalLight>(null);
    const floorLamp = useRef<THREE.PointLight>(null);
    const deskLamp = useRef<THREE.PointLight>(null);
    const pictureLights = useRef<(THREE.PointLight | null)[]>([]);
    const state = useRef({ shown: -1, target: 1, sunColor: new THREE.Color('#ffffff'), checked: -Infinity, place: getWindowPlace(), moon: 0, pulled: 0, lampOn: 0 });
    const darkness = useDarkness();
    const readingLight = useReadingLight();

    // Soft image-based light so metals and glossy surfaces have something to reflect.
    useEffect(() => {
        const pmrem = new THREE.PMREMGenerator(gl);
        const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        root.environment = env;
        root.environmentIntensity = ENVIRONMENT.night;
        return () => {
            root.environment = null;
            env.dispose();
            pmrem.dispose();
        };
    }, [gl, root]);

    const lampMaterials = useMemo(() => {
        const found = new Set<THREE.MeshStandardMaterial>();
        scene.traverse((o) => {
            const material = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
            if ((o as THREE.Mesh).isMesh && material && LAMP_MATERIALS.test(material.name)) found.add(material);
        });
        return [...found];
    }, [scene]);

    useFrame(({ clock }, rawDelta) => {
        const s = state.current;
        const delta = Math.min(rawDelta, 0.1);
        const place = getWindowPlace();

        // Look at the sun now and then, and straight away when the window changes place.
        if (clock.elapsedTime - s.checked > CHECK_EVERY || place !== s.place) {
            s.checked = clock.elapsedTime;
            s.place = place;
            const { lat, lon } = WINDOW_PLACES[place];
            const weather = getWeather(place);
            const sun = sunPosition(roomNow(), lat, lon);
            s.target = daylight(sun.elevation, weather.cloud);
            // The light through the window takes the sky's colour: golden at sunset, white at noon.
            s.sunColor.set(applyWeather(lookAt(sun.elevation), weather).tint);
            // Clouds hide the moon too.
            s.moon = moonPhase(roomNow()).illumination * (1 - 0.7 * Math.min(1, Math.max(0, weather.cloud)));
        }
        // The first frame jumps straight there; after that the room eases towards it.
        s.shown = s.shown < 0 ? s.target : s.shown + (s.target - s.shown) * (1 - Math.exp(-EASE * delta));
        const t = s.shown;

        // How much of a light is left with the lights (partly) out.
        const d = Math.max(0, darkness.current);
        const left = (share: number) => 1 - (1 - share) * d;
        // ...and with someone reading: the floor lamp comes up, the rest goes down.
        const r = Math.max(0, readingLight.current);
        const dim = 1 - (1 - LEFT_WHEN_READING) * r;

        if (hemi.current) {
            hemi.current.intensity = between(HEMI, t) * left(LEFT_WHEN_OUT.hemi) * dim;
            hemi.current.color.lerpColors(COLORS.hemiSky.night, COLORS.hemiSky.day, t);
            hemi.current.groundColor.lerpColors(COLORS.hemiGround.night, COLORS.hemiGround.day, t);
        }
        if (key.current) {
            key.current.intensity = between(KEY, t) * left(LEFT_WHEN_OUT.key) * dim;
            key.current.color.lerpColors(COLORS.key.night, COLORS.key.day, t);
        }
        if (fill.current) {
            fill.current.intensity = between(FILL, t) * left(LEFT_WHEN_OUT.fill) * dim;
            fill.current.color.lerpColors(COLORS.fill.night, COLORS.fill.day, t);
        }
        if (windowLight.current) {
            const moonlit = between({ day: WINDOW.day, night: MOON + MOON_FULL * s.moon }, t);
            windowLight.current.intensity = THREE.MathUtils.lerp(between(WINDOW, t), moonlit, d) * dim;
            windowLight.current.color.lerpColors(COLORS.moon, s.sunColor, t);
        }
        if (back.current) back.current.intensity = between(BACK, t) * left(LEFT_WHEN_OUT.back) * dim;
        // The floor lamp follows the room unless its cord has been pulled.
        const auto = (1 - t) * (1 - d);
        setLampAuto(auto);
        const mode = getLampMode();
        s.pulled = THREE.MathUtils.damp(s.pulled, mode === 'auto' ? 0 : 1, LAMP_SWITCH, delta);
        if (mode !== 'auto') s.lampOn = lampLevel(mode, auto);
        const lamp = THREE.MathUtils.lerp(auto, s.lampOn, s.pulled);
        if (floorLamp.current) floorLamp.current.intensity = THREE.MathUtils.lerp(FLOOR_LAMP * lamp, READING_LAMP, r);
        if (deskLamp.current) {
            deskLamp.current.intensity = between(DESK_LAMP, t) * (1 - d) * dim;
            deskLamp.current.position.y = DESK_LAMP_HEIGHT + deskLift();
        }
        pictureLights.current.forEach((l) => l && (l.intensity = between(PICTURE_LIGHT, t) * (1 - d) * dim));
        lampMaterials.forEach((m) => (m.emissiveIntensity = THREE.MathUtils.lerp(LAMP_GLOW * lamp, READING_GLOW, r)));
        root.environmentIntensity = between(ENVIRONMENT, t) * left(LEFT_WHEN_OUT.environment) * dim;
    });

    return (
        <>
            <hemisphereLight ref={hemi} args={['#ffe9d2', '#3a2a20', HEMI.night]} />
            <directionalLight
                ref={key}
                position={[1, 6, 3]}
                color="#ffc78c"
                intensity={KEY.night}
                castShadow
                shadow-mapSize={[2048, 2048]}
                shadow-bias={-0.0004}
                shadow-normalBias={0.02}
                shadow-camera-left={-4}
                shadow-camera-right={4}
                shadow-camera-top={4}
                shadow-camera-bottom={-4}
                shadow-camera-near={0.5}
                shadow-camera-far={15}
            />
            <directionalLight ref={fill} position={[2, 5, 4]} color="#ffd4a3" intensity={FILL.night} />
            <directionalLight ref={windowLight} position={[-3.8, 4, -0.6]} color="#7aa0ff" intensity={WINDOW.night} />
            <directionalLight ref={back} position={[4, 4, -2]} color="#b3c9ff" intensity={BACK.night} />
            <pointLight ref={floorLamp} position={[1.8, 1.49, 0.74]} color="#ff9138" intensity={FLOOR_LAMP} distance={4} decay={2} />
            <pointLight ref={deskLamp} position={[-0.36, DESK_LAMP_HEIGHT, -1.52]} color="#ffa64d" intensity={DESK_LAMP.night} distance={1.5} decay={2} />
            {[0.64, 1.18, 1.72].map((x, i) => (
                <pointLight
                    key={x}
                    ref={(l) => (pictureLights.current[i] = l)}
                    position={[x, 1.86, -1.5]}
                    color="#ffa152"
                    intensity={PICTURE_LIGHT.night}
                    distance={1}
                    decay={2}
                />
            ))}
        </>
    );
};

export default RoomLights;
