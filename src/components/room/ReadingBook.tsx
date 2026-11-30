import React, { useCallback, useEffect, useRef, useState } from 'react';
import { PAGES, pickPage, turnPage } from './reading';

// The book open beside the lounge chair while reading (reading.ts): the title on the left page, a
// passage on the right. Turn through the stack with the arrows; Esc, or a click on the room, stands
// back up.

// The page last read, so sitting down again opens on another.
let lastPage: number | null = null;

const ReadingBook: React.FC<{ onClose: () => void }> = ({ onClose }) => {
    const [page, setPage] = useState(() => pickPage(lastPage));
    const closeButton = useRef<HTMLButtonElement>(null);
    const turn = useCallback((by: number) => setPage((p) => turnPage(p, by)), []);

    useEffect(() => {
        lastPage = page;
    }, [page]);

    useEffect(() => {
        closeButton.current?.focus();
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
            else if (e.key === 'ArrowRight') turn(1);
            else if (e.key === 'ArrowLeft') turn(-1);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose, turn]);

    const { book, passage } = PAGES[page];
    return (
        <div className="room-reading" onClick={onClose}>
            <div
                className="room-reading-book"
                role="dialog"
                aria-label="Reading in the lounge chair"
                style={{ background: book.spine, '--ink': book.ink } as React.CSSProperties}
                onClick={(e) => e.stopPropagation()}
            >
                <div className="room-reading-page room-reading-left">
                    <div className="room-reading-author">{book.author}</div>
                    <h2 className="room-reading-title">{book.title}</h2>
                    <div className="room-reading-year">{book.year}</div>
                </div>
                <div className="room-reading-page room-reading-right">
                    <div key={page} className="room-reading-passage" aria-live="polite">
                        {/* Stands in for the left page where there's only room for one. */}
                        <div className="room-reading-byline">
                            {book.title}, {book.author}
                        </div>
                        <div className="room-reading-where">{passage.where}</div>
                        {passage.text.map((p) => (
                            <p key={p}>{p}</p>
                        ))}
                        <div className="room-reading-credit">translated by {book.translator}</div>
                    </div>
                    <div className="room-reading-nav">
                        <button onClick={() => turn(-1)} aria-label="Previous page">
                            ←
                        </button>
                        <span>
                            {page + 1} / {PAGES.length}
                        </span>
                        <button onClick={() => turn(1)} aria-label="Next page">
                            →
                        </button>
                    </div>
                </div>
                <button ref={closeButton} className="room-reading-close" onClick={onClose} aria-label="Stand up">
                    stand up
                </button>
            </div>
        </div>
    );
};

export default ReadingBook;
