import React, { useMemo, useState } from "react";
import dayjs from "dayjs";

interface Slot { id: string; startTime: string; endTime?: string; isBooked?: boolean; isMissed?: boolean; needsOpponents?: boolean; }
interface Props { slots: Slot[]; onBook: (slotIds: string[]) => void; minBookingSlots?: number; maxBookingSlots?: number; }
const PublicSlotGrid: React.FC<Props> = ({ slots, onBook, minBookingSlots = 1, maxBookingSlots = 4 }) => {
  const [selected, setSelected] = useState<string[]>([]);
  const ordered = useMemo(() => [...slots].filter(slot => new Date(slot.startTime).getTime() >= Date.now() + 60 * 60 * 1000).sort((a,b)=>new Date(a.startTime).getTime()-new Date(b.startTime).getTime()), [slots]);
  const toggle = (slot: Slot) => {
    if (slot.isBooked || slot.isMissed) return;
    setSelected(current => {
      if (current.includes(slot.id)) return current.filter(id=>id!==slot.id);
      const chosen = ordered.filter(s=>current.includes(s.id));
      const candidate = [...chosen, slot].sort((a,b)=>new Date(a.startTime).getTime()-new Date(b.startTime).getTime());
      for (let i=1;i<candidate.length;i++) if (new Date(candidate[i-1].endTime || "").getTime() !== new Date(candidate[i].startTime).getTime()) return current;
      if (candidate.length > maxBookingSlots) return current;
      return candidate.map(s=>s.id);
    });
  };
  const status = (slot: Slot) => slot.isMissed ? "MISSED" : slot.needsOpponents ? "We need opponents" : slot.isBooked ? "BOOKED" : "AVAILABLE";
  const style = (slot: Slot) => slot.isMissed ? "bg-red-600 cursor-not-allowed" : slot.needsOpponents ? "bg-amber-500 cursor-not-allowed" : slot.isBooked ? "bg-gray-500 cursor-not-allowed" : selected.includes(slot.id) ? "bg-blue-600 ring-4 ring-blue-300" : "bg-green-600 hover:bg-green-700 cursor-pointer";
  return <div>
    <div className="flex flex-wrap gap-3 mb-4 text-sm">
      <span className="text-green-700">● Available</span><span className="text-gray-600">● Booked</span><span className="text-red-600">● Missed</span><span className="text-amber-600">● We need opponents</span>
    </div>
    <p className="mb-3 text-sm">Choose {minBookingSlots===maxBookingSlots ? minBookingSlots : `${minBookingSlots}–${maxBookingSlots}`} consecutive slot(s). Selected: {selected.length}</p>
    <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
      {ordered.map(slot=><button type="button" key={slot.id} disabled={slot.isBooked || slot.isMissed || slot.needsOpponents} onClick={()=>toggle(slot)} className={`p-3 rounded-xl text-center text-white font-bold transition ${style(slot)}`}>
        <div>{dayjs(slot.startTime).format("HH:mm")} – {slot.endTime ? dayjs(slot.endTime).format("HH:mm") : "--:--"}</div>
        <div className="mt-2 text-xs">{status(slot)}</div>
      </button>)}
    </div>
    <button type="button" disabled={selected.length<minBookingSlots} onClick={()=>{ onBook(selected); setSelected([]); }} className="mt-5 rounded-lg bg-blue-700 text-white px-5 py-3 font-semibold disabled:opacity-40">Continue with {selected.length} slot(s)</button>
  </div>;
};
export default PublicSlotGrid;
