// frontend/src/pages/dashboard/BookingPage.tsx
import React, { useEffect, useState } from "react";
import { Table, Button, DatePicker, message, Spin } from "antd";
import dayjs, { Dayjs } from "dayjs";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  BarChart,
  Bar,
} from "recharts";
import { useLoginStore } from "../../store/loginStore";
import {
  FieldWithBookingStatus,
  SlotWithStatus,
  getFieldsWithBookingStatus,
  getSlotsForField,
  generateSlotsForField,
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
  const [chartLoading, setChartLoading] = useState(false);
  const [graphData, setGraphData] = useState<
    { day: string; booked: number; missed: number; available: number }[]
  >([]);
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

  // ---------- Graph (daily bookings) ----------
  useEffect(() => {
    if (!user) return;

    const fetchGraph = async () => {
      try {
        setChartLoading(true);

        // Show last 7 days, ending on currently selected `date`
        const end = dayjs(date);
        const days = Array.from({ length: 7 }).map((_, i) =>
          end.subtract(6 - i, "day"),
        );

        const results = await Promise.all(
          days.map(async (d) => {
            let fields = await getFieldsWithBookingStatus(
              d.format("YYYY-MM-DD"),
            );

            if (!Array.isArray(fields)) fields = [];

            if (isOwner) {
              fields = fields.filter((field) => field.owner?.id === user.id);
            }

            const booked = fields.reduce(
              (sum, f) => sum + Number((f as any).bookedSlots ?? 0),
              0,
            );
            const missed = fields.reduce(
              (sum, f) => sum + Number((f as any).missedSlots ?? 0),
              0,
            );
            // "Available" corresponds to unbooked slots in the API
            const available = fields.reduce(
              (sum, f) => sum + Number((f as any).unbookedSlots ?? 0),
              0,
            );

            return {
              day: d.format("YYYY-MM-DD"),
              booked,
              missed,
              available,
            };
          }),
        );

        setGraphData(results);
      } catch (err: any) {
        console.error(err);
        message.error(err.response?.data?.message || "Failed to load chart");
      } finally {
        setChartLoading(false);
      }
    };

    fetchGraph();
  }, [date, user, isOwner]);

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

      // For each field, check if slots need to be generated
      // and filter out fields with no available slots or past slots
      const filteredFields: FieldWithBookingStatus[] = [];
      const now = new Date();
      const selectedDateOnly = selectedDate.startOf("day");

      for (const field of data) {
        try {
          let slots = await getSlotsForField(
            selectedDate.format("YYYY-MM-DD"),
            field.id,
          );

          // If no slots, generate them
          if (!slots || slots.length === 0) {
            try {
              await generateSlotsForField(
                field.id,
                selectedDate.format("YYYY-MM-DD"),
              );
              slots = await getSlotsForField(
                selectedDate.format("YYYY-MM-DD"),
                field.id,
              );
            } catch (genErr) {
              console.error(
                `Failed to generate slots for field ${field.id}:`,
                genErr,
              );
            }
          }

          // Filter: Keep field only if it has available (unbooked) slots
          // and those slots are not in the past
          if (slots && slots.length > 0) {
            // Check if any slot is available (not booked, not missed) and not in the past
            const hasAvailableFutureSlot = slots.some((slot) => {
              if (slot.isBooked || slot.isMissed) return false;

              const slotTime = new Date(slot.startTime);
              // Show if the date is today and time is future, or if date is in future
              if (selectedDateOnly.isSame(dayjs(now), "day")) {
                return slotTime > now;
              }
              return true; // Future dates always have available slots to show
            });

            if (hasAvailableFutureSlot) {
              filteredFields.push(field);
            }
          }
        } catch (err) {
          console.error(`Error processing field ${field.id}:`, err);
        }
      }

      setFieldsWithStatus(filteredFields);

      if (selectedField) {
        const updatedField = filteredFields.find(
          (f) => f.id === selectedField.id,
        );
        if (updatedField) {
          setSelectedField(updatedField);
        } else {
          // Selected field was filtered out
          setSelectedField(null);
          setView("list");
        }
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
      let slots = await getSlotsForField(date.format("YYYY-MM-DD"), field.id);

      // If no slots available, generate them
      if (!slots || slots.length === 0) {
        message.info("Generating slots for this field...");
        try {
          await generateSlotsForField(field.id, date.format("YYYY-MM-DD"));
          // Fetch slots again after generation
          slots = await getSlotsForField(date.format("YYYY-MM-DD"), field.id);
          if (slots && slots.length > 0) {
            message.success("Slots generated successfully!");
          } else {
            message.warning("No slots could be generated for this date.");
          }
        } catch (genErr: any) {
          console.error("Generation error:", genErr);
          message.error(
            genErr.response?.data?.message || "Failed to generate slots",
          );
          slots = [];
        }
      }

      setSelectedFieldSlots(slots || []);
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
        let slots = await getSlotsForField(
          date.format("YYYY-MM-DD"),
          selectedField.id,
        );

        // If no more slots available, generate them
        if (!slots || slots.length === 0) {
          try {
            await generateSlotsForField(
              selectedField.id,
              date.format("YYYY-MM-DD"),
            );
            slots = await getSlotsForField(
              date.format("YYYY-MM-DD"),
              selectedField.id,
            );
          } catch (genErr: any) {
            console.error("Failed to generate slots after booking:", genErr);
          }
        }

        setSelectedFieldSlots(slots || []);
        setFetchingSlots(false);
      }
    } catch (err: any) {
      message.error(err.response?.data?.message || "Failed to book slot");
    }
  };

  if (!user) return null;

  // ---------- Slots View ----------
  if (view === "slots" && selectedField) {
    const now = new Date();
    const selectedDateOnly = date.startOf("day");

    // Filter slots: only show available (unbooked, not missed) and not in the past
    const availableSlots = selectedFieldSlots.filter((slot) => {
      if (slot.isBooked || slot.isMissed) return false;

      const slotTime = new Date(slot.startTime);
      // If it's today, only show future slots
      if (selectedDateOnly.isSame(dayjs(now), "day")) {
        return slotTime > now;
      }
      // For future dates, show all available slots
      return true;
    });

    const normalizedSlots = availableSlots.map((slot) => ({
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

        {normalizedSlots.length === 0 && !fetchingSlots && (
          <div className="text-center text-gray-400 mt-8">
            <p>No available slots for this date.</p>
            <p className="text-sm">
              All slots are either booked, missed, or in the past.
            </p>
          </div>
        )}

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
            <Spin description="Loading slots..." />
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
      <h2>
        {isAdmin
          ? "Fields Booking Status"
          : isOwner
            ? "Your Fields"
            : "Available Fields"}
      </h2>
      <Link to="/dashboard" className="text-blue-500 m-4 block">
        ← Back to Dashboard
      </Link>
      <DatePicker
        value={date}
        onChange={(value) => setDate(value || dayjs())}
        style={{ marginBottom: 16 }}
      />

      {/* Daily graph */}
      <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm mb-6">
        <h3 className="mb-4 font-medium">
          Daily Booking Analytics (last 7 days)
        </h3>
        <div className="w-full h-[300px] flex items-center justify-center">
          {chartLoading ? (
            <Spin />
          ) : graphData.length > 0 ? (
            isAdmin ? (
              <LineChart width={900} height={280} data={graphData}>
                <XAxis dataKey="day" tickFormatter={(v) => v.slice(5)} />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="booked"
                  stroke="#52c41a"
                  strokeWidth={3}
                  name="Booked"
                />
                <Line
                  type="monotone"
                  dataKey="missed"
                  stroke="#ff4d4f"
                  strokeWidth={3}
                  name="Missed"
                />
                <Line
                  type="monotone"
                  dataKey="available"
                  stroke="#1890ff"
                  strokeWidth={3}
                  name="Available"
                />
              </LineChart>
            ) : (
              <BarChart
                width={900}
                height={280}
                data={graphData}
                barCategoryGap={12}
              >
                <XAxis dataKey="day" tickFormatter={(v) => v.slice(5)} />
                <YAxis />
                <Tooltip />
                <Legend verticalAlign="top" align="right" />
                <Bar
                  dataKey="booked"
                  fill="#52c41a"
                  name="Booked"
                  barSize={18}
                />
                <Bar
                  dataKey="missed"
                  fill="#ff4d4f"
                  name="Missed"
                  barSize={18}
                />
                <Bar
                  dataKey="available"
                  fill="#1890ff"
                  name="Available"
                  barSize={18}
                />
              </BarChart>
            )
          ) : (
            <div className="text-center text-gray-400">No chart data</div>
          )}
        </div>
      </div>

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
