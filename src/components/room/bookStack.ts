// The books stacked on the side table by the lounge chair, top to bottom: what the book pop-up lists
// (BookShelf) and what's read in the chair (ReadingBook).

/** `where` is where in the book it's from. A paragraph each. */
export type Passage = { where: string; text: string[] };

export type Book = {
    title: string;
    author: string;
    year: string;
    note: string;
    spine: string;
    ink: string;
    /** Who translated the passages. */
    translator: string;
    /**
     * Read in the lounge chair. All from translations out of copyright (Wikisource, marxists.org),
     * except Piketty's, so keep that one to a sentence.
     */
    passages: Passage[];
};

export const BOOKS: Book[] = [
    {
        title: 'Capital in the Twenty-First Century',
        author: 'Thomas Piketty',
        year: '2013',
        note: 'Two centuries of data on wealth and inequality, and why returns on capital tend to outpace growth.',
        spine: '#f6f2ea',
        ink: '#b3261e',
        translator: 'Arthur Goldhammer',
        passages: [
            {
                where: 'Introduction',
                text: [
                    'When the rate of return on capital exceeds the rate of growth of output and income, as it did in the nineteenth century and seems quite likely to do again in the twenty-first, capitalism automatically generates arbitrary and unsustainable inequalities that radically undermine the meritocratic values on which democratic societies are based.',
                ],
            },
        ],
    },
    {
        title: 'The Right to Be Lazy',
        author: 'Paul Lafargue',
        year: '1883',
        note: "A short, sharp polemic against the worship of work - an argument for leisure that still lands.",
        spine: '#7a5a3c',
        ink: '#d8c08a',
        translator: 'Charles H. Kerr',
        passages: [
            {
                where: 'A Disastrous Dogma',
                text: [
                    'A strange delusion possesses the working classes of the nations where capitalist civilization holds its sway. This delusion drags in its train the individual and social woes which for two centuries have tortured sad humanity. This delusion is the love of work, the furious passion for work, pushed even to the exhaustion of the vital force of the individual and his progeny.',
                    'Instead of opposing this mental aberration, the priests, the economists and the moralists have cast a sacred halo over work.',
                ],
            },
            {
                where: 'New Songs to New Music',
                text: [
                    'O Laziness, have pity on our long misery! O Laziness, mother of the arts and noble virtues, be thou the balm of human anguish!',
                ],
            },
        ],
    },
    {
        title: 'In Search of Lost Time',
        author: 'Marcel Proust',
        year: '1913-1927',
        note: 'Seven volumes on memory, time and desire - the madeleine, and everything that follows it.',
        spine: '#2f4a3a',
        ink: '#d8c08a',
        translator: 'C. K. Scott Moncrieff',
        passages: [
            {
                where: 'Swann’s Way: Overture',
                text: [
                    'For a long time I used to go to bed early. Sometimes, when I had put out my candle, my eyes would close so quickly that I had not even time to say “I’m going to sleep.” And half an hour later the thought that it was time to go to sleep would awaken me; I would try to put away the book which, I imagined, was still in my hands, and to blow out the light; I had been thinking all the time, while I was asleep, of what I had just been reading, but my thoughts had run into a channel of their own, until I myself seemed actually to have become the subject of my book …',
                ],
            },
            {
                where: 'Swann’s Way: Overture',
                text: [
                    'But when from a long-distant past nothing subsists, after the people are dead, after the things are broken and scattered, still, alone, more fragile, but with more vitality, more unsubstantial, more persistent, more faithful, the smell and taste of things remain poised a long time, like souls, ready to remind us, waiting and hoping for their moment, amid the ruins of all the rest; and bear unfaltering, in the tiny and almost impalpable drop of their essence, the vast structure of recollection.',
                ],
            },
        ],
    },
    {
        title: 'Ethics',
        author: 'Baruch Spinoza',
        year: '1677',
        note: 'God, nature and the mind laid out like geometry, axiom by axiom - and a way to freedom through understanding what moves us.',
        spine: '#5a1f24',
        ink: '#d8c08a',
        translator: 'R. H. M. Elwes',
        passages: [
            {
                where: 'Part IV, Proposition LXVII',
                text: [
                    'A free man thinks of death least of all things; and his wisdom is a meditation not of death but of life.',
                ],
            },
            {
                where: 'Part V, Proposition XLII, Note',
                text: [
                    'If the way which I have pointed out as leading to this result seems exceedingly hard, it may nevertheless be discovered. Needs must it be hard, since it is so seldom found. How would it be possible, if salvation were ready to our hand, and could without great labour be found, that it should be by almost all men neglected?',
                    'But all things excellent are as difficult as they are rare.',
                ],
            },
        ],
    },
];
