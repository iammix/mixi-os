import React, { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { DISPLAY_NAME, LIFT_NAME, MIDDLE_NAME, deskHeight, deskLift, runDesk, subscribeDesk } from './desk';

// Moves the standing desk (desk.ts): the top with everything on it, and the columns' middle tubes
// half as far so they telescope. The handset under its front edge shows the height. Mounted before
// whatever follows the desk (the camera, the lamps), so they're never a frame behind.

const DISPLAY_WIDTH = 208;
const DISPLAY_HEIGHT = 80;

function drawHeight(canvas: HTMLCanvasElement) {
    const g = canvas.getContext('2d');
    if (!g) return;
    g.fillStyle = '#050607';
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = '#dff3ff';
    g.font = 'bold 68px "Courier New", monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(String(deskHeight()), canvas.width / 2, canvas.height / 2 + 4);
}

const StandingDesk: React.FC<{ scene: THREE.Object3D }> = ({ scene }) => {
    const parts = useMemo(() => ({ lift: scene.getObjectByName(LIFT_NAME), middle: scene.getObjectByName(MIDDLE_NAME) }), [scene]);

    useEffect(() => {
        const mesh = scene.getObjectByName(DISPLAY_NAME) as THREE.Mesh | undefined;
        if (!mesh) return;
        const canvas = document.createElement('canvas');
        canvas.width = DISPLAY_WIDTH;
        canvas.height = DISPLAY_HEIGHT;
        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        // glTF texture coordinates start at the top.
        texture.flipY = false;
        texture.anisotropy = 8;
        const material = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false });
        const original = mesh.material;
        mesh.material = material;
        const draw = () => {
            drawHeight(canvas);
            texture.needsUpdate = true;
        };
        draw();
        const unsubscribe = subscribeDesk(draw);
        return () => {
            unsubscribe();
            mesh.material = original;
            texture.dispose();
            material.dispose();
        };
    }, [scene]);

    useFrame((_, delta) => {
        runDesk(Math.min(delta, 0.1));
        const lift = deskLift();
        if (parts.lift) parts.lift.position.y = lift;
        if (parts.middle) parts.middle.position.y = lift / 2;
    });

    return null;
};

export default StandingDesk;
