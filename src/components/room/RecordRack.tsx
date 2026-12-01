import React, { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Album, RACK_ALBUMS, coverUrl } from './albums';
import { RACK_ALBUM_PREFIX, RACK_FAN, RACK_LEFT, RACK_PANE, RACK_SLEEVE, getRackHover, setRackHover } from './rackState';

// The record rack under the turntable: the collection's records (RACK_ALBUMS) and nothing else,
// stacked next to each other against the console's middle divider. Pointing at them fans the stack
// apart like the macOS Dock: the one under the cursor comes out furthest, turned to show its cover,
// and its neighbours less the further away they are.

// The rack's shelf and the front edge the sleeves are flush with.
const SHELF_Y = 0.225;
const FRONT_Z = -1.265;
const LP = 0.33;
const SLEEVE_THICKNESS = 0.012;
// How far apart the records are stacked, a hair over their thickness so they don't overlap.
const STACK = 0.0125;

// How far the dock effect reaches either side of the cursor (in records), and how quickly it follows.
const REACH = 0.8;
const FOLLOW = 12;
// What the record under the cursor does at full strength.
const PULL = 0.3;
const RISE = 0.07;
const TURN = 0.8;
const GROW = 0.15;

type Slot = { object: THREE.Mesh; albumId: string; rest: THREE.Vector3; amount: number };

/** A square LP sleeve with the cover on both faces and a spine coloured from the artwork. */
function makeRecordSleeve(album: Album) {
    const spine = new THREE.MeshStandardMaterial({ color: '#3a3a3a', roughness: 0.7 });
    const cover = new THREE.MeshStandardMaterial({ roughness: 0.55 });
    cover.map = new THREE.TextureLoader().load(coverUrl(album), (texture) => {
        // Average the artwork down to one colour for the edges you see in the rack.
        const image = texture.image as HTMLImageElement;
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 1;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(image, 0, 0, 1, 1);
        const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
        spine.color.setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
    });
    cover.map.colorSpace = THREE.SRGBColorSpace;
    cover.map.anisotropy = 8;
    // Box faces in three's order: +x and -x (the covers), +y, -y, +z (the spine, facing the room), -z.
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(SLEEVE_THICKNESS, LP, LP), [cover, cover, spine, spine, spine, spine]);
    mesh.name = `${RACK_ALBUM_PREFIX}${album.id}`;
    mesh.userData.albumId = album.id;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
}

/** The bookend at the end of the records (scripts/build_console_extras.py). */
const BOOKEND = 'Record_bookend';

/** Where record `i` is along the rack, from stacked (`open` 0) to fanned out (1). */
const recordX = (i: number, open: number) => RACK_LEFT + (i + 0.5) * THREE.MathUtils.lerp(STACK, RACK_FAN, open);

/** Swap the modelled sleeves for the records, stacked in the order they were added. */
function buildRack(scene: THREE.Object3D) {
    const modelled: { object: THREE.Object3D; parent: THREE.Object3D }[] = [];
    scene.traverse((o) => {
        if (RACK_SLEEVE.test(o.name) && o.parent) modelled.push({ object: o, parent: o.parent });
    });
    modelled.forEach(({ object }) => object.removeFromParent());

    const slots: Slot[] = RACK_ALBUMS.map((album, i) => {
        const object = makeRecordSleeve(album);
        object.position.set(recordX(i, 0), SHELF_Y + LP / 2, FRONT_Z - LP / 2);
        scene.add(object);
        return { object, albumId: album.id, rest: object.position.clone(), amount: 0 };
    });

    // Stacked records are only a few pixels wide, so the cursor points at this pane instead. It's as
    // wide as the fanned-out records, and stays put while they move.
    const width = RACK_FAN * RACK_ALBUMS.length;
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(width, LP), new THREE.MeshBasicMaterial({ visible: false }));
    pane.name = RACK_PANE;
    pane.position.set(RACK_LEFT + width / 2, SHELF_Y + LP / 2, FRONT_Z);
    scene.add(pane);

    const dispose = () => {
        pane.removeFromParent();
        pane.geometry.dispose();
        pane.material.dispose();
        slots.forEach(({ object }) => {
            object.removeFromParent();
            object.geometry.dispose();
            new Set(object.material as THREE.MeshStandardMaterial[]).forEach((m) => {
                m.map?.dispose();
                m.dispose();
            });
        });
        modelled.forEach(({ object, parent }) => parent.add(object));
    };
    return { slots, bookend: scene.getObjectByName(BOOKEND), open: 0, dispose };
}

const RecordRack: React.FC<{ scene: THREE.Object3D; zoomed: boolean }> = ({ scene, zoomed }) => {
    const rackRef = useRef<ReturnType<typeof buildRack> | null>(null);
    // Built in an effect so it's torn down and rebuilt cleanly (StrictMode runs effects twice).
    useEffect(() => {
        const built = buildRack(scene);
        rackRef.current = built;
        return () => {
            setRackHover(undefined);
            rackRef.current = null;
            built.dispose();
        };
    }, [scene]);

    useFrame((_, rawDelta) => {
        const rack = rackRef.current;
        if (!rack) return;
        const delta = Math.min(rawDelta, 0.1);
        const hovered = zoomed ? undefined : getRackHover();
        const focus = rack.slots.findIndex((s) => s.albumId === hovered);
        rack.open = THREE.MathUtils.damp(rack.open, focus < 0 ? 0 : 1, FOLLOW, delta);

        // The bookend stays up against the last record.
        if (rack.bookend) rack.bookend.position.x = recordX(rack.slots.length - 0.5, rack.open);

        rack.slots.forEach((slot, i) => {
            const target = focus < 0 ? 0 : Math.exp(-(((i - focus) / REACH) ** 2));
            slot.amount = THREE.MathUtils.damp(slot.amount, target, FOLLOW, delta);
            const a = slot.amount;
            const { object, rest } = slot;
            // Slide the record out, lift it and turn its cover towards the room.
            object.position.set(recordX(i, rack.open), rest.y + a * RISE, rest.z + a * PULL);
            object.rotation.y = -a * TURN;
            object.scale.setScalar(1 + a * GROW);
        });
    });

    return null;
};

export default RecordRack;
