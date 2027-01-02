// frontend/src/components/ui/SlotGrid.tsx
import React from "react";
import dayjs from "dayjs";

interface SlotGridSlot {
  id: string;
  startTime?: string;
  endTime?: string;
  userId?: string | null;
  status?: string;
}

interface SlotGridProps {
  slots: SlotGridSlot[];
  onBook: (slotId: string) => void;
  columns?: number;
}

const SlotGrid: React.FC<SlotGridProps> = ({ slots, onBook, columns = 6 }) => {
  const now = dayjs();

  const getSlotStatus = (slot: SlotGridSlot) => {
    if (slot.status) return slot.status;
    if (!slot.startTime) return "unavailable";

    const start = dayjs(slot.startTime);

    if (!slot.userId && start.isAfter(now)) return "available";
    if (!slot.userId && start.isBefore(now)) return "missed";
    if (slot.userId) return "booked";

    return "unavailable";
  };

  const getStyle = (status: string) => {
    switch (status) {
      case "available":
        return "bg-gradient-to-br from-green-400 to-green-600 hover:from-green-500 hover:to-green-700 cursor-pointer shadow-lg transform hover:scale-105 transition-all";
      case "booked":
        return "bg-gray-400 opacity-80 cursor-not-allowed";
      case "missed":
        return "bg-red-500 opacity-80 cursor-not-allowed";
      case "in-progress":
        return "bg-blue-500 opacity-80 cursor-not-allowed";
      default:
        return "bg-gray-200";
    }
  };

  if (!slots || slots.length === 0) {
    return (
      <div className="text-center py-10 text-gray-500">
        No slots available for this date.
      </div>
    );
  }

  return (
    <div
      className="grid gap-4"
      style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
    >
      {slots.map((slot) => {
        const status = getSlotStatus(slot);
        const start = slot.startTime
          ? dayjs(slot.startTime).format("HH:mm")
          : "--:--";
        const end = slot.endTime
          ? dayjs(slot.endTime).format("HH:mm")
          : "--:--";

        return (
          <div
            key={slot.id}
            className={`p-4 rounded-xl text-center text-white font-bold ${getStyle(status)}`}
            onClick={() => status === "available" && onBook(slot.id)}
          >
            {/* Time */}
            <div className="text-lg sm:text-xl mb-2">
              {start} - {end}
            </div>

            {/* Status Badge */}
            <div
              className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${
                status === "available"
                  ? "bg-green-800"
                  : status === "booked"
                    ? "bg-gray-700"
                    : "bg-blue-700"
              }`}
            >
              {status === "in-progress" ? "IN PROGRESS" : status.toUpperCase()}
            </div>

            {/* Optional: small shadow icon or effect */}
            {status === "available" && (
              <div className="mt-2 w-8 h-2 mx-auto bg-yellow-400 rounded-full animate-pulse"></div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default SlotGrid;
