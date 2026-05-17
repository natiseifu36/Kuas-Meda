// frontend/src/components/ui/DashboardCard.tsx
import React from "react";
import { useNavigate } from "react-router-dom";
import { Card, Typography } from "antd";

const { Text, Link } = Typography;

interface Stat {
  label: string;
  value: number;
}

interface DashboardCardProps {
  title: string;
  stats: Stat[];
  link: string;
  darkMode?: boolean;
}

const DashboardCard: React.FC<DashboardCardProps> = ({
  title,
  stats,
  link,
}) => {
  const navigate = useNavigate();

  const getStatColor = (label: string): string => {
    const l = label.toLowerCase();
    if (
      l.includes("approved") ||
      l.includes("booked") ||
      l.includes("resolved")
    )
      return "#389e0d"; // green
    if (
      l.includes("pending") ||
      l.includes("unbooked") ||
      l.includes("in progress")
    )
      return "#d48806"; // orange
    if (l.includes("rejected") || l.includes("missed")) return "#cf1322"; // red
    return "rgba(0, 0, 0, 0.88)"; // default black
  };

  return (
    <div
      onClick={() => navigate(link)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" && navigate(link)}
      style={{ cursor: "pointer", height: "100%" }}
    >
      <Card
        hoverable
        title={
          <span className="text-[18px] font-semibold text-slate-900 dark:text-slate-100">
            {title}
          </span>
        }
        style={{ height: "100%" }}
        styles={{ body: { padding: "16px 24px" } }}
        extra={
          <Link
            className="text-[13px]"
            onClick={(e) => {
              e.stopPropagation(); // prevent double navigation
              navigate(link);
            }}
          >
            View Details →
          </Link>
        }
      >
        <div
          style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}
        >
          {stats.map((stat, idx) => (
            <div
              key={idx}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                padding: 8,
                borderRadius: 8,
              }}
              className="bg-slate-100/60 dark:bg-slate-800/60"
            >
              <Text
                style={{
                  fontSize: 12,
                  marginBottom: 4,
                }}
                className="text-slate-700/70 dark:text-slate-300/70"
              >
                {stat.label}
              </Text>
              <span
                style={{
                  fontSize: 22,
                  fontWeight: 700,
                  color: getStatColor(stat.label),
                }}
              >
                {typeof stat.value === "number"
                  ? stat.value
                  : Number(stat.value) || 0}
              </span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};

export default DashboardCard;
