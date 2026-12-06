import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { extractErrorMessage, predictionApi } from "../services/api";

export default function ResultPage() {
  const { id } = useParams();
  const { state } = useLocation();
  const [record, setRecord] = useState(state?.prediction || null);
  const [loading, setLoading] = useState(!state?.prediction);
  const [error, setError] = useState("");

  useEffect(() => {
    if (record) return;
    predictionApi
      .getById(id)
      .then(setRecord)
      .catch((err) => setError(extractErrorMessage(err, "Prediction record not found.")))
      .finally(() => setLoading(false));
  }, [id, record]);

  if (loading) return <div className="p-6 text-sm text-slate-500">Loading prediction result...</div>;
  if (error || !record) {
    return (
      <div className="bg-rose-50 border border-rose-200 rounded-lg p-5 text-[#722F37] text-sm space-y-2">
        <p>{error || "Prediction record unavailable."}</p>
        <Link to="/history" className="text-[#15803D] font-medium hover:underline inline-block">
          Return to Prediction History
        </Link>
      </div>
    );
  }

  const isElevated = record.prediction_result === 1;
  const f = record.input_features || {};
  const displayCategory = (record.risk_category || (isElevated ? "Elevated Risk Indicator" : "Lower Risk Indicator"))
    .replace(/\s*\(Class [01]\)/gi, "");

  const summaryRows = [
    ["Age", `${f.age} years`],
    ["Sex", f.sex],
    ["Chest Pain Type", f.chest_pain_type],
    ["Resting Blood Pressure", `${f.resting_bp} mmHg`],
    ["Serum Cholesterol", `${f.cholesterol} mg/dl`],
    ["Fasting Blood Sugar > 120 mg/dl", f.fasting_bs === 1 ? "Yes (1)" : "No (0)"],
    ["Maximum Heart Rate", `${f.max_hr} BPM`],
    ["Resting ECG", f.resting_ecg],
    ["Exercise-Induced Angina", f.exercise_angina],
    ["ST Depression (Oldpeak)", f.oldpeak],
    ["ST Slope", f.st_slope],
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <Link to="/predict" className="text-[#722F37] font-medium hover:underline">
          &larr; New Prediction
        </Link>
        <Link to="/history" className="text-[#15803D] font-medium hover:underline">
          View Prediction History
        </Link>
      </div>

      <section className={`rounded-lg border p-6 space-y-2 ${isElevated ? "bg-rose-50 border-rose-200" : "bg-emerald-50 border-emerald-200"}`}>
        <div className="text-xs text-slate-600">
          Record #{record.prediction_id} · {new Date(record.created_at).toLocaleString()}
        </div>
        <h1 className={`text-2xl font-bold ${isElevated ? "text-[#722F37]" : "text-[#15803D]"}`}>
          {displayCategory}
        </h1>
        <p className="text-sm text-slate-700">
          {isElevated
            ? "Based on your submitted health measurements, the screening indicates elevated heart risk patterns. Please consider consulting a qualified healthcare professional."
            : "Based on your submitted health measurements, the screening indicates lower heart risk patterns. Continue regular checkups and healthy habits."}
        </p>
      </section>

      <section className="bg-white border border-sky-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-sky-200 bg-[#EBF4FF] font-semibold text-sm text-[#722F37]">
          Submitted Measurements
        </div>
        <table className="w-full text-sm">
          <tbody className="divide-y divide-sky-100">
            {summaryRows.map(([label, val]) => (
              <tr key={label}>
                <td className="px-5 py-2.5 text-slate-600 w-1/2">{label}</td>
                <td className="px-5 py-2.5 font-medium text-slate-900">{val}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
