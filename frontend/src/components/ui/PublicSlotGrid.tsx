import React, { useMemo, useState } from "react";
import dayjs from "dayjs";
import { calculatePayment } from "../../utils/paymentCalc";

interface Slot { id: string; startTime: string; endTime?: string; isBooked?: boolean; isMissed?: boolean; needsOpponents?: boolean; isOpponentJoinable?: boolean; customerCount?: number; }
interface Props { slots: Slot[]; onBook: (slotIds: string[]) => void; minBookingSlots?: number; maxBookingSlots?: number; pricePerHour?: number; slotDurationMinutes?: number; }
const formatETB = (amount: number) => `ETB ${new Intl.NumberFormat("en-ET", { maximumFractionDigits: 2 }).format(amount)}`;
const PublicSlotGrid: React.FC<Props> = ({ slots, onBook, minBookingSlots = 1, maxBookingSlots = 4, pricePerHour = 0, slotDurationMinutes = 60 }) => {
  const [selected, setSelected] = useState<string[]>([]);
  const [opponentsOnly, setOpponentsOnly] = useState(false);
  const ordered = useMemo(() => [...slots].filter(slot => new Date(slot.startTime).getTime() >= Date.now() + 60 * 60 * 1000).sort((a,b)=>new Date(a.startTime).getTime()-new Date(b.startTime).getTime()), [slots]);
  const isFullyJoined = (slot: Slot) => (slot.customerCount ?? 0) >= 2;
  const isOpponentSlot = (slot: Slot) => Boolean(slot.isOpponentJoinable || slot.needsOpponents);
  const isUnavailable = (slot: Slot) => Boolean(slot.isBooked || slot.isMissed || isFullyJoined(slot));
  const visible = opponentsOnly ? ordered.filter(slot => !isFullyJoined(slot) && (slot.isOpponentJoinable || slot.needsOpponents)) : ordered;
  const slotPrice = (slot: Slot) => {
    const start = dayjs(slot.startTime);
    const end = slot.endTime ? dayjs(slot.endTime) : start.add(slotDurationMinutes, "minute");
    const payment = calculatePayment(pricePerHour, start.toDate(), end.toDate());
    return isOpponentSlot(slot) ? payment.total / 2 : payment.total;
  };
  const toggle = (slot: Slot) => {
    if (isUnavailable(slot)) return;
    setSelected(current => {
      if (current.includes(slot.id)) return current.filter(id=>id!==slot.id);
      const chosen = ordered.filter(s=>current.includes(s.id));
      const joinMode = isOpponentSlot(slot);
      if (chosen.length && chosen.some(s => isOpponentSlot(s) !== joinMode)) return current;
      const candidate = [...chosen, slot].sort((a,b)=>new Date(a.startTime).getTime()-new Date(b.startTime).getTime());
      for (let i=1;i<candidate.length;i++) if (new Date(candidate[i-1].endTime || "").getTime() !== new Date(candidate[i].startTime).getTime()) return current;
      if (candidate.length > maxBookingSlots) return current;
      return candidate.map(s=>s.id);
    });
  };
  const status = (slot: Slot) => isFullyJoined(slot) ? "Booked by 2 customers" : slot.isMissed ? "MISSED" : isOpponentSlot(slot) ? (slot.isOpponentJoinable ? "Join match · 50% each" : "We need opponents · 50% each") : slot.isBooked ? "BOOKED" : "AVAILABLE";
  const style = (slot: Slot) => isFullyJoined(slot) || slot.isBooked ? "bg-gray-500 cursor-not-allowed" : slot.isMissed ? "bg-red-600 cursor-not-allowed" : isOpponentSlot(slot) ? (selected.includes(slot.id) ? "bg-amber-700 ring-4 ring-amber-300" : "bg-amber-500 hover:bg-amber-600 cursor-pointer") : selected.includes(slot.id) ? "bg-blue-600 ring-4 ring-blue-300" : "bg-green-600 hover:bg-green-700 cursor-pointer";
  return <div>
    <div className="flex flex-wrap gap-3 mb-4 text-sm">
      <span className="text-green-700">● Available</span><span className="text-gray-600">● Booked</span><span className="text-red-600">● Missed</span><span className="text-amber-600">● We need opponents</span>
    </div>
    <label className="mb-4 flex items-center gap-2 text-sm font-medium">
      <input type="checkbox" checked={opponentsOnly} onChange={event=>{setOpponentsOnly(event.target.checked);setSelected([]);}} />
      Show only slots needing opponents
    </label>
    <p className="mb-3 text-sm">Choose {minBookingSlots===maxBookingSlots ? minBookingSlots : `${minBookingSlots}–${maxBookingSlots}`} consecutive slot(s). Selected: {selected.length}</p>
    <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
      {visible.map(slot=><button type="button" key={slot.id} disabled={isUnavailable(slot)} onClick={()=>toggle(slot)} className={`p-3 rounded-xl text-center text-white font-bold transition ${style(slot)}`}>
        <div>{dayjs(slot.startTime).format("HH:mm")} – {slot.endTime ? dayjs(slot.endTime).format("HH:mm") : dayjs(slot.startTime).add(slotDurationMinutes, "minute").format("HH:mm")}</div>
        {!isUnavailable(slot) && pricePerHour > 0 && <div className="mt-2 text-sm font-extrabold">{formatETB(slotPrice(slot))}</div>}
        {!isUnavailable(slot) && isOpponentSlot(slot) && <div className="text-[10px] font-semibold">PER CUSTOMER · 50%</div>}
        {!isUnavailable(slot) && !isOpponentSlot(slot) && <div className="text-[10px] font-semibold">TOTAL · INCLUDING FEES</div>}
        <div className="mt-2 text-xs">{status(slot)}</div>
      </button>)}
      {visible.length===0 && <p className="col-span-full text-sm text-gray-500">No slots currently need opponents for this date.</p>}
      {visible.length===0 && <p className="col-span-full text-sm text-gray-500">No slots currently need opponents for this date.</p>}
    </div>
    <button type="button" disabled={selected.length<minBookingSlots} onClick={()=>{ onBook(selected); setSelected([]); }} className="mt-5 rounded-lg bg-blue-700 text-white px-5 py-3 font-semibold disabled:opacity-40">Continue with {selected.length} slot(s)</button>
    <p className="mt-2 text-xs text-gray-500">Displayed prices include 15% VAT and 5% service charge. Opponent-seeking matches show each customer's 50% share.</p>
  </div>;
};
export default PublicSlotGrid;