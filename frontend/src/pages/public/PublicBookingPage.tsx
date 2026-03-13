// frontend/src/pages/public/PublicBookingPage.tsx
import React, { useEffect, useState } from "react";
import { DatePicker, TimePicker, Button, message } from "antd";
import dayjs, { Dayjs } from "dayjs";
import {
  getAvailableFields,
  FieldWithBookingStatus,
} from "../../api/publicApi";
import PublicSlotGrid from "../../components/ui/PublicSlotGrid";
import BookingModal from "../../components/booking/BookingModal";
import { useBookingStore } from "../../store/bookingStore";
import { Link, useNavigate } from "react-router-dom";
import IssuePage from "../dashboard/IssuesPage";

const PublicBookingPage: React.FC = () => {
  const navigate = useNavigate();
  const [time, setTime] = useState<Dayjs | null>(null);
  const [fields, setFields] = useState<FieldWithBookingStatus[]>([]);
  const [view, setView] = useState<"list" | "slots">("list");
  const [selectedField, setSelectedField] =
    useState<FieldWithBookingStatus | null>(null);

  const { slot, setSlot, setStep } = useBookingStore();

  const [date, setDate] = useState<Dayjs>(() => {
    const savedDate = localStorage.getItem("selectedDate");
    return savedDate ? dayjs(savedDate) : dayjs();
  });

  useEffect(() => {
    fetchFields();
  }, [date, time]);

  const fetchFields = async () => {
    if (!date) return;
    try {
      const availableFields = await getAvailableFields(
        date.format("YYYY-MM-DD"),
        time?.format("HH:00"),
      );
      setFields(availableFields);
    } catch {
      message.error("Failed to fetch fields.");
    }
  };

  const handleViewSlots = (field: FieldWithBookingStatus) => {
    setSelectedField(field);
    setView("slots");
  };

  const handleBackToList = () => {
    setView("list");
    setSelectedField(null);
  };

  const handleBookSlot = (fieldId: string, slotId: string) => {
    const field = fields.find((f) => f.id === fieldId);
    if (!field) return;

    const foundSlot = field.slots.find((s) => s.id === slotId);
    if (!foundSlot) return;

    setSlot({
      id: foundSlot.id,
      fieldId: field.id,
      fieldName: field.field_name,
      startTime: foundSlot.startTime,
      endTime: foundSlot.endTime ?? foundSlot.startTime,
      price: field.price ?? 0,
    });

    // Open the booking modal
    setStep(0);
  };

  const handleReportIssue = () => {
    if (!selectedField && fields.length === 0) return;
    navigate("/report-issue", {
      state: {
        fieldId: selectedField?.id ?? fields[0].id,
        fieldName: selectedField?.field_name ?? fields[0].field_name,
      },
    });
  };

  return (
    <div className="bg-gray-100 dark:bg-slate-900 min-h-screen text-gray-900 dark:text-gray-100 transition-colors duration-300">
      {/* MAIN HERO (List Page) */}
      {view === "list" && (
        <header
          className="relative bg-cover bg-center h-64 md:h-72 text-white"
          style={{
            backgroundImage: "url('/src/assets/images/football_field2.jpg')",
          }}
        >
          <Link
            to="/"
            className="absolute top-4 left-4 z-20 px-4 py-2 bg-yellow-500 hover:bg-yellow-600 text-black font-bold rounded-full shadow-lg transition"
          >
            ← Back to Home
          </Link>
          <div className="absolute inset-0 bg-black/40 flex flex-col justify-center items-center">
            <h1 className="text-4xl md:text-5xl font-bold drop-shadow-lg text-center">
              ⚽ Book Your Football Field
            </h1>
            <p className="mt-2 text-lg md:text-xl text-yellow-300 font-semibold text-center">
              Find and reserve the best fields near you
            </p>
          </div>
        </header>
      )}

      {/* Filters */}
      {view === "list" && (
        <section className="max-w-6xl mx-auto px-6 mt-6">
          <div className="bg-white dark:bg-slate-800 shadow-lg rounded-xl p-6 flex flex-col sm:flex-row gap-4 items-center justify-between transition-colors duration-300">
            <DatePicker
              value={date}
              onChange={(d) => {
                if (d) {
                  setDate(d);
                  localStorage.setItem("selectedDate", d.format("YYYY-MM-DD"));
                }
              }}
              className="w-full sm:w-64"
            />
            <TimePicker
              value={time}
              onChange={(t) => setTime(t)}
              format="HH:mm"
              placeholder="Optional Time"
              className="w-full sm:w-48"
            />
            <Button
              type="primary"
              onClick={fetchFields}
              className="w-full sm:w-auto bg-yellow-500 border-yellow-500 hover:bg-yellow-600 hover:border-yellow-600 text-black font-bold"
            >
              Show Available Fields
            </Button>
          </div>
        </section>
      )}

      {/* FIELD CARDS */}
      {view === "list" && (
        <section className="max-w-6xl mx-auto px-6 mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {fields.map((field) => {
            const availableSlots = field.slots.filter(
              (s) => !s.isBooked && !s.isMissed,
            ).length;

            return (
              <div
                key={field.id}
                className="bg-white dark:bg-slate-800 shadow-xl rounded-xl overflow-hidden hover:scale-105 transition-transform duration-300 transition-colors"
              >
                <img
                  src={"/src/assets/images/football_field.jpg"}
                  className="h-48 w-full object-cover"
                />
                <div className="p-4">
                  <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100">
                    {field.field_name}
                  </h3>
                  <p className="text-gray-600 dark:text-gray-300">
                    {field.field_location}
                  </p>
                  <div className="mt-2 flex items-center justify-between">
                    <span
                      className={`px-3 py-1 rounded-full text-white font-semibold ${
                        availableSlots > 0 ? "bg-green-500" : "bg-red-500"
                      }`}
                    >
                      {availableSlots} Slots
                    </span>
                    <Button
                      type="primary"
                      className="bg-yellow-500 hover:bg-yellow-600 text-black font-bold"
                      onClick={() => handleViewSlots(field)}
                    >
                      View Slots
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* REPORT ISSUE BUTTON */}
      {fields.length > 0 && view === "list" && (
        <div className="mt-6 flex justify-center">
          <Button
            type="primary"
            className="bg-red-500 hover:bg-red-600 text-white font-bold"
            onClick={<IssuePage />}
          >
            Report an Issue
          </Button>
        </div>
      )}

      {/* SLOT GRID VIEW */}
      {view === "slots" && selectedField && (
        <div className="max-w-6xl mx-auto px-6 mt-6">
          {/* Mini Hero */}
          <div
            className="relative bg-cover bg-center h-32 rounded-xl overflow-hidden mb-4"
            style={{
              backgroundImage: "url('/src/assets/images/football_field2.jpg')",
            }}
          >
            <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
              <h2 className="text-2xl md:text-3xl font-bold text-yellow-300 text-center drop-shadow-lg">
                {selectedField.field_name} Slots
              </h2>
            </div>
          </div>

          {/* Back to Fields Button */}
          <Button
            onClick={handleBackToList}
            className="mb-4 sticky top-4 left-0 z-50 bg-green-600 hover:bg-green-700 text-white font-bold rounded-lg shadow"
          >
            ← Back to Fields
          </Button>

          {/* Slot Grid */}
          <div className="bg-white dark:bg-slate-800 shadow-xl rounded-xl p-6 transition-colors duration-300">
            <PublicSlotGrid
              slots={selectedField.slots.filter(
                (s) => !s.isBooked && !s.isMissed,
              )}
              onBook={(slotId) => handleBookSlot(selectedField.id, slotId)}
            />
          </div>
        </div>
      )}

      {/* Booking Modal */}
      <BookingModal open={!!slot} onClose={() => setStep(0)} />
    </div>
  );
};

export default PublicBookingPage;
