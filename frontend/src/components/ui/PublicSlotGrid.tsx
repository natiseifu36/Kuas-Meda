// frontend/src/components/ui/PublicSlotGrid.tsx
import React from "react";
import dayjs from "dayjs";

interface Slot {
  id: string;
  startTime: string;
  endTime?: string;
  isBooked?: boolean;
  isMissed?: boolean;
}

interface Props {
  slots: Slot[];
  onBook: (slotId: string) => void;
  columns?: number;
}

const PublicSlotGrid: React.FC<Props> = ({ slots, onBook, columns = 6 }) => {
  const getStatus = (slot: Slot) => {
    if (slot.isBooked) return "booked";
    if (slot.isMissed) return "missed";
    return "available";
  };

  const getStyle = (status: string) => {
    switch (status) {
      case "available":
        return "bg-green-500 dark:bg-green-600 hover:scale-105 cursor-pointer shadow-lg transform transition-all";
      case "booked":
        return "bg-gray-400 dark:bg-gray-700 opacity-70 cursor-not-allowed";
      case "missed":
        return "bg-red-500 opacity-80 cursor-not-allowed";
      default:
        return "bg-gray-200";
    }
  };

  return (
    <div
      className="grid gap-4"
      style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
    >
      {slots.map((slot) => {
        const status = getStatus(slot);
        const start = dayjs(slot.startTime).format("HH:mm");
        const end = slot.endTime
          ? dayjs(slot.endTime).format("HH:mm")
          : "--:--";

        return (
          <div
            key={slot.id}
            className={`p-4 rounded-xl text-center text-white font-bold ${getStyle(status)}`}
            onClick={() => status === "available" && onBook(slot.id)}
            title={
              status === "available"
                ? "Click to book this slot"
                : status === "booked"
                  ? "Already booked"
                  : "Slot missed"
            }
          >
            <div className="text-lg sm:text-xl font-semibold mb-2">
              {start} - {end}
            </div>
            <div
              className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${
                status === "available"
                  ? "bg-green-900 dark:bg-green-800"
                  : status === "booked"
                    ? "bg-gray-700 dark:bg-gray-600"
                    : "bg-red-700 dark:bg-red-600"
              }`}
            >
              {status.toUpperCase()}
            </div>
            {status === "available" && (
              <div className="mt-2 w-8 h-2 mx-auto bg-yellow-400 dark:bg-yellow-500 rounded-full animate-pulse"></div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default PublicSlotGrid;