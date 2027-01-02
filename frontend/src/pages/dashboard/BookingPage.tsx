// frontend/src/pages/dashboard/BookingPage.tsx
import React, { useEffect, useState } from "react";
import { Table, Button, DatePicker, message, Spin, Select, Input } from "antd";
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
import { Link, useParams } from "react-router-dom";

const BookingPage: React.FC = () => {
  const { fieldSlug } = useParams<{ fieldSlug?: string }>();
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
  const [slotStatusFilter, setSlotStatusFilter] = useState("all");
  const [fieldSearch, setFieldSearch] = useState("");

  useEffect(() => {
    if (user) fetchFields(date);
  }, [date, user, fieldSlug]);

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
              d.format("YYYY-MM-DD"), fieldSlug,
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
  }, [date, user, isOwner, fieldSlug]);

  // ---------- Fetch Fields ----------
  const fetchFields = async (selectedDate: Dayjs) => {
    try {
      setLoading(true);
      let data = await getFieldsWithBookingStatus(
        selectedDate.format("YYYY-MM-DD"), fieldSlug,
      );

      if (!Array.isArray(data)) data = [];

      // Filter by owner if needed
      if (isOwner && user) {
        data = data.filter((field) => field.owner?.id === user.id);
      }

      // Admin/owner dashboard: show ALL fields with booking stats.
      // Do not hide fields when all slots are booked or missed.
      setFieldsWithStatus(data);

      if (selectedField) {
        const updatedField = data.find((f) => f.id === selectedField.id);
        if (updatedField) {
          setSelectedField(updatedField);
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

  // ---------- Fetch slots for a field and date ----------
  const fetchSlotsForField = async (fieldId: string, selectedDate: Dayjs) => {
    setFetchingSlots(true);
    try {
      let slots = await getSlotsForField(selectedDate.format("YYYY-MM-DD"), fieldId);
      if (!slots || slots.length === 0) {
        message.info("Generating slots for this field...");
        try {
          await generateSlotsForField(fieldId, selectedDate.format("YYYY-MM-DD"));
          slots = await getSlotsForField(selectedDate.format("YYYY-MM-DD"), fieldId);
          if (slots && slots.length > 0) message.success("Slots generated successfully!");
          else message.warning("No slots could be generated for this date.");
        } catch (genErr: any) {
          message.error(genErr.response?.data?.message || "Failed to generate slots.");
          slots = [];
        }
      }
      setSelectedFieldSlots(slots || []);
    } catch (err: any) {
      setSelectedFieldSlots([]);
      message.error(err.response?.data?.message || "Failed to fetch slots.");
    } finally {
      setFetchingSlots(false);
    }
  };

  // ---------- Select Field ----------
  const handleFieldSelect = async (fieldId: string) => {
    const field = fieldsWithStatus.find((f) => f.id === fieldId) || null;
    setSelectedField(field);
    setView("slots");
    setSlotStatusFilter("all");
    if (!field) {
      setSelectedFieldSlots([]);
      message.warning("Selected field not found.");
      return;
    }
    await fetchSlotsForField(field.id, date);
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
    const normalizedSlots = selectedFieldSlots.map((slot) => {
      const now = dayjs();
      const inProgress = dayjs(slot.startTime).isBefore(now) && dayjs(slot.endTime).isAfter(now);
      return {
        ...slot,
        // Preserve the backend's configured slot end time; slot durations are owner-defined.
        userId: slot.isBooked ? "booked" : slot.isMissed ? "missed" : null,
        status: slot.isMissed ? "missed" : slot.isBooked ? "booked" : inProgress ? "in-progress" : "available",
      };
    });
    const filteredSlots = slotStatusFilter === "all"
      ? normalizedSlots
      : normalizedSlots.filter((slot) => slot.status === slotStatusFilter);

    return (
      <div style={{ position: "relative" }}>
        <Button onClick={handleBackToList} style={{ marginBottom: 16 }}>
          ← Back to Fields
        </Button>

        <h2>Slots for {date.format("YYYY-MM-DD")}</h2>

        <div className="mb-4 flex flex-wrap gap-3">
          <DatePicker
            value={date}
            onChange={(value) => {
              const nextDate = value || dayjs();
              setDate(nextDate);
              setSlotStatusFilter("all");
              void fetchSlotsForField(selectedField.id, nextDate);
            }}
          />
          <Select
            value={slotStatusFilter}
            onChange={setSlotStatusFilter}
            style={{ minWidth: 180 }}
            options={[
              { value: "all", label: "All slot statuses" },
              { value: "available", label: "Available" },
              { value: "booked", label: "Booked" },
              { value: "missed", label: "Missed" },
              { value: "in-progress", label: "In progress" },
            ]}
          />
        </div>

        <SlotGrid slots={filteredSlots} onBook={handleBook} />

        {normalizedSlots.length === 0 && !fetchingSlots && (
          <div className="text-center text-gray-400 mt-8">
            <p>No slots have been generated for this date.</p>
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
  const filteredFields = fieldsWithStatus.filter((field) =>
    `${field.field_name} ${field.field_location}`.toLowerCase().includes(fieldSearch.toLowerCase()),
  );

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
      <div className="mb-4 flex flex-wrap gap-3">
        <DatePicker
          value={date}
          onChange={(value) => setDate(value || dayjs())}
        />
        <Input.Search
          allowClear
          placeholder="Search field name or location"
          value={fieldSearch}
          onChange={(event) => setFieldSearch(event.target.value)}
          style={{ maxWidth: 320 }}
        />
      </div>

      {/* Daily graph */}
      <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm mb-6">
        <h3 className="mb-4 font-medium">
          Daily Booking Analytics (last 7 days)
        </h3>
        <div className="w-full h-75 flex items-center justify-center">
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
        dataSource={filteredFields}
        loading={loading}
        scroll={{ x: "max-content" }}
        pagination={{ pageSize: 10 }}
      />
    </div>
  );
};

export default BookingPage;
