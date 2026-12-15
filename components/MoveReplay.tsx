import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MoveRecord, Piece, PieceType } from '../types';
import { PIECE_ICONS } from '../constants';
import { squareToNotation } from '../services/chessLogic';
import ChessBoard from './ChessBoard';

interface MoveReplayProps {
  records: MoveRecord[];
  onClose: () => void;
}

const name = (t: PieceType) => t.charAt(0) + t.slice(1).toLowerCase();
const show = (pieces: Piece[]) => pieces.map(p => ({ ...p, isVisible: true }));
const samePosition = (a: Piece[], b: Piece[]) =>
  a.length === b.length && a.every(p => b.some(q => q.id === p.id && q.square === p.square));

/** Step 0 is the starting position; step k shows the board after move k. */
const MoveReplay: React.FC<MoveReplayProps> = ({ records, onClose }) => {
  const [step, setStep] = useState(0);
  const last = records.length;
  const listRef = useRef<HTMLOListElement>(null);

  // Board for every step, worked out once. Each move is shown on the position
  // it was asked on: the target square highlighted, and an arrow for the answer.
  const frames = useMemo(() => {
    const out: { pieces: Piece[]; line: [number, number] | null; target: number | null; newPosition: boolean }[] = [
      { pieces: show(records[0].before), line: null, target: records[0].target, newPosition: false },
    ];
    let prevAfter = records[0].before;
    records.forEach((r) => {
      const newPosition = !samePosition(r.before, prevAfter);
      out.push({ pieces: show(r.before), line: r.from !== null ? [r.from, r.target] : null, target: r.target, newPosition });
      prevAfter = r.piece === null ? r.before : r.before.map(p => (p.square === r.from ? { ...p, square: r.target } : p));
    });
    return out;
  }, [records]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') setStep(s => Math.min(last, s + 1));
      else if (e.key === 'ArrowLeft') setStep(s => Math.max(0, s - 1));
      // Like lichess: up jumps to the start, down to the end
      else if (e.key === 'ArrowUp' || e.key === 'Home') setStep(0);
      else if (e.key === 'ArrowDown' || e.key === 'End') setStep(last);
      else if (e.key === 'Escape') onClose();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [last, onClose]);

  // Keep the current move visible in the list
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-step="${step}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [step]);

  const frame = frames[step];
  const rec = step > 0 ? records[step - 1] : null;
  const recType = rec ? (rec.piece ?? rec.answer!) : null;
  const ctrl = 'h-12 flex-1 flex items-center justify-center rounded-xl transition hover:bg-black/[0.06] active:scale-95 disabled:opacity-25 disabled:hover:bg-transparent';

  return (
    <div className="w-full min-h-screen flex items-center justify-center px-3 py-3 lg:px-8 lg:py-6 animate-in fade-in duration-500 box-border text-[#2a140e]">
      <div className="game-grid">
        {/* Header */}
        <section style={{ gridArea: 'stats' }} className="flex items-center justify-between gap-3">
          <button onClick={onClose} className="inline-flex items-center gap-1.5 min-h-10 rounded-full bg-black/5 pl-3 pr-4 text-sm font-semibold transition hover:bg-black/10 active:scale-[0.98]">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>
            Results
          </button>
          <div className="text-right">
            <p className="text-xs font-bold text-[#7a5a4d]">Move review</p>
            <p className="text-sm font-semibold tabular-nums">{step === 0 ? 'Start' : `Move ${step} of ${last}`}</p>
          </div>
        </section>

        {/* Current move + controls */}
        <section style={{ gridArea: 'prompt' }} className="flex flex-col gap-2">
          <div className="card rounded-2xl px-4 py-3 min-h-[76px] flex items-center gap-3">
            {rec && recType ? (
              <>
                <span className="w-10 h-10 shrink-0" style={{ opacity: rec.piece ? 1 : 0.5 }}>{PIECE_ICONS['BLACK'][recType]}</span>
                <div className="flex-1 min-w-0">
                  <p className="font-bold">
                    {!rec.piece && <span className="font-medium text-[#7a5a4d]">Answer: </span>}
                    {name(recType)} <span className="tabular-nums">{squareToNotation(rec.from!)} → {squareToNotation(rec.target)}</span>
                  </p>
                  <p className="text-xs text-[#7a5a4d] mt-0.5">
                    {frame.newPosition && <span className="font-semibold text-[#2a140e]">New position · </span>}
                    {!rec.piece ? <span className="font-semibold text-[#a3123f]">Not answered</span> : rec.wrong.length === 0 ? 'First try' : null}
                    {rec.wrong.length > 0 && <>{!rec.piece ? ' · ' : ''}Tried {rec.wrong.map(name).join(', ')}</>}
                  </p>
                </div>
                {rec.piece && (
                  <div className="text-right shrink-0">
                    <p className="font-bold text-[#2b7a5f] tabular-nums">+{rec.points}</p>
                    <p className="text-xs text-[#7a5a4d] tabular-nums">{rec.secs!.toFixed(1)}s</p>
                  </div>
                )}
              </>
            ) : (
              <p className="text-sm text-[#7a5a4d]">Starting position. First target: <span className="font-bold text-[#2b7a5f]">{squareToNotation(records[0].target)}</span>. Step forward to see each answer.</p>
            )}
          </div>

          <div className="card rounded-2xl p-1 flex gap-1" role="group" aria-label="Replay controls">
            <button className={ctrl} onClick={() => setStep(0)} disabled={step === 0} aria-label="First move" title="Start (↑)">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h2v14H6zM20 5v14l-10-7z"/></svg>
            </button>
            <button className={ctrl} onClick={() => setStep(s => s - 1)} disabled={step === 0} aria-label="Previous move" title="Previous (←)">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="m15 6-6 6 6 6"/></svg>
            </button>
            <button className={ctrl} onClick={() => setStep(s => s + 1)} disabled={step === last} aria-label="Next move" title="Next (→)">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="m9 6 6 6-6 6"/></svg>
            </button>
            <button className={ctrl} onClick={() => setStep(last)} disabled={step === last} aria-label="Last move" title="End (↓)">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M16 5h2v14h-2zM4 5v14l10-7z"/></svg>
            </button>
          </div>
          <p className="hidden lg:block text-xs text-[#7a5a4d] text-center">Use <kbd className="font-sans font-semibold">← →</kbd> to step, <kbd className="font-sans font-semibold">↑ ↓</kbd> for start and end</p>
        </section>

        {/* Board */}
        <section style={{ gridArea: 'board' }} className="relative flex items-center justify-center">
          <ChessBoard pieces={frame.pieces} targetSquare={frame.target} lastMoveLine={frame.line} still dashedArrow={!!rec && !rec.piece} />
        </section>

        {/* Move list */}
        <section style={{ gridArea: 'pieces' }} className="min-h-0">
          <ol ref={listRef} className="card rounded-2xl p-1.5 max-h-[220px] lg:max-h-[min(380px,calc(100vh-420px))] overflow-y-auto">
            {records.map((r, i) => {
              const s = i + 1;
              const t = r.piece ?? r.answer!;
              const active = step === s;
              return (
                <li key={i}>
                  <button
                    data-step={s}
                    onClick={() => setStep(s)}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-left text-sm transition ${active ? 'bg-[#592218] text-white' : 'hover:bg-black/[0.04]'}`}
                  >
                    <span className={`w-6 text-xs font-bold tabular-nums ${active ? 'text-white/80' : 'text-[#7a5a4d]'}`}>{s}.</span>
                    <span className="w-5 h-5 shrink-0" style={{ filter: active ? 'invert(1)' : undefined, opacity: r.piece ? 1 : 0.5 }}>{PIECE_ICONS['BLACK'][t]}</span>
                    <span className="flex-1 font-semibold tabular-nums">{squareToNotation(r.from!)} → {squareToNotation(r.target)}</span>
                    {r.piece ? (
                      <span className={`text-xs font-bold tabular-nums ${active ? 'text-white' : 'text-[#2b7a5f]'}`}>+{r.points}</span>
                    ) : (
                      <span className={`text-xs font-bold ${active ? 'text-white' : 'text-[#a3123f]'}`}>Missed</span>
                    )}
                  </button>
                </li>
              );
            })}
          </ol>
        </section>
      </div>
    </div>
  );
};

export default MoveReplay;
