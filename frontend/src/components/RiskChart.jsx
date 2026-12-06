import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export default function RiskChart({ predictions = [] }) {
  if (!predictions.length) return null;

  const data = [...predictions]
    .slice(0, 8)
    .reverse()
    .map((p, idx) => ({
      date: new Date(p.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" }) || `#${idx + 1}`,
      RestingBP: p.input_features?.resting_bp ?? 0,
      MaxHR: p.input_features?.max_hr ?? 0,
      Cholesterol: p.input_features?.cholesterol ?? 0,
    }));

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
          <CartesianGrid stroke="#d6e6f7" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="date" stroke="#475569" fontSize={12} />
          <YAxis stroke="#475569" fontSize={12} />
          <Tooltip
            contentStyle={{
              backgroundColor: "#ffffff",
              borderColor: "#bfdbfe",
              borderRadius: "8px",
              color: "#0f172a",
              fontSize: "12px",
            }}
          />
          <Legend wrapperStyle={{ fontSize: "12px" }} />
          <Bar dataKey="RestingBP" name="Resting BP (mmHg)" fill="#38BDF8" radius={[3, 3, 0, 0]} />
          <Bar dataKey="MaxHR" name="Max HR (BPM)" fill="#722F37" radius={[3, 3, 0, 0]} />
          <Bar dataKey="Cholesterol" name="Cholesterol (mg/dl)" fill="#15803D" radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
