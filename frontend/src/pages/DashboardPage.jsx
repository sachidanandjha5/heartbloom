import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { extractErrorMessage, predictionApi } from "../services/api";
import RiskChart from "../components/RiskChart";

export default function DashboardPage() {
  const { user } = useAuth();
  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    predictionApi
      .list()
      .then(setPredictions)
      .catch((err) => setError(extractErrorMessage(err, "Could not load predictions.")))
      .finally(() => setLoading(false));
  }, []);

  const latest = predictions[0] || null;
  const bmi =
    user?.height_cm && user?.weight_kg
      ? (user.weight_kg / (user.height_cm / 100) ** 2).toFixed(1)
      : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#722F37]">{user?.full_name}&rsquo;s Dashboard</h1>
          <p className="text-sm text-slate-600">
            Private personal space · Account #{user?.user_id} ({user?.email})
          </p>
        </div>

        <Link
          to="/predict"
          className="px-4 py-2 rounded-lg bg-[#15803D] text-white text-sm font-medium hover:bg-[#166534]"
        >
          New Prediction
        </Link>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-[#722F37] text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="bg-white border border-sky-200 rounded-lg p-6 text-sm text-slate-500">
          Loading dashboard...
        </div>
      ) : predictions.length === 0 ? (
        <div className="bg-white border border-sky-200 rounded-lg p-6 space-y-3">
          <h2 className="font-semibold text-[#722F37]">No predictions recorded yet</h2>
          <p className="text-sm text-slate-600">
            Submit your health measurements using the prediction form to receive a risk assessment and begin tracking your history.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link to="/predict" className="px-4 py-2 rounded-lg bg-[#15803D] text-white text-sm font-medium hover:bg-[#166534]">
              Start First Prediction
            </Link>
            <Link to="/profile" className="px-4 py-2 rounded-lg border border-sky-300 bg-sky-50 text-[#722F37] text-sm font-medium hover:bg-sky-100">
              Complete Profile
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="bg-white border border-sky-200 rounded-lg grid sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-sky-100">
            <div className="p-5">
              <div className="text-xs text-slate-500">Latest Prediction</div>
              <div className={`text-lg font-semibold mt-1 ${latest.prediction_result === 1 ? "text-[#722F37]" : "text-[#15803D]"}`}>
                {latest.risk_category}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {new Date(latest.created_at).toLocaleString()}
              </div>
            </div>

            <div className="p-5">
              <div className="text-xs text-slate-500">Total Saved Predictions</div>
              <div className="text-2xl font-bold text-slate-900 mt-1">{predictions.length}</div>
              <Link to="/history" className="text-xs text-[#722F37] font-medium hover:underline mt-1 inline-block">
                View full history
              </Link>
            </div>

            <div className="p-5 bg-sky-50/40">
              <div className="text-xs text-slate-500">Personal Info</div>
              <div className="text-sm text-slate-800 mt-1 space-y-0.5">
                <div>Age: {user?.age ? `${user.age} yrs` : "Not specified"}</div>
                <div>BMI: {bmi ? `${bmi} kg/m²` : "Not calculated"}</div>
              </div>
            </div>
          </div>

          <section className="bg-white border border-sky-200 rounded-lg p-5 space-y-4">
            <div>
              <h2 className="font-semibold text-[#722F37]">Recorded Measurements Trend</h2>
              <p className="text-xs text-slate-500">Resting BP, Max Heart Rate, and Cholesterol from your recent assessments</p>
            </div>
            <RiskChart predictions={predictions} />
          </section>

          <section className="bg-white border border-sky-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-sky-200 flex items-center justify-between">
              <h2 className="font-semibold text-[#722F37]">Recent Assessments</h2>
              <Link to="/history" className="text-xs text-[#15803D] font-medium hover:underline">
                View all
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#EBF4FF] text-xs text-slate-700 border-b border-sky-200">
                  <tr>
                    <th className="px-5 py-3 font-medium">Date</th>
                    <th className="px-5 py-3 font-medium">BP / Cholesterol / MaxHR</th>
                    <th className="px-5 py-3 font-medium">Result</th>
                    <th className="px-5 py-3 font-medium text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sky-100">
                  {predictions.slice(0, 5).map((item) => (
                    <tr key={item.prediction_id} className="hover:bg-sky-50/50">
                      <td className="px-5 py-3 text-slate-600 whitespace-nowrap">
                        {new Date(item.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-3 text-slate-800">
                        {item.input_features?.resting_bp} mmHg / {item.input_features?.cholesterol} mg/dl / {item.input_features?.max_hr} BPM
                      </td>
                      <td className={`px-5 py-3 font-medium ${item.prediction_result === 1 ? "text-[#722F37]" : "text-[#15803D]"}`}>
                        {item.risk_category}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Link to={`/result/${item.prediction_id}`} className="text-[#722F37] font-medium hover:underline">
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
