// Every album in the room: the records filed in the rack under the turntable and the loose ones by the console.
// Tracklists from MusicBrainz (musicbrainz.org), cover art from the Cover Art Archive (coverartarchive.org),
// audio from each album's official release on YouTube Music.
/**
 * `video` is the track's official audio on YouTube (from the album's YouTube Music release). `bpm` is
 * its tempo, which the speakers move to: measured from the track's Deezer preview and checked against
 * Deezer's own figure where it has one, as the beat you'd nod to (75 rather than 150).
 */
export type Track = { title: string; video: string; bpm: number };

export type Album = {
    id: string;
    title: string;
    artist: string;
    year: string;
    cover: string;
    /**
     * Where it is in the room: out on the floor by the console, or (by default) filed in the
     * record rack under the turntable. New records go in the rack.
     */
    place?: 'floor';
    tracks: Track[];
};

export const ALBUMS: Album[] = [
    {
        id: 'compton',
        title: 'Compton',
        artist: 'Dr. Dre',
        year: '2015',
        cover: 'covers/compton.jpg',
        place: 'floor',
        tracks: [
            { title: 'Intro', video: 'ye9EhlfM4Sg', bpm: 74.9 },
            { title: 'Talk About It', video: 'T9CHWOsGrx0', bpm: 104 },
            { title: 'Genocide', video: '1YAjvTF9oyM', bpm: 87 },
            { title: "It's All on Me", video: '7kTiQFj72l0', bpm: 90 },
            { title: "All in a Day's Work", video: 'vTdrHc3gEfY', bpm: 80 },
            { title: 'Darkside / Gone', video: '_60Y0aiV68o', bpm: 80 },
            { title: 'Loose Cannons', video: '94Jfi-aRut0', bpm: 66.4 },
            { title: 'Issues', video: '_FzhKF0eOm4', bpm: 91 },
            { title: 'Deep Water', video: 'CBiZbAxuPU4', bpm: 102 },
            { title: 'One Shot One Kill', video: 'Fiol0CYn6p8', bpm: 85 },
            { title: 'Just Another Day', video: 'lkKGlfuKIto', bpm: 86 },
            { title: 'For the Love of Money', video: 'ZbiMp6VqYYg', bpm: 67 },
            { title: 'Satisfiction', video: 'uc6PSrIvC-w', bpm: 88 },
            { title: 'Animals', video: 'BcUutVO-b-8', bpm: 90 },
            { title: 'Medicine Man', video: '4LePtP2m_68', bpm: 100 },
            { title: 'Talking to My Diary', video: 'Az_WXSsvIqM', bpm: 83.7 },
        ],
    },
    {
        id: '2001',
        title: '2001',
        artist: 'Dr. Dre',
        year: '1999',
        cover: 'covers/2001.jpg',
        place: 'floor',
        tracks: [
            { title: 'Lolo (Intro)', video: '_nZZ3Y12m2A', bpm: 74.9 },
            { title: 'The Watcher', video: 'erJQha5ur_U', bpm: 97.6 },
            { title: 'Fuck You', video: '7EqnoEljHCw', bpm: 92.2 },
            { title: 'Still D.R.E.', video: '_CL6n0FJZpk', bpm: 93.45 },
            { title: "Big Ego's", video: 'XomLB_qIIDo', bpm: 88.65 },
            { title: 'Xxplosive', video: 'WdlyIH2DX60', bpm: 84.5 },
            { title: "What's the Difference", video: '-Ubyt7iWJ8Q', bpm: 91.9 },
            { title: 'Bar One', video: 'fth1vgA068U', bpm: 81.35 },
            { title: 'Light Speed', video: 'Ct32AqbvS_Y', bpm: 86.45 },
            { title: 'Forgot About Dre', video: 'QFcv5Ma8u8k', bpm: 66.95 },
            { title: 'The Next Episode', video: 'QZXc39hT8t4', bpm: 95.35 },
            { title: "Let's Get High", video: 'zCqJAXlM1JI', bpm: 99.4 },
            { title: 'Bitch Niggaz', video: 'JrBcYb3fH6E', bpm: 82.75 },
            { title: 'The Car Bomb', video: '-tx8cT4p_FE', bpm: 64.2 },
            { title: 'Murder Ink', video: 'JqOJ2-j3jz4', bpm: 88.2 },
            { title: 'Ed-ucation', video: '_LfWooMs7Yk', bpm: 84.4 },
            { title: 'Some L.A. Niggaz', video: 'y3cbJq5gs-M', bpm: 88.9 },
            { title: 'Pause 4 Porno', video: '6nNAWG0j1Kw', bpm: 80 },
            { title: 'Housewife', video: '6-DU8vBsKHk', bpm: 92.9 },
            { title: 'Ackrite', video: '4S460AcbV6E', bpm: 94.2 },
            { title: 'Bang Bang', video: 'nBYd1JeLV4U', bpm: 95.3 },
            { title: 'The Message', video: 'iLcMgVDV60I', bpm: 82.35 },
            { title: 'Outro', video: 'QsqP7xT7KW4', bpm: 97.74 },
        ],
    },
    {
        id: 'gkmc',
        title: 'good kid, m.A.A.d city',
        artist: 'Kendrick Lamar',
        year: '2012',
        cover: 'covers/good-kid-maad-city.jpg',
        place: 'floor',
        tracks: [
            { title: "Sherane a.k.a Master Splinter's Daughter", video: 'REtSNvjxBXE', bpm: 89 },
            { title: "Bitch, Don't Kill My Vibe", video: 'GF8aaTu2kg0', bpm: 67 },
            { title: 'Backseat Freestyle', video: 'EZW7et3tPuQ', bpm: 77 },
            { title: 'The Art of Peer Pressure', video: 't93uK0DKvEk', bpm: 84.65 },
            { title: 'Money Trees', video: 'Iy-dJwHVX84', bpm: 72 },
            { title: 'Poetic Justice', video: 'yyr2gEouEMM', bpm: 68 },
            { title: 'good kid', video: 'raZ03s1rzd0', bpm: 88 },
            { title: 'm.A.A.d city', video: 'mprkqDNUQb0', bpm: 91.1 },
            { title: 'Swimming Pools (Drank) (Extended Version)', video: 'B5YNiCfWC3A', bpm: 74 },
            { title: "Sing About Me, I'm Dying of Thirst", video: '75wmW7xjyog', bpm: 83 },
            { title: 'Real', video: '71SsVUmT1ys', bpm: 100 },
            { title: 'Compton', video: '9PovU-C2osU', bpm: 85 },
        ],
    },
    {
        id: 'blueprint',
        title: 'The Blueprint',
        artist: 'JAY-Z',
        year: '2001',
        cover: 'covers/blueprint.jpg',
        tracks: [
            { title: "The Ruler's Back", video: '35KDNqGEd7g', bpm: 90.8 },
            { title: 'Takeover', video: '1YYO8O6pJps', bpm: 86.7 },
            { title: 'Izzo (H.O.V.A.)', video: 'GRKmpn3SBdw', bpm: 87 },
            { title: 'Girls, Girls, Girls', video: 'UCFAkD4EkYI', bpm: 82.85 },
            { title: 'Jigga That N***a', video: 'UmeoTKXYhbQ', bpm: 99 },
            { title: "U Don't Know", video: 'tzyW5f6jiSc', bpm: 77.5 },
            { title: "Hola' Hovito", video: 'GWIBLwEEXFU', bpm: 83.95 },
            { title: "Heart of the City (Ain't No Love)", video: 'n3GfToH_l4g', bpm: 85.5 },
            { title: 'Never Change', video: 'pujwzWJbsuw', bpm: 85.4 },
            { title: 'Song Cry', video: 'w5srnNrICJo', bpm: 85.5 },
            { title: 'All I Need', video: 'Ns5lIW6QvFM', bpm: 96 },
            { title: 'Renegade', video: 'k2dKodJL6kI', bpm: 84.95 },
            { title: 'Blueprint (Momma Loves Me)', video: 'PU0El0sLWbg', bpm: 79.5 },
            { title: 'Lyrical Exercise', video: 'kASqI_cuMhI', bpm: 87.3 },
            { title: 'Girls, Girls, Girls, Pt. 2', video: 'JgObGcbtGuo', bpm: 83.1 },
        ],
    },
    {
        id: 'its-been-awful',
        title: "IT'S BEEN AWFUL",
        artist: 'Isaiah Rashad',
        year: '2026',
        cover: 'covers/its-been-awful.jpg',
        tracks: [
            { title: 'THE NEW SUBLIME', video: 'AxMsJt-Pmls', bpm: 65 },
            { title: 'M.O.M.', video: 'WTDhp5qcKWk', bpm: 79.9 },
            { title: 'SAME SH!T', video: 'z_8vbppalKo', bpm: 74.5 },
            { title: 'BOY IN RED', video: 'U2F2Dq8QPIs', bpm: 69 },
            { title: 'SUPAFICIAL', video: '2qg84rFPN9o', bpm: 107.95 },
            { title: 'SCARED 2 LOOK DOWN', video: 'jN6jSkfMoVI', bpm: 77 },
            { title: 'HAPPY HOUR', video: 'wGd4PzKYnT4', bpm: 76 },
            { title: 'DO I LOOK HIGH?', video: 'CGoAZmirHb4', bpm: 76 },
            { title: "AIN'T GIVIN' UP", video: '474k2StfWo8', bpm: 94 },
            { title: 'GTKY', video: 'YACV36yahng', bpm: 78.5 },
            { title: 'CAMERAS', video: 'bm0yOg6NC8g', bpm: 62 },
            { title: 'ACT NORMAL', video: 'qBpoGC-Ae-8', bpm: 104 },
            { title: '10 STATES AWAY', video: 'XzB_RD9Tnkg', bpm: 87 },
            { title: 'NUTHIN 2 HIDE', video: '4VQ49YcUFyM', bpm: 76.5 },
            { title: 'SUPERPWRS', video: 'uD7BpeAUQn0', bpm: 82 },
            { title: '719 FREESTYLE', video: 'dfxlncQivjY', bpm: 80.65 },
        ],
    },
    {
        id: 'damn',
        title: 'DAMN.',
        artist: 'Kendrick Lamar',
        year: '2017',
        cover: 'covers/damn.jpg',
        tracks: [
            { title: 'BLOOD.', video: 'jvDZEoEdjzo', bpm: 79.05 },
            { title: 'DNA.', video: 'NLZRYQMLDW4', bpm: 70 },
            { title: 'YAH.', video: 'y-GWhui7obA', bpm: 69.85 },
            { title: 'ELEMENT.', video: 'glaG64Ao7sM', bpm: 95 },
            { title: 'FEEL.', video: 'LfjmxgjNP2g', bpm: 109.95 },
            { title: 'LOYALTY.', video: 'Dlh-dzB2U4Y', bpm: 111 },
            { title: 'PRIDE.', video: 'BBT2q7hsQRA', bpm: 69.5 },
            { title: 'HUMBLE.', video: 'tvTRZJ-4EyI', bpm: 75 },
            { title: 'LUST.', video: 'cA93cs-YReE', bpm: 94 },
            { title: 'LOVE.', video: 'ox7RsX1Ee34', bpm: 63 },
            { title: 'XXX.', video: 'jHKnssHObhM', bpm: 85 },
            { title: 'FEAR.', video: 'nIb2-q3TqUU', bpm: 75 },
            { title: 'GOD.', video: 'ZdBU440FFOg', bpm: 66.5 },
            { title: 'DUCKWORTH.', video: 'VDhPjmPuD9k', bpm: 89.4 },
        ],
    },
    {
        id: 'untitled-unmastered',
        title: 'untitled unmastered.',
        artist: 'Kendrick Lamar',
        year: '2016',
        cover: 'covers/untitled-unmastered.jpg',
        tracks: [
            { title: 'untitled 01 | 08.19.2014.', video: 'oIoZgIOgu3o', bpm: 102.5 },
            { title: 'untitled 02 | 06.23.2014.', video: '_GghFQ8ryEU', bpm: 60 },
            { title: 'untitled 03 | 05.28.2013.', video: 'o4M4qssoaWU', bpm: 104 },
            { title: 'untitled 04 | 08.14.2014.', video: '82Cqp-kyrQs', bpm: 102.59 },
            { title: 'untitled 05 | 09.21.2014.', video: 'inOEtUwSasc', bpm: 77 },
            { title: 'untitled 06 | 06.30.2014.', video: 'fZ2pXyBBwsQ', bpm: 89.15 },
            { title: 'untitled 07 | 2014 - 2016', video: 'kSWZJDBkN98', bpm: 63.5 },
            { title: 'untitled 08 | 09.06.2014.', video: 'JXikcHwPolM', bpm: 60 },
        ],
    },
    {
        id: 'free-6lack',
        title: 'FREE 6LACK',
        artist: '6LACK',
        year: '2016',
        cover: 'covers/free-6lack.jpg',
        // Audio from 6LACK's official channel (6LACKVEVO): the lyric videos, or the official audio
        // uploads where there are some.
        tracks: [
            { title: 'Never Know', video: 'RFNdfnGaRHw', bpm: 95.15 },
            { title: 'Rules', video: 'zr9XNgIeGlo', bpm: 73.5 },
            { title: 'PRBLMS', video: '34gO3e12M-M', bpm: 103 },
            { title: 'Free', video: 'zaGv5lKHEN0', bpm: 62 },
            { title: 'Learn Ya', video: 'plp_Boxth4s', bpm: 84 },
            { title: 'MTFU', video: 'UrbmUgp2wus', bpm: 75 },
            { title: 'Luving U', video: 'FbVK3Z0OUQY', bpm: 61 },
            { title: 'Gettin’ Old', video: '4RhYjDf9ahY', bpm: 80 },
            { title: 'Worst Luck', video: 'qNDpVifa2Ag', bpm: 88.6 },
            { title: 'Ex Calling', video: '984kLDJCBKY', bpm: 78 },
            { title: 'Alone / EA6', video: 'mAd19kj5SW0', bpm: 68.5 },
            { title: 'Glock Six', video: 'vaCzHAYqAag', bpm: 83 },
            { title: 'In Between (feat. BANKS)', video: 'pNYkS78k11w', bpm: 80 },
            { title: 'One Way (feat. T-Pain)', video: 'Gr6rBaFAOLI', bpm: 92 },
        ],
    },
    // Most of the Greek records aren't on MusicBrainz: tracklists and covers from each album's Deezer release,
    // titles as the artists wrote them on their official YouTube uploads, and audio from those uploads.
    {
        id: 'metro',
        title: 'ΜΕΤΡΟ',
        artist: 'ΛΕΞ',
        year: '2022',
        cover: 'covers/metro.jpg',
        // From LEX's channel (Τ.Γ.Κ.); AIRMAX only has the music video there.
        tracks: [
            { title: 'ΙΝΤΡΟ (ΑΠΟ ΤΟΥΣ ΥΠΟΝΟΜΟΥΣ)', video: 'iP4HQvJBlJk', bpm: 68.95 },
            { title: 'POINT BLANK', video: 'vsNO9QBNt5Q', bpm: 72 },
            { title: 'HOLDEM', video: 'De53s18hzro', bpm: 95.25 },
            { title: 'ΤΟ ΠΑΡΑΘΥΡΟ ΜΟΥ', video: '4vS92FlU4iQ', bpm: 70 },
            { title: 'M2S', video: '32WPwmEXL4Q', bpm: 70 },
            { title: 'AIRMAX', video: 'i9gruD-5dnw', bpm: 62.5 },
            { title: 'ΜΑΤΩΜΕΝΟ ΤΕΡΕΝ', video: 'EkRj8noRcQE', bpm: 66.5 },
            { title: 'SPIKE LEE', video: 'YyUzdcd4k-c', bpm: 70 },
            { title: 'ΠΟΥΛΙΑ', video: 'sk6u8Tit2ts', bpm: 86 },
        ],
    },
    {
        id: 'liontaria',
        title: 'Λιοντάρια',
        artist: 'Buzz',
        year: '2026',
        cover: 'covers/liontaria.jpg',
        // The official audio uploads on Zoro&BuzzOfficialTV.
        tracks: [
            { title: 'Master of Ceremony', video: 'FRT_2V4o1kc', bpm: 94 },
            { title: 'Liontaria', video: 'GbG_7n98INU', bpm: 65 },
            { title: 'O Anthos tis Neolaias (feat. Xplicit & Dj Marvel)', video: 'Sw0GuKtuUpk', bpm: 70 },
            { title: 'Margaritari', video: 'dsVOGZtbTpQ', bpm: 70 },
            { title: 'Proion Tou Dromou (feat. Ethismos)', video: 'Nk05NBPTEOc', bpm: 65 },
            { title: 'Aerostata (feat. Dj Marvel)', video: 'wPFOHdhZ_kU', bpm: 95 },
            { title: 'Fyllo Poreias', video: '8q3kOpBVgQA', bpm: 67.5 },
            { title: 'Prota i Omada (feat. Wang & Dj Marvel)', video: 'gTsaCOfdYhg', bpm: 66.5 },
            { title: 'Sakidia', video: 'C7jSUkhuaFM', bpm: 95.05 },
            { title: 'Fotovolides', video: 'FfSnOFUVVyQ', bpm: 109.45 },
        ],
    },
    {
        id: 'metropolis',
        title: 'Metropolis',
        artist: 'ΕΘΙΣΜΟΣ',
        year: '2026',
        cover: 'covers/metropolis.jpg',
        // The official audio uploads on Ethismos's channel (ΕΘΙΣΜΟΣ Ε-Θ-Σ).
        tracks: [
            { title: 'ΝΥΧΤΕΡΙΝΟΙ ΕΚΦΩΝΗΤΕΣ', video: '5aCp5iII97E', bpm: 71 },
            { title: 'ΓΥΑΛΙΝΟΣ ΔΡΟΜΕΑΣ', video: 'q9mEjcKL6Cs', bpm: 69.5 },
            { title: 'SIN CITY', video: 'NKnZZvBul1A', bpm: 71.5 },
            { title: 'SPICY MAYO (feat. SASKE)', video: '1MqwzWlnSj8', bpm: 67.5 },
            { title: 'TEXAS', video: '2vsocYki74A', bpm: 71 },
            { title: 'LONARID & LONALGAL', video: 'AJJBcbYCokk', bpm: 94.5 },
            { title: 'ΥΠΟΣΤΕΓΑ (feat. BLOODY HAWK)', video: 'wiUB4X5-IWs', bpm: 70 },
            { title: 'ΔΡΟΜΟΛΟΓΙΑ', video: 'kNpQWvtPupI', bpm: 69 },
            { title: 'ΓΙΑ ΜΙΑ ΜΕΡΑ (feat. ΛΕΞ & SIDARTA)', video: 'X0V8F4nmR_o', bpm: 94 },
            { title: 'ΟΙ ΠΙΟ ΩΡΑΙΕΣ ΜΑΣ ΣΤΙΓΜΕΣ', video: 'fL3erwbOodU', bpm: 69.45 },
        ],
    },
    {
        id: 'made-in-athens',
        title: 'Made in Athens',
        artist: 'ΕΘΙΣΜΟΣ & Golden Child',
        year: '2022',
        cover: 'covers/made-in-athens.jpg',
        // This one is on MusicBrainz; titles as on Ethismos's channel, audio from the YouTube Music
        // release (the channel's own upload of The Town is the longer music video).
        tracks: [
            { title: 'ΓΕΝΝΗΜΑ ΘΡΕΜΜΑ', video: 'Hz6vun9l-mI', bpm: 102.5 },
            { title: 'THE TOWN', video: 'BmuMwKgSUb8', bpm: 72 },
            { title: 'LA LIBERTA', video: 'JiN_j7VVNYs', bpm: 65 },
            { title: 'LOCATION', video: '8BqWgQ0e3_I', bpm: 71.5 },
            { title: 'MADE IN ATHENS', video: 'sK1Aa-1dmP8', bpm: 105 },
            { title: 'SUSHI BARS', video: 'HuuqVWrfJ8Y', bpm: 113 },
            { title: 'VAMOS VAMOS', video: 'oyXoM4B8-Js', bpm: 110 },
            { title: 'MOJO', video: 'pEQR1l0EVVE', bpm: 70 },
            { title: 'ΣΙΝΕΜΑ ΓΑΛΑΞΙΑΣ', video: 'V2W_aRTdJs0', bpm: 93.5 },
        ],
    },
];

/** The records filed in the rack under the turntable, in the order they were added. */
export const RACK_ALBUMS = ALBUMS.filter((a) => !a.place);

export const coverUrl = (album: Album) => `${import.meta.env.BASE_URL}${album.cover}`;
