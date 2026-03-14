// frontend/src/pages/dashboard/BookingPage.tsx
import React, { useEffect, useState } from "react";
import { Table, Button, DatePicker, message, Spin } from "antd";
import dayjs, { Dayjs } from "dayjs";
import { useLoginStore } from "../../store/loginStore";
import {
  FieldWithBookingStatus,
  SlotWithStatus,
  getFieldsWithBookingStatus,
  getSlotsForField,
} from "../../api/adminApi";
import SlotGrid from "../../components/ui/SlotGrid";
import { bookSlot } from "../../services/slot.service";
import { Link } from "react-router-dom";

const BookingPage: React.FC = () => {
  const user = useLoginStore((state) => state.user);
  const role = user?.role;

  const isAdmin = role === "Admin";
  const isOwner = role === "Owner";
  const isAgent = role === "Agent";

  const [date, setDate] = useState<Dayjs>(dayjs());
  const [fieldsWithStatus, setFieldsWithStatus] = useState<
    FieldWithBookingStatus[]
  >([]);
  const [selectedField, setSelectedField] =
    useState<FieldWithBookingStatus | null>(null);
  const [selectedFieldSlots, setSelectedFieldSlots] = useState<
    SlotWithStatus[]
  >([]);
  const [loading, setLoading] = useState(false);
  const [fetchingSlots, setFetchingSlots] = useState(false);
  const [view, setView] = useState<"list" | "slots">("list");

  useEffect(() => {
    if (user) fetchFields(date);
  }, [date, user]);

  // ---------- Fetch Fields ----------
  const fetchFields = async (selectedDate: Dayjs) => {
    try {
      setLoading(true);
      let data = await getFieldsWithBookingStatus(
        selectedDate.format("YYYY-MM-DD"),
      );

      if (!Array.isArray(data)) data = [];

      // Filter by owner if needed
      if (isOwner && user) {
        data = data.filter((field) => field.owner?.id === user.id);
      }

      setFieldsWithStatus(data);

      if (selectedField) {
        const updatedField = data.find((f) => f.id === selectedField.id);
        if (updatedField) setSelectedField(updatedField);
      }
    } catch (err: any) {
      console.error(err);
      message.error(err.response?.data?.message || "Failed to fetch fields");
      setFieldsWithStatus([]);
    } finally {
      setLoading(false);
    }
  };

  // ---------- Select Field & Fetch Slots ----------
  const handleFieldSelect = async (fieldId: string) => {
    const field = fieldsWithStatus.find((f) => f.id === fieldId) || null;
    setSelectedField(field);
    setView("slots");

    if (!field) {
      setSelectedFieldSlots([]);
      return message.warning("Selected field not found");
    }

    setFetchingSlots(true);
    try {
      const slots = await getSlotsForField(date.format("YYYY-MM-DD"), field.id);
      setSelectedFieldSlots(slots);
    } catch (err: any) {
      setSelectedFieldSlots([]);
      message.error(err.response?.data?.message || "Failed to fetch slots");
    } finally {
      setFetchingSlots(false);
    }
  };

  const handleBackToList = () => {
    setView("list");
    setSelectedField(null);
    setSelectedFieldSlots([]);
  };

  const handleBook = async (slotId: string) => {
    try {
      await bookSlot(slotId);
      message.success("Slot booked successfully");

      if (selectedField) {
        setFetchingSlots(true);
        const slots = await getSlotsForField(
          date.format("YYYY-MM-DD"),
          selectedField.id,
        );
        setSelectedFieldSlots(slots);
        setFetchingSlots(false);
      }
    } catch (err: any) {
      message.error(err.response?.data?.message || "Failed to book slot");
    }
  };

  if (!user) return null;

  // ---------- Slots View ----------
  if (view === "slots" && selectedField) {
    const normalizedSlots = selectedFieldSlots.map((slot) => ({
      ...slot,
      endTime: dayjs(slot.startTime).add(1, "hour").toISOString(),
      userId: slot.isBooked ? "booked" : slot.isMissed ? "missed" : null,
      status: slot.isMissed ? "missed" : slot.isBooked ? "booked" : "available",
    }));

    return (
      <div style={{ position: "relative" }}>
        <Button onClick={handleBackToList} style={{ marginBottom: 16 }}>
          ← Back to Fields
        </Button>

        <h2>Slots for {date.format("YYYY-MM-DD")}</h2>

        <DatePicker
          value={date}
          onChange={(value) => setDate(value || dayjs())}
          style={{ marginBottom: 16 }}
        />

        <SlotGrid slots={normalizedSlots} onBook={handleBook} />

        {fetchingSlots && (
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: "rgba(255,255,255,0.6)",
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              zIndex: 10,
            }}
          >
            <Spin tip="Loading slots..." />
          </div>
        )}
      </div>
    );
  }

  // ---------- Fields Table ----------
  const columns: any[] = [
    { title: "Field Name", dataIndex: "field_name", key: "field_name" },
    { title: "Location", dataIndex: "field_location", key: "field_location" },
    { title: "Total Slots", dataIndex: "totalSlots", key: "totalSlots" },
    { title: "Booked", dataIndex: "bookedSlots", key: "bookedSlots" },
    { title: "Unbooked", dataIndex: "unbookedSlots", key: "unbookedSlots" },
    { title: "Missed", dataIndex: "missedSlots", key: "missedSlots" },
    {
      title: "Actions",
      key: "actions",
      render: (_: any, record: FieldWithBookingStatus) => (
        <Button onClick={() => handleFieldSelect(record.id)}>View Slots</Button>
      ),
    },
  ];

  if (isAdmin) {
    columns.splice(2, 0, {
      title: "Owner",
      key: "owner",
      render: (_: any, record: FieldWithBookingStatus) =>
        record.owner?.name || "N/A",
    });
  }

  return (
    <div>
      <Link to="/dashboard" className="text-blue-500 mb-4 inline-block">
        ← Back to Dashboard
      </Link>
      <h2>
        {isAdmin
          ? "Fields Booking Status"
          : isOwner
            ? "Your Fields"
            : "Available Fields"}
      </h2>
      <DatePicker
        value={date}
        onChange={(value) => setDate(value || dayjs())}
        style={{ marginBottom: 16 }}
      />
      <Table
        rowKey="id"
        columns={columns}
        dataSource={fieldsWithStatus}
        loading={loading}
        pagination={{ pageSize: 10 }}
      />
    </div>
  );
};

export default BookingPage;
