import React from 'react';
import { Piece } from '../types';
import { BOARD_THEME, neoPiece } from '../constants';

interface ChessBoardProps {
  pieces: Piece[];
  targetSquare: number | null;
  lastMoveLine: [number, number] | null;
  /** Replay mode: arrow and last-move tint stay on instead of fading. */
  still?: boolean;
  /** Draw the arrow dashed (used for a move that was never played). */
  dashedArrow?: boolean;
  pop?: { id: number; square: number; text: string; sub?: string; tone: 'good' | 'special' | 'bad' } | null;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

const isLight = (idx: number) => (Math.floor(idx / 8) + (idx % 8)) % 2 === 0;

const center = (idx: number) => ({
  x: (idx % 8) * 12.5 + 6.25,
  y: Math.floor(idx / 8) * 12.5 + 6.25,
});

/** Spark burst for fast answers and streaks: colour, end offset (roughly % of a square), shape, delay. */
const SPARKS = [
  { c: '#d4621c', x: -120, y: -150, round: false, d: 0 },
  { c: '#1d5f8a', x: 130, y: -140, round: true, d: 20 },
  { c: '#f2b77a', x: -160, y: 10, round: false, d: 40 },
  { c: '#2b7a5f', x: 165, y: 30, round: true, d: 10 },
  { c: '#592218', x: 10, y: -200, round: true, d: 30 },
  { c: '#f2b77a', x: 90, y: 120, round: false, d: 50 },
  { c: '#1d5f8a', x: -100, y: 120, round: false, d: 25 },
  { c: '#d4621c', x: 60, y: -190, round: true, d: 45 },
];

const ChessBoard: React.FC<ChessBoardProps> = ({ pieces, targetSquare, lastMoveLine, pop, still = false, dashedArrow = false }) => {
  const arrow = (() => {
    if (!lastMoveLine) return null;
    const a = center(lastMoveLine[0]);
    const b = center(lastMoveLine[1]);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    // Stop the shaft short so the head lands inside the target square.
    const trim = 4.5;
    return { x1: a.x, y1: a.y, x2: b.x - (dx / len) * trim, y2: b.y - (dy / len) * trim };
  })();

  return (
    <div
      className="relative p-[10px] sm:p-[15px] rounded-[6px]"
      style={{
        border: '1px solid color-mix(in srgb, #7d371d 35%, black)',
        // VCA Studio wood frame: faint grain over mahogany, lit from the top-left
        background: [
          'repeating-linear-gradient(100deg, rgb(255 255 255 / 0.035) 0 2px, transparent 2px 7px)',
          'repeating-linear-gradient(80deg, rgb(0 0 0 / 0.05) 0 1px, transparent 1px 11px)',
          `linear-gradient(135deg, color-mix(in srgb, ${BOARD_THEME.FRAME} 90%, white) 0%, color-mix(in srgb, ${BOARD_THEME.FRAME} 88%, black) 45%, ${BOARD_THEME.FRAME} 70%, color-mix(in srgb, ${BOARD_THEME.FRAME} 74%, black) 100%)`,
        ].join(', '),
        boxShadow: 'inset 0 1px 0 rgb(255 255 255 / 0.18), inset 0 -1px 0 rgb(0 0 0 / 0.35), 0 1px 2px rgb(0 0 0 / 0.25), 0 18px 40px -20px rgb(0 0 0 / 0.35)',
      }}
    >
      <div
        className="board-size relative grid grid-cols-8 grid-rows-8 select-none"
        style={{ boxShadow: '0 0 0 1px rgb(0 0 0 / 0.45)' }}
      >
        {Array.from({ length: 64 }).map((_, i) => {
          const light = isLight(i);
          const row = Math.floor(i / 8);
          const col = i % 8;
          const piece = pieces.find((p) => p.square === i);
          const isTarget = targetSquare === i;
          const isFrom = lastMoveLine?.[0] === i;
          const isTo = lastMoveLine?.[1] === i;
          const coordColor = light ? BOARD_THEME.COORD_LIGHT : BOARD_THEME.COORD_DARK;

          return (
            <div
              key={i}
              className="relative flex items-center justify-center"
              style={{ backgroundColor: light ? BOARD_THEME.LIGHT : BOARD_THEME.DARK }}
            >
              {/* Last move tint */}
              {(isFrom || isTo) && (
                <div
                  className={`absolute inset-0 ${still ? '' : 'animate-move-tint'}`}
                  style={{ backgroundColor: BOARD_THEME.LAST_MOVE }}
                />
              )}

              {/* Target square */}
              {isTarget && (
                <div className="absolute inset-0 z-10 pointer-events-none">
                  <div className="absolute inset-0" style={{ backgroundColor: BOARD_THEME.TARGET_FILL }} />
                  <div
                    className="absolute inset-[3px] sm:inset-[4px] rounded-[4px] animate-target-ring"
                    style={{ boxShadow: `inset 0 0 0 4px ${BOARD_THEME.TARGET}, 0 0 0 1px rgba(255,255,255,0.5)` }}
                  />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span
                      className="font-bold text-[11px] sm:text-sm md:text-base px-1.5 py-0.5 rounded-md leading-none"
                      style={{ color: '#fff', backgroundColor: BOARD_THEME.TARGET }}
                    >
                      {FILES[col]}
                      {RANKS[row]}
                    </span>
                  </div>
                </div>
              )}

              {/* Coordinates, lichess-style inside edge squares */}
              {col === 0 && (
                <span
                  className="absolute top-[2px] left-[3px] text-[10px] sm:text-[12px] font-bold leading-none pointer-events-none"
                  style={{ color: coordColor, opacity: 0.95 }}
                >
                  {RANKS[row]}
                </span>
              )}
              {row === 7 && (
                <span
                  className="absolute bottom-[2px] right-[4px] text-[10px] sm:text-[12px] font-bold leading-none pointer-events-none"
                  style={{ color: coordColor, opacity: 0.95 }}
                >
                  {FILES[col]}
                </span>
              )}

              {/* Piece */}
              {piece && (
                <div
                  className="relative z-20 w-[92%] h-[92%] transition-all duration-700 ease-out pointer-events-none"
                  style={{
                    opacity: piece.isVisible ? 1 : 0,
                    transform: piece.isVisible ? 'scale(1)' : 'scale(0.75)',
                    
                  }}
                >
                  <img src={neoPiece(piece.type, piece.color)} alt="" draggable={false} className="w-full h-full object-contain select-none" />
                </div>
              )}
            </div>
          );
        })}

        {/* Last move arrow */}
        {arrow && (
          <svg
            key={`${lastMoveLine![0]}-${lastMoveLine![1]}`}
            className={`absolute inset-0 w-full h-full pointer-events-none z-30 ${still ? '' : 'animate-arrow-fade'}`}
            viewBox="0 0 100 100"
          >
            <defs>
              <marker id="mb-arrowhead" markerWidth="3" markerHeight="3" refX="0.6" refY="1.5" orient="auto" markerUnits="strokeWidth">
                <path d="M0,0 L3,1.5 L0,3 z" fill={BOARD_THEME.ARROW} />
              </marker>
            </defs>
            <line
              x1={arrow.x1}
              y1={arrow.y1}
              x2={arrow.x2}
              y2={arrow.y2}
              stroke={BOARD_THEME.ARROW}
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeDasharray={dashedArrow ? '3 2.4' : undefined}
              markerEnd="url(#mb-arrowhead)"
            />
          </svg>
        )}

        {/* Answer feedback on the answered square:
            good = green flash, ripple ring, small +10 floating up
            special (fast answer or streak) = the same plus a spark burst and an orange pill
            bad = square shakes red, a heart pops up and drops away */}
        {pop && (
          <div
            key={pop.id}
            className="absolute z-40 pointer-events-none"
            style={{ left: `${(pop.square % 8) * 12.5}%`, top: `${Math.floor(pop.square / 8) * 12.5}%`, width: '12.5%', height: '12.5%' }}
          >
            {pop.tone === 'bad' ? (
              <>
                <div className="absolute inset-0 fx-shake-red" />
                <span className="fx-pill fx-heart" style={{ backgroundColor: BOARD_THEME.DANGER }} aria-label="Lost a life">
                  <svg width="1em" height="1em" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.2 4.3 2.4.4.6 1.6.6 2 0 .7-1.2 2.2-2.4 4.3-2.4 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z"/></svg>
                </span>
              </>
            ) : (
              <>
                <div className="absolute inset-0 fx-flash-green" />
                <div className="absolute inset-0 fx-ripple" />
                {pop.tone === 'special' && SPARKS.map((sp, i) => (
                  <i key={i} className="fx-spark" style={{ backgroundColor: sp.c, borderRadius: sp.round ? '50%' : '2px', '--x': `${sp.x * 7}%`, '--y': `${sp.y * 7}%`, animationDelay: `${sp.d}ms` } as React.CSSProperties} />
                ))}
                <span
                  className={`fx-pill ${pop.tone === 'special' ? 'fx-pop-special' : 'fx-rise'}`}
                  style={{ backgroundColor: pop.tone === 'special' ? '#d4621c' : BOARD_THEME.SUCCESS }}
                >
                  {pop.text}
                  {pop.sub && <span className="fx-sub">{pop.sub}</span>}
                </span>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ChessBoard;
