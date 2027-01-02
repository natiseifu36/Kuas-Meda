import React, { useEffect, useMemo, useState } from "react";
import dayjs from "dayjs";

interface Slot {
  id: string;
  startTime: string;
  endTime?: string;
  isBooked?: boolean;
  isMissed?: boolean;
  needsOpponents?: boolean;
  isOpponentJoinable?: boolean;
  customerCount?: number;
}
interface Props {
  slots: Slot[];
  onBook: (slotIds: string[]) => void;
  onBackToFields: () => void;
  minBookingSlots?: number;
  maxBookingSlots?: number;
  slotDurationMinutes?: number;
  pricePerHour: number;
}

const PublicSlotGrid: React.FC<Props> = ({
  slots,
  onBook,
  onBackToFields,
  minBookingSlots = 1,
  maxBookingSlots = 4,
  slotDurationMinutes = 60,
  pricePerHour,
}) => {
  const [selected, setSelected] = useState<string[]>([]);
  const [now, setNow] = useState(() => Date.now());
  const [opponentsOnly, setOpponentsOnly] = useState(false);
  const [selectionNotice, setSelectionNotice] = useState("");

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(interval);
  }, []);

  const ordered = useMemo(
    () =>
      [...slots]
        .filter(
          (slot) =>
            !slot.isMissed &&
            (!slot.isBooked || slot.isOpponentJoinable || slot.needsOpponents) &&
            (slot.customerCount ?? 0) < 2 &&
            new Date(slot.startTime).getTime() >=
              now + 60 * 60 * 1000,
        )
        .sort(
          (a, b) =>
            new Date(a.startTime).getTime() -
            new Date(b.startTime).getTime(),
        ),
    [slots, now],
  );

  useEffect(() => {
    setSelected([]);
    setSelectionNotice("");
  }, [slots]);

  useEffect(() => {
    const visibleIds = new Set(ordered.map((item) => item.id));
    setSelected((current) => {
      if (current.every((id) => visibleIds.has(id))) return current;
      setSelectionNotice(
        "A selected slot is now within the one-hour booking cutoff. Please choose your slots again.",
      );
      return [];
    });
  }, [ordered]);

  const getSlotEndMs = (slot: Slot) =>
    slot.endTime
      ? new Date(slot.endTime).getTime()
      : new Date(slot.startTime).getTime() + slotDurationMinutes * 60 * 1000;

  const isContinuous = (candidate: Slot[]) =>
    candidate.every(
      (slot, index) =>
        index === 0 ||
        getSlotEndMs(candidate[index - 1]) ===
          new Date(slot.startTime).getTime(),
    );

  const isFullyJoined = (slot: Slot) => (slot.customerCount ?? 0) >= 2;
  const isOpponentSlot = (slot: Slot) =>
    Boolean(slot.isOpponentJoinable || slot.needsOpponents);
  const isUnavailable = (slot: Slot) =>
    Boolean(isFullyJoined(slot) || (slot.isBooked && !isOpponentSlot(slot)));

  const visible = opponentsOnly
    ? ordered.filter(
        (slot) =>
          !isFullyJoined(slot) &&
          (slot.isOpponentJoinable || slot.needsOpponents),
      )
    : ordered;

  const toggle = (slot: Slot) => {
    if (isUnavailable(slot)) return;

    if (selected.includes(slot.id)) {
      const remaining = ordered.filter(
        (item) => selected.includes(item.id) && item.id !== slot.id,
      );
      if (!isContinuous(remaining)) {
        setSelectionNotice(
          "Your selection must stay consecutive. The selection was cleared; please choose the time range again.",
        );
        setSelected([]);
        return;
      }
      setSelectionNotice("");
      setSelected(remaining.map((item) => item.id));
      return;
    }

    const chosen = ordered.filter((item) => selected.includes(item.id));
    const joinMode = isOpponentSlot(slot);
    if (
      chosen.length &&
      chosen.some((item) => isOpponentSlot(item) !== joinMode)
    ) {
      setSelectionNotice(
        "Choose either regular slots or an opponent-seeking match, not both.",
      );
      return;
    }

    const candidate = [...chosen, slot].sort(
      (a, b) =>
        new Date(a.startTime).getTime() -
        new Date(b.startTime).getTime(),
    );

    if (!isContinuous(candidate)) {
      setSelectionNotice("Please select consecutive slots without gaps.");
      return;
    }
    if (candidate.length > maxBookingSlots) {
      setSelectionNotice(
        `This field allows a maximum of ${maxBookingSlots} consecutive slots per booking.`,
      );
      return;
    }

    setSelectionNotice("");
    setSelected(candidate.map((item) => item.id));
  };

  const status = (slot: Slot) =>
    isFullyJoined(slot)
      ? "Booked by 2 customers"
      : isOpponentSlot(slot)
          ? slot.isOpponentJoinable
            ? "Join match · 50% each"
            : "We need opponents · 50% each"
          : "AVAILABLE";

  const style = (slot: Slot) =>
    isFullyJoined(slot)
      ? "bg-gray-500 cursor-not-allowed"
      : isOpponentSlot(slot)
          ? selected.includes(slot.id)
            ? "bg-amber-700 ring-4 ring-amber-300"
            : "bg-amber-500 hover:bg-amber-600 cursor-pointer"
          : selected.includes(slot.id)
            ? "bg-blue-600 ring-4 ring-blue-300"
            : "bg-green-600 hover:bg-green-700 cursor-pointer";

  const priceForSlot = (slot: Slot) => {
    const duration = slot.endTime
      ? (new Date(slot.endTime).getTime() - new Date(slot.startTime).getTime()) / 60000
      : slotDurationMinutes;
    const share = isOpponentSlot(slot) ? 0.5 : 1;
    return pricePerHour * (duration / 60) * share * 1.2;
  };

  const canContinue =
    selected.length >= minBookingSlots &&
    selected.length <= maxBookingSlots;

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToFields}
          className="rounded-lg bg-green-600 px-4 py-2 font-semibold text-white shadow hover:bg-green-700"
        >
          ← Back to Fields
        </button>
        <label className="flex items-center gap-2 text-sm font-medium">
          <input
            type="checkbox"
            checked={opponentsOnly}
            onChange={(event) => {
              setOpponentsOnly(event.target.checked);
              setSelected([]);
              setSelectionNotice("");
            }}
          />
          Show only slots needing opponents
        </label>
      </div>

      <div className="mb-3 flex flex-wrap gap-3 text-sm">
        <span className="text-green-700">● Available</span>
        <span className="text-amber-600">● We need opponents</span>
      </div>

      <p className="mb-3 text-sm">
        Choose{" "}
        {minBookingSlots === maxBookingSlots
          ? minBookingSlots
          : `${minBookingSlots}–${maxBookingSlots}`}{" "}
        consecutive slot(s). Selected: {selected.length}
      </p>
      {selectionNotice && (
        <p role="alert" className="mb-3 text-sm text-amber-700">
          {selectionNotice}
        </p>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {visible.map((slot) => (
          <button
            type="button"
            key={slot.id}
            disabled={isUnavailable(slot)}
            onClick={() => toggle(slot)}
            className={`min-h-24 rounded-xl border border-white/10 p-3 text-center font-bold text-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 ${style(slot)}`}
          >
            <div>
              {dayjs(slot.startTime).format("HH:mm")} –{" "}
              {slot.endTime
                ? dayjs(slot.endTime).format("HH:mm")
                : dayjs(slot.startTime)
                    .add(slotDurationMinutes, "minute")
                    .format("HH:mm")}
            </div>
            <div className="mt-2 text-sm font-semibold">
              ETB {priceForSlot(slot).toLocaleString(undefined, { maximumFractionDigits: 2 })}
            </div>
            <div className="mt-1 text-xs">{status(slot)}</div>
          </button>
        ))}
        {visible.length === 0 && (
          <p className="col-span-full text-sm text-gray-500">
            {opponentsOnly
              ? "No slots currently need opponents for this date."
              : "No available slots for this date."}
          </p>
        )}
      </div>

      <button
        type="button"
        disabled={!canContinue}
        onClick={() => {
          onBook(selected);
          setSelected([]);
          setSelectionNotice("");
        }}
        className="mt-5 w-full rounded-xl bg-blue-700 px-5 py-3 font-semibold text-white shadow-sm transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
      >
        Continue with {selected.length} slot(s)
      </button>
      <p className="mt-2 text-xs text-gray-500">
        Displayed prices include 15% VAT and 5% service charge. Opponent-seeking
        matches show each customer's 50% share.
      </p>
    </div>
  );
};

export default PublicSlotGrid;
