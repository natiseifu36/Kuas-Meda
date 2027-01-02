// frontend/src/pages/public/PublicBookingPage.tsx
import React, { useEffect, useState } from "react";
import { DatePicker, TimePicker, Button, message, Spin, Space } from "antd";
import dayjs, { Dayjs } from "dayjs";
import {
  getAvailableFields,
  getSlotsByField,
  FieldSummary,
  Slot,
} from "../../api/publicApi";
import PublicSlotGrid from "../../components/ui/PublicSlotGrid";
import BookingModal from "../../components/booking/BookingModal";
import PublicIssueModal from "../../components/forms/PublicIssueModal";
import { useBookingStore } from "../../store/bookingStore";
import { Link, useSearchParams } from "react-router-dom";
import { ShareAltOutlined } from "@ant-design/icons";
import footballFieldBanner from "../../assets/images/football_field2.jpg";
import footballFieldCard from "../../assets/images/football_field.jpg";

const PublicBookingPage: React.FC = () => {
  const [fields, setFields] = useState<FieldSummary[]>([]);
  const [searchParams] = useSearchParams();
  const requestedFieldId = searchParams.get("fieldId");
  const [searchParams] = useSearchParams();
  const requestedFieldId = searchParams.get("fieldId");
  const [selectedField, setSelectedField] = useState<FieldSummary | null>(null);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [view, setView] = useState<"list" | "slots">("list");
  const [time, setTime] = useState<Dayjs | null>(null);
  const { slot, setSlot, setStep } = useBookingStore();
  const [issueModalOpen, setIssueModalOpen] = useState(false);
  const [loadingFields, setLoadingFields] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [date, setDate] = useState<Dayjs>(() => {
    const saved = localStorage.getItem("selectedDate");
    return saved ? dayjs(saved) : dayjs();
  });

  useEffect(() => { fetchFields(); }, [date, time]);

  useEffect(() => {
    const refreshConfirmedSlots = (event: Event) => {
      const detail = (event as CustomEvent<{ fieldId: string }>).detail;
      if (!detail?.fieldId || detail.fieldId !== selectedField?.id || view !== "slots") return;
      getSlotsByField(detail.fieldId, date.format("YYYY-MM-DD"))
        .then(setSlots)
        .catch(() => message.warning("Booking confirmed. Slot availability will refresh when you reload the page."));
    };
    window.addEventListener("kuasmeda:booking-confirmed", refreshConfirmedSlots);
    return () => window.removeEventListener("kuasmeda:booking-confirmed", refreshConfirmedSlots);
  }, [selectedField?.id, view, date]);

  const fetchFields = async () => {
    setLoadingFields(true);
    try {
      const availableFields = await getAvailableFields(date.format("YYYY-MM-DD"), time?.format("HH:00"), requestedFieldId || undefined);
      setFields(availableFields);
    } catch {
      message.error("Failed to fetch fields.");
    } finally {
      setLoadingFields(false);
    }
  };

  const handleViewSlots = (field: FieldSummary) => {
    setSelectedField(field);
    setView("slots");
  };

  useEffect(() => {
    if (view !== "slots" || !selectedField) return;
    setLoadingSlots(true);
    void getSlotsByField(selectedField.id, date.format("YYYY-MM-DD"))
      .then(setSlots)
      .catch(() => message.error("Failed to fetch slots."))
      .finally(() => setLoadingSlots(false));
  }, [date, selectedField?.id, view]);

  useEffect(() => {
    if (!requestedFieldId || !fields.length || view !== "list") return;
    const requestedField = fields.find((field) => field.id === requestedFieldId);
    if (!requestedField) {
      message.warning("This field is not currently available for online booking.");
      return;
    }
    setSelectedField(requestedField);
    setView("slots");
  }, [fields, requestedFieldId, view, date]);

  const shareField = async (field: FieldSummary) => {
    const url = `${window.location.origin}/booknow?fieldId=${encodeURIComponent(field.id)}`;
    const text = `Book ${field.field_name} on Kuas-Meda`;
    try {
      if (navigator.share) await navigator.share({ title: `${field.field_name} | Kuas-Meda`, text, url });
      else {
        await navigator.clipboard.writeText(url);
        message.success("Field booking link copied. You can share it with your friends.");
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      try { await navigator.clipboard.writeText(url); message.success("Booking link copied."); }
      catch { message.error("Could not share this link on this device."); }
    }
  };

  useEffect(() => {
    if (!requestedFieldId || !fields.length || view !== "list") return;
    const requestedField = fields.find((field) => field.id === requestedFieldId);
    if (!requestedField) {
      message.warning("This field is not currently available for online booking.");
      return;
    }
    setSelectedField(requestedField);
    setView("slots");
    setLoadingSlots(true);
    void getSlotsByField(requestedField.id, date.format("YYYY-MM-DD"))
      .then(setSlots)
      .catch(() => message.error("Could not load this field's available slots."))
      .finally(() => setLoadingSlots(false));
  }, [fields, requestedFieldId, view, date]);

  const shareField = async (field: FieldSummary) => {
    const url = `${window.location.origin}/booknow?fieldId=${encodeURIComponent(field.id)}`;
    const shareText = `Book ${field.field_name} on Kuas-Meda`;
    try {
      if (navigator.share) await navigator.share({ title: `${field.field_name} | Kuas-Meda`, text: shareText, url });
      else {
        await navigator.clipboard.writeText(url);
        message.success("Field booking link copied. You can share it with your friends.");
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      try { await navigator.clipboard.writeText(url); message.success("Booking link copied."); }
      catch { message.error("Could not share this link on this device."); }
    }
  };

  const handleBackToList = () => {
    setView("list");
    setSelectedField(null);
    setSlots([]);
  };

  const handleBookSlot = (fieldId: string, slotIds: string[]) => {
    const field = fields.find((f) => f.id === fieldId);
    if (!field) return;
    const selectedSlots = slots
      .filter((s) => slotIds.includes(s.id))
      .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
    if (!selectedSlots.length || selectedSlots.length !== slotIds.length) {
      message.error("Please select valid consecutive slots again.");
      return;
    }

    const getSlotEnd = (item: Slot) =>
      item.endTime ??
      dayjs(item.startTime)
        .add(field.slotDurationMinutes || 60, "minute")
        .toISOString();
    const hasGap = selectedSlots.some(
      (item, index) =>
        index > 0 &&
        new Date(getSlotEnd(selectedSlots[index - 1])).getTime() !==
          new Date(item.startTime).getTime(),
    );
    const opponentMode = Boolean(
      selectedSlots[0].isOpponentJoinable || selectedSlots[0].needsOpponents,
    );
    const mixedOpponentModes = selectedSlots.some(
      (item) =>
        Boolean(item.isOpponentJoinable || item.needsOpponents) !==
        opponentMode,
    );
    if (hasGap || mixedOpponentModes) {
      message.error(
        "Selected slots must be consecutive and belong to the same booking type. Please select them again.",
      );
      return;
    }

    const selectedSlot = selectedSlots[0];
    const finalSlot = selectedSlots[selectedSlots.length - 1];

    setSlot({
      id: selectedSlot.id,
      fieldId: field.id,
      fieldName: field.field_name,
      startTime: selectedSlot.startTime,
      endTime: getSlotEnd(finalSlot),
      slotIds: selectedSlots.map((item) => item.id),
      selectedSlots: selectedSlots.map((item) => ({
        id: item.id,
        startTime: item.startTime,
        endTime: getSlotEnd(item),
      })),
      needsOpponents: Boolean(selectedSlot.needsOpponents || selectedSlot.isOpponentJoinable),
      // Only the API's explicit joinable flag means this is an existing opponent-seeking booking.
      // needsOpponents is separate state and must not hide the customer's checkbox for a new booking.
      isOpponentJoinable: Boolean(selectedSlot.isOpponentJoinable),
      price: field.price ?? 0,
    });
    setStep(0);
  };

  return (
    <div className="bg-gray-100 dark:bg-slate-900 min-h-screen text-gray-900 dark:text-gray-100 transition-colors duration-300">
      {view === "list" && (
        <header
          className="relative bg-cover bg-center h-64 md:h-72 text-white"
          style={{ backgroundImage: "url(" + footballFieldBanner + ")" }}
        >
          <Link to="/" className="absolute top-4 left-4 z-20 px-4 py-2 bg-yellow-500 hover:bg-yellow-600 text-black font-bold rounded-full shadow-lg transition">
            ← Back to Home
          </Link>
          <Button onClick={() => setIssueModalOpen(true)} className="absolute top-20 z-20 bg-red-500 hover:bg-red-600 text-white font-bold rounded-full shadow-lg">
            Report Issue
          </Button>
          <div className="absolute inset-0 bg-black/40 flex flex-col justify-center items-center">
            <h1 className="text-4xl md:text-5xl font-bold drop-shadow-lg text-center">⚽ Book Your Football Field</h1>
            <p className="mt-2 text-lg md:text-xl text-yellow-300 font-semibold text-center">Find and reserve the best fields near your area.</p>
          </div>
        </header>
      )}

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
              disabledDate={(current) => current && current < dayjs().startOf("day")}
              className="w-full sm:w-64"
            />
            <TimePicker value={time} onChange={(t) => setTime(t)} format="HH:mm" placeholder="Optional Time" className="w-full sm:w-48" />
            <Button type="primary" loading={loadingFields} onClick={fetchFields} className="w-full sm:w-auto bg-yellow-500 border-yellow-500 hover:bg-yellow-600 hover:border-yellow-600 text-black font-bold">
              Show Available Fields
            </Button>
          </div>
        </section>
      )}

      {view === "list" && (
        <Spin spinning={loadingFields}>
          <section className="max-w-6xl mx-auto px-6 mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {fields.length === 0 ? (
              <div className="col-span-full text-center text-gray-700 dark:text-gray-300 py-12">No fields available for this date/time.</div>
            ) : fields.map((field) => (
              <div key={field.id} className="bg-white dark:bg-slate-800 shadow-xl rounded-xl overflow-hidden hover:scale-105 transition-all duration-300">
                <img src={footballFieldCard} alt={field.field_name} className="h-48 w-full object-cover" />
                <div className="p-4">
                  <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100">{field.field_name}</h3>
                  <p className="text-gray-600 dark:text-gray-300">{field.field_location}</p>
                  <div className="mt-2 flex flex-wrap gap-2 text-sm text-gray-600 dark:text-gray-300">
                    <span className="rounded-full bg-gray-100 dark:bg-slate-700 px-2 py-1">Shower: {field.hasShower ? "Yes" : "No"}</span>
                    <span className="rounded-full bg-gray-100 dark:bg-slate-700 px-2 py-1">Locker room: {field.hasLockerRoom ? "Yes" : "No"}</span>
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="px-3 py-1 rounded-full text-white font-semibold bg-green-500">{Number(field.slotsCount ?? 0)} Slots</span>
                    <Space className="flex-wrap">
                      <Button icon={<ShareAltOutlined />} onClick={() => void shareField(field)}>Share</Button>
                      <Space className="flex-wrap">
                      <Button icon={<ShareAltOutlined />} onClick={() => void shareField(field)}>Share</Button>
                      <Button type="primary" className="bg-yellow-500 hover:bg-yellow-600 text-black font-bold" onClick={() => handleViewSlots(field)}>View Slots</Button>
                    </Space>
                    </Space>
                  </div>
                </div>
              </div>
            ))}
          </section>
        </Spin>
      )}

      {view === "slots" && selectedField && (
        <div className="max-w-6xl mx-auto px-6 mt-6">
          <Spin spinning={loadingSlots}>
            <div className="mb-4 flex flex-col items-start justify-between gap-3 rounded-xl bg-white p-4 shadow-sm dark:bg-slate-800 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <img src={`https://quickchart.io/qr?size=180&text=${encodeURIComponent(`${window.location.origin}/booknow?fieldId=${selectedField.id}`)}`} alt={`Booking QR code for ${selectedField.field_name}`} className="h-20 w-20 rounded bg-white p-1" />
                <div><p className="font-semibold">{selectedField.field_name}</p><p className="text-sm text-gray-500">Scan or share this field’s direct booking link.</p></div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <DatePicker value={date} onChange={(nextDate) => { if (nextDate) setDate(nextDate); }} disabledDate={(current) => current && current < dayjs().startOf("day")} />
                <Button icon={<ShareAltOutlined />} onClick={() => void shareField(selectedField)}>Share this field</Button>
              </div>
            </div>
            <div className="mb-4 flex flex-col items-start justify-between gap-3 rounded-xl bg-white p-4 shadow-sm dark:bg-slate-800 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <img src={`https://quickchart.io/qr?size=180&text=${encodeURIComponent(`${window.location.origin}/booknow?fieldId=${selectedField.id}`)}`} alt={`Booking QR code for ${selectedField.field_name}`} className="h-20 w-20 rounded bg-white p-1" />
                <div><p className="font-semibold">{selectedField.field_name}</p><p className="text-sm text-gray-500">Scan or share this field’s direct booking link.</p></div>
              </div>
              <Button icon={<ShareAltOutlined />} onClick={() => void shareField(selectedField)}>Share this field</Button>
            </div>
            <PublicSlotGrid
              slots={slots}
              onBackToFields={handleBackToList}
              minBookingSlots={selectedField.minBookingSlots}
              maxBookingSlots={selectedField.maxBookingSlots}
              slotDurationMinutes={selectedField.slotDurationMinutes}
              pricePerHour={selectedField.price}
              onBook={(slotIds) => handleBookSlot(selectedField.id, slotIds)}
            />
          </Spin>
        </div>
      )}

      <BookingModal open={!!slot} onClose={() => setStep(0)} />
      <PublicIssueModal open={issueModalOpen} onClose={() => setIssueModalOpen(false)} />
    </div>
  );
};

export default PublicBookingPage;
