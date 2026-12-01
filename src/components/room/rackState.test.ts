import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { RACK_ALBUMS } from './albums';
import { RACK_ALBUM_PREFIX, RACK_BOOKEND, RACK_FAN, RACK_LEFT, RACK_PANE, RACK_RIGHT, rackAlbumAt } from './rackState';

const pane = new THREE.Object3D();
pane.name = RACK_PANE;
const record = (id: string) => {
    const o = new THREE.Object3D();
    o.name = `${RACK_ALBUM_PREFIX}${id}`;
    o.userData.albumId = id;
    return o;
};
const at = (object: THREE.Object3D, x = 0) => ({ object, point: new THREE.Vector3(x, 0, 0) });

describe('record rack', () => {
    it('fits every record and the bookend in the compartment', () => {
        expect(RACK_LEFT + RACK_FAN * RACK_ALBUMS.length + RACK_BOOKEND).toBeLessThanOrEqual(RACK_RIGHT + 1e-9);
    });

    it('can point at every record', () => {
        RACK_ALBUMS.forEach((album, i) => {
            expect(rackAlbumAt(pane, [at(pane, RACK_LEFT + (i + 0.5) * RACK_FAN)])).toBe(album.id);
        });
    });

    it('looks past a pulled-out record to the ones behind it', () => {
        const [first, second] = RACK_ALBUMS;
        const front = record(first.id);
        expect(rackAlbumAt(front, [at(front), at(pane, RACK_LEFT + 1.5 * RACK_FAN)])).toBe(second.id);
        expect(rackAlbumAt(front, [at(front)])).toBe(first.id);
    });

    it('taps the record you can see while they are stacked', () => {
        const last = RACK_ALBUMS[RACK_ALBUMS.length - 1];
        const cover = record(last.id);
        expect(rackAlbumAt(pane, [at(pane, RACK_LEFT), at(cover)], true)).toBe(last.id);
    });

    it('ignores everything else in the room', () => {
        const lamp = new THREE.Object3D();
        expect(rackAlbumAt(lamp, [at(lamp), at(pane, RACK_LEFT)])).toBeUndefined();
    });
});
