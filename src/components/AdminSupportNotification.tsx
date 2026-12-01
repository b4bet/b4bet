import { useEffect, useRef, useState } from 'react';
import { X, CheckCircle2, XCircle, AlertCircle, GripVertical } from 'lucide-react';
import { cms } from '../lib/cms';
import { useBus } from '../lib/hooks';
import { Topics } from '../lib/bus';
import { useStaffSession } from '../lib/cmsHooks';
import type { SupportTicket } from '../lib/cms';

const CARD_WIDTH = 256;
const CARD_HEIGHT_EST = 148;
const SHOW_DURATION_MS = 2000;
const REPEAT_INTERVAL_MS = 2 * 60 * 1000; // 2 minutes

function getBottomRightPos(): { x: number; y: number } {
  if (typeof window === 'undefined') return { x: 12, y: 12 };
  return {
    x: Math.max(8, window.innerWidth - CARD_WIDTH - 12),
    y: Math.max(8, window.innerHeight - CARD_HEIGHT_EST - 12),
  };
}

export default function AdminSupportNotification() {
  const staffSession = useStaffSession();
  const tickets = useBus<SupportTicket[]>(Topics.Tickets, cms.tickets);

  const [visibleId, setVisibleId] = useState<string | null>(null);
  const [remainingMs, setRemainingMs] = useState(SHOW_DURATION_MS);
  const [isDragging, setIsDragging] = useState(false);

  // Track last time each unassigned ticket was shown/closed so it only repeats every 2 minutes
  const lastShownRef = useRef<Map<string, number>>(new Map());
  const ticketsRef = useRef<SupportTicket[]>(tickets);
  ticketsRef.current = tickets;

  // Position state (defaults to bottom-right corner)
  const [pos, setPos] = useState<{ x: number; y: number }>(() => getBottomRightPos());
  const hasDraggedRef = useRef(false);
  const draggingRef = useRef(false);
  const dragOffsetRef = useRef({ x: 0, y: 0 });
  const cardRef = useRef<HTMLDivElement>(null);

  const visibleTicket = visibleId
    ? tickets.find((t) => t.id === visibleId && t.status === 'unassigned') ?? null
    : null;

  // Clear visible state immediately if the ticket was accepted/rejected elsewhere
  useEffect(() => {
    if (visibleId && !visibleTicket) {
      setVisibleId(null);
    }
  }, [visibleId, visibleTicket]);

  // Clean up tracking map for tickets that are no longer unassigned
  useEffect(() => {
    const activeIds = new Set(
      tickets.filter((t) => t.status === 'unassigned').map((t) => t.id),
    );
    for (const id of Array.from(lastShownRef.current.keys())) {
      if (!activeIds.has(id)) {
        lastShownRef.current.delete(id);
      }
    }
  }, [tickets]);

  // Scheduler: show immediately for brand new unassigned ticket, or every 2 minutes if still not accepted
  useEffect(() => {
    if (!staffSession) return;

    const pickDueTicket = () => {
      if (visibleId) return;
      const now = Date.now();
      const unassigned = ticketsRef.current.filter((t) => t.status === 'unassigned');
      if (unassigned.length === 0) return;

      const due = unassigned.find((t) => {
        const last = lastShownRef.current.get(t.id);
        return last === undefined || now - last >= REPEAT_INTERVAL_MS;
      });

      if (due) {
        lastShownRef.current.set(due.id, now);
        if (!hasDraggedRef.current) {
          setPos(getBottomRightPos());
        }
        setRemainingMs(SHOW_DURATION_MS);
        setVisibleId(due.id);
      }
    };

    pickDueTicket();
    const interval = setInterval(pickDueTicket, 1000);
    return () => clearInterval(interval);
  }, [staffSession, tickets, visibleId]);

  // 2-second auto-hide countdown (paused only while actively dragging)
  useEffect(() => {
    if (!visibleTicket || isDragging) return;
    const ticker = setInterval(() => {
      setRemainingMs((prev) => {
        const next = prev - 100;
        if (next <= 0) {
          lastShownRef.current.set(visibleTicket.id, Date.now());
          setVisibleId(null);
          return SHOW_DURATION_MS;
        }
        return next;
      });
    }, 100);
    return () => clearInterval(ticker);
  }, [visibleTicket, isDragging]);

  // Keep card inside viewport on resize if user hasn't dragged it
  useEffect(() => {
    const onResize = () => {
      if (!hasDraggedRef.current) {
        setPos(getBottomRightPos());
      } else {
        const w = cardRef.current?.offsetWidth ?? CARD_WIDTH;
        const h = cardRef.current?.offsetHeight ?? CARD_HEIGHT_EST;
        setPos((p) => ({
          x: Math.max(8, Math.min(window.innerWidth - w - 8, p.x)),
          y: Math.max(8, Math.min(window.innerHeight - h - 8, p.y)),
        }));
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Pointer drag support (works seamlessly on both desktop mouse & mobile touch)
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (!draggingRef.current) return;
      const w = cardRef.current?.offsetWidth ?? CARD_WIDTH;
      const h = cardRef.current?.offsetHeight ?? CARD_HEIGHT_EST;
      hasDraggedRef.current = true;
      setPos({
        x: Math.max(8, Math.min(window.innerWidth - w - 8, e.clientX - dragOffsetRef.current.x)),
        y: Math.max(8, Math.min(window.innerHeight - h - 8, e.clientY - dragOffsetRef.current.y)),
      });
    };
    const onPointerUp = () => {
      if (!draggingRef.current) return;
      draggingRef.current = false;
      setIsDragging(false);
    };
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, []);

  const onDragStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    draggingRef.current = true;
    setIsDragging(true);
    dragOffsetRef.current = { x: e.clientX - pos.x, y: e.clientY - pos.y };
  };

  if (!staffSession || !visibleTicket) return null;

  const handleClose = (e: React.MouseEvent | React.PointerEvent) => {
    e.stopPropagation();
    lastShownRef.current.set(visibleTicket.id, Date.now());
    setVisibleId(null);
  };

  const handleAccept = (e: React.MouseEvent) => {
    e.stopPropagation();
    lastShownRef.current.delete(visibleTicket.id);
    cms.assignTicket(visibleTicket.id, staffSession);
    cms.toast({
      title: 'Ticket Accepted',
      body: `#${visibleTicket.accountId} assigned to you`,
      kind: 'success',
    });
    setVisibleId(null);
  };

  const handleReject = (e: React.MouseEvent) => {
    e.stopPropagation();
    lastShownRef.current.delete(visibleTicket.id);
    cms.closeTicket(visibleTicket.id);
    cms.toast({
      title: 'Ticket Rejected',
      body: `#${visibleTicket.accountId} closed`,
      kind: 'info',
    });
    setVisibleId(null);
  };

  const latestMsg =
    visibleTicket.messages?.[visibleTicket.messages.length - 1]?.body ||
    visibleTicket.messages?.[0]?.body ||
    'New support ticket';
  const secsLeft = Math.max(1, Math.ceil(remainingMs / 1000));
  const progressPct = Math.max(0, Math.min(100, (remainingMs / SHOW_DURATION_MS) * 100));

  return (
    <div
      ref={cardRef}
      style={{ left: pos.x, top: pos.y, width: CARD_WIDTH }}
      className="fixed z-[250] bg-slate-900/95 backdrop-blur-md border border-amber-500/40 rounded-xl shadow-2xl overflow-hidden select-none"
    >
      {/* 2-second countdown bar */}
      <div className="h-[3px] bg-slate-800 w-full">
        <div
          className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-[width] duration-100 ease-linear"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Drag handle + header row */}
      <div
        onPointerDown={onDragStart}
        className="flex items-center gap-1.5 px-2.5 pt-2 pb-1 cursor-grab active:cursor-grabbing touch-none"
      >
        <GripVertical className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
        <div className="w-6 h-6 rounded-lg bg-amber-500/15 border border-amber-500/30 grid place-items-center flex-shrink-0">
          <AlertCircle className="w-3.5 h-3.5 text-amber-400" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-bold text-white leading-none truncate">
            Ticket #{visibleTicket.accountId || 'Support'}
          </p>
        </div>
        <span className="text-[10px] font-semibold text-amber-300 tabular-nums">{secsLeft}s</span>
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={handleClose}
          aria-label="Close ticket popup"
          className="w-6 h-6 rounded-md hover:bg-slate-800 grid place-items-center flex-shrink-0 text-slate-400 hover:text-white"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Message preview */}
      <p className="mx-2.5 mb-2 text-[11px] text-slate-200 bg-slate-800/90 border border-slate-700/60 rounded-lg px-2.5 py-1.5 line-clamp-2">
        {latestMsg}
      </p>

      {/* Accept / Reject buttons */}
      <div className="flex gap-1.5 px-2.5 pb-2.5">
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={handleAccept}
          className="flex-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white py-1.5 px-2 text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors"
        >
          <CheckCircle2 className="w-3.5 h-3.5" /> Accept
        </button>
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={handleReject}
          className="flex-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white py-1.5 px-2 text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors"
        >
          <XCircle className="w-3.5 h-3.5" /> Reject
        </button>
      </div>
    </div>
  );
}
