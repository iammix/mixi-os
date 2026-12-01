import * as THREE from 'three';
import { RACK_ALBUMS } from './albums';

// The room's pointer handlers (RoomScene) report which record in the rack is under the cursor; the
// rack (RecordRack) reads it every frame to fan the stack apart and slide that record out.

/** The plain sleeves modelled in the console ("LP sleeve 00", "LP sleeve B12"... after GLTFLoader renaming). */
export const RACK_SLEEVE = /^LP_sleeve_/;
/** Names of the album sleeves the rack adds itself (see RecordRack). */
export const RACK_ALBUM_PREFIX = 'Rack album ';
/** The invisible pane in front of the records that the cursor points at (see RecordRack). */
export const RACK_PANE = 'Rack pane';

// The compartment the records are in, from the console's middle divider to its side (world x, metres).
export const RACK_LEFT = 1.194;
export const RACK_RIGHT = 1.905;
// Records stand this far apart fanned out, or closer once there are too many for the compartment.
const FAN = 0.045;
// The bookend's foot, past the last record.
export const RACK_BOOKEND = 0.08;
export const RACK_FAN = Math.min(FAN, (RACK_RIGHT - RACK_BOOKEND - RACK_LEFT) / Math.max(1, RACK_ALBUMS.length));

/** Which record is at `x` in a rack fanned out `fan` apart. */
export const rackIndexAt = (x: number, count = RACK_ALBUMS.length, fan = RACK_FAN) =>
    THREE.MathUtils.clamp(Math.floor((x - RACK_LEFT) / fan), 0, count - 1);

let hovered: string | undefined;

/** The album the cursor is on in the rack. */
export function setRackHover(albumId: string | undefined) {
    hovered = albumId;
}

export const getRackHover = () => hovered;

const rackAlbumOf = (object: THREE.Object3D): string | undefined =>
    object.name.startsWith(RACK_ALBUM_PREFIX) ? (object.userData.albumId as string) : undefined;

export const isRack = (object: THREE.Object3D) => object.name === RACK_PANE || rackAlbumOf(object) !== undefined;

/**
 * The album a pointer on the rack is choosing. Where it's over the pane counts first, so a record
 * that's been pulled out doesn't get in the way of its neighbours; the part of it that's clear of the
 * rack is still that record.
 */
export function rackAlbumAt(object: THREE.Object3D, hits: { object: THREE.Object3D; point: THREE.Vector3 }[], tapped = false) {
    if (!isRack(object)) return undefined;
    // A tap comes without a hover, so the records are still stacked: it's the one you can see.
    const seen = tapped && !hovered ? hits.find((h) => rackAlbumOf(h.object)) : undefined;
    if (seen) return rackAlbumOf(seen.object);
    const pane = hits.find((h) => h.object.name === RACK_PANE);
    return pane ? RACK_ALBUMS[rackIndexAt(pane.point.x)]?.id : rackAlbumOf(object);
}
