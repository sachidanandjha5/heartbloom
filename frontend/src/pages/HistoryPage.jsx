import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { extractErrorMessage, predictionApi } from "../services/api";

export default function HistoryPage() {
  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    predictionApi
      .list()
      .then(setPredictions)
      .catch((err) => setError(extractErrorMessage(err, "Could not load prediction history.")))
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (id) => {
    setError("");
    try {
      await predictionApi.remove(id);
      setPredictions((prev) => prev.filter((p) => p.prediction_id !== id));
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to delete prediction."));
    }
  };

  return (
    <div className="bg-white border border-sky-200 rounded-lg overflow-hidden">
      <div className="px-5 py-4 border-b border-sky-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-[#722F37]">Prediction History</h1>
          <p className="text-xs text-slate-500">Saved heart risk assessments associated with your account</p>
        </div>
        <Link to="/predict" className="px-4 py-2 rounded-lg bg-[#15803D] text-white text-sm font-medium hover:bg-[#166534]">
          New Prediction
        </Link>
      </div>

      {error && (
        <div className="m-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-[#722F37] text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="p-6 text-sm text-slate-500">Loading records...</div>
      ) : predictions.length === 0 ? (
        <div className="p-8 text-center text-sm text-slate-500">
          No predictions saved yet.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#EBF4FF] text-xs text-slate-700 border-b border-sky-200">
              <tr>
                <th className="px-5 py-3 font-medium">Date &amp; Time</th>
                <th className="px-5 py-3 font-medium">Age / Sex</th>
                <th className="px-5 py-3 font-medium">Resting BP</th>
                <th className="px-5 py-3 font-medium">Cholesterol</th>
                <th className="px-5 py-3 font-medium">Max HR</th>
                <th className="px-5 py-3 font-medium">Risk Assessment</th>
                <th className="px-5 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-100">
              {predictions.map((item) => {
                const f = item.input_features || {};
                const isElevated = item.prediction_result === 1;
                return (
                  <tr key={item.prediction_id} className="hover:bg-sky-50/50">
                    <td className="px-5 py-3 text-slate-600 whitespace-nowrap">
                      {new Date(item.created_at).toLocaleString()}
                    </td>
                    <td className="px-5 py-3 text-slate-800">{f.age} ({f.sex})</td>
                    <td className="px-5 py-3 text-slate-800">{f.resting_bp} mmHg</td>
                    <td className="px-5 py-3 text-slate-800">{f.cholesterol} mg/dl</td>
                    <td className="px-5 py-3 text-slate-800">{f.max_hr} BPM</td>
                    <td className={`px-5 py-3 font-medium ${isElevated ? "text-[#722F37]" : "text-[#15803D]"}`}>
                      {item.risk_category}
                    </td>
                    <td className="px-5 py-3 text-right whitespace-nowrap space-x-3">
                      <Link to={`/result/${item.prediction_id}`} className="text-[#15803D] font-medium hover:underline">
                        View
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.prediction_id)}
                        className="text-[#722F37] font-medium hover:underline cursor-pointer"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
