import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { extractErrorMessage, predictionApi } from "../services/api";

const INITIAL_FORM = {
  age: "",
  sex: "M",
  chest_pain_type: "ATA",
  resting_bp: "",
  cholesterol: "",
  fasting_bs: 0,
  resting_ecg: "Normal",
  max_hr: "",
  exercise_angina: "N",
  oldpeak: "",
  st_slope: "Up",
};

const FIELD_DEFINITIONS = [
  {
    name: "age",
    label: "Age (Years)",
    inputMode: "numeric",
    min: 18,
    max: 120,
    placeholder: "e.g. 52",
    help: "Type age between 18 and 120 years",
  },
  {
    name: "sex",
    label: "Sex",
    help: "Biological sex recorded for screening",
    options: [
      { value: "M", label: "Male (M)" },
      { value: "F", label: "Female (F)" },
    ],
  },
  {
    name: "chest_pain_type",
    label: "Chest Pain Type",
    help: "Chest pain classification",
    options: [
      { value: "ASY", label: "Asymptomatic (ASY)" },
      { value: "ATA", label: "Atypical Angina (ATA)" },
      { value: "NAP", label: "Non-Anginal Pain (NAP)" },
      { value: "TA", label: "Typical Angina (TA)" },
    ],
  },
  {
    name: "resting_bp",
    label: "Resting Blood Pressure (mmHg)",
    inputMode: "decimal",
    allowDecimal: true,
    min: 40,
    max: 300,
    placeholder: "e.g. 120",
    help: "Type resting systolic pressure (40–300)",
  },
  {
    name: "cholesterol",
    label: "Serum Cholesterol (mg/dl)",
    inputMode: "decimal",
    allowDecimal: true,
    min: 0,
    max: 800,
    placeholder: "e.g. 195",
    help: "Type total cholesterol level (0–800)",
  },
  {
    name: "fasting_bs",
    label: "Fasting Blood Sugar > 120 mg/dl",
    numeric: true,
    help: "Whether fasting sugar exceeds 120 mg/dl",
    options: [
      { value: 0, label: "No (0)" },
      { value: 1, label: "Yes (1)" },
    ],
  },
  {
    name: "max_hr",
    label: "Maximum Heart Rate (BPM)",
    inputMode: "numeric",
    min: 40,
    max: 250,
    placeholder: "e.g. 155",
    help: "Type maximum achieved heart rate (40–250)",
  },
  {
    name: "resting_ecg",
    label: "Resting ECG Result",
    help: "Resting electrocardiogram finding",
    options: [
      { value: "Normal", label: "Normal" },
      { value: "ST", label: "ST-T Wave Abnormality (ST)" },
      { value: "LVH", label: "Left Ventricular Hypertrophy (LVH)" },
    ],
  },
  {
    name: "exercise_angina",
    label: "Exercise-Induced Angina",
    help: "Chest pain triggered during exercise",
    options: [
      { value: "N", label: "No (N)" },
      { value: "Y", label: "Yes (Y)" },
    ],
  },
  {
    name: "oldpeak",
    label: "ST Depression (Oldpeak)",
    inputMode: "decimal",
    allowDecimal: true,
    allowNegative: true,
    min: -5,
    max: 10,
    placeholder: "e.g. 0.4",
    help: "Type ST depression relative to rest (-5 to 10)",
  },
  {
    name: "st_slope",
    label: "Peak Exercise ST Slope",
    help: "Slope of the peak exercise ST segment",
    options: [
      { value: "Up", label: "Upsloping (Up)" },
      { value: "Flat", label: "Flat" },
      { value: "Down", label: "Downsloping (Down)" },
    ],
  },
];

function filterNumericTyping(raw, { allowDecimal = false, allowNegative = false } = {}) {
  let out = "";
  let hasDot = false;
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (ch >= "0" && ch <= "9") {
      out += ch;
    } else if (allowDecimal && ch === "." && !hasDot) {
      hasDot = true;
      out += ch;
    } else if (allowNegative && ch === "-" && out.length === 0) {
      out += ch;
    }
  }
  return out;
}

export default function PredictPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    for (const field of FIELD_DEFINITIONS) {
      if (field.options) continue;
      const raw = String(form[field.name] ?? "").trim();
      if (!raw || raw === "-" || raw === "." || raw === "-.") {
        setError(`Please type a valid value for ${field.label}.`);
        return;
      }
      const num = Number(raw);
      if (!Number.isFinite(num)) {
        setError(`Please type a valid number for ${field.label}.`);
        return;
      }
      if (!field.allowDecimal && !Number.isInteger(num)) {
        setError(`${field.label} must be a whole number.`);
        return;
      }
      if (num < field.min || num > field.max) {
        setError(`${field.label} must be between ${field.min} and ${field.max}.`);
        return;
      }
    }

    setSubmitting(true);
    try {
      const payload = {
        ...form,
        age: Number(form.age),
        resting_bp: Number(form.resting_bp),
        cholesterol: Number(form.cholesterol),
        fasting_bs: Number(form.fasting_bs),
        max_hr: Number(form.max_hr),
        oldpeak: Number(form.oldpeak),
      };
      const record = await predictionApi.runPrediction(payload);
      navigate(`/result/${record.prediction_id}`, { state: { prediction: record } });
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to process prediction."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white border border-sky-200 rounded-lg p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sky-200 pb-4">
        <div>
          <h1 className="text-xl font-bold text-[#722F37]">Heart Disease Prediction</h1>
        </div>

        <div className="flex gap-2 text-xs">
          <button
            type="button"
            onClick={() => setForm({ age: "28", sex: "F", chest_pain_type: "ATA", resting_bp: "115", cholesterol: "185", fasting_bs: 0, resting_ecg: "Normal", max_hr: "175", exercise_angina: "N", oldpeak: "0.0", st_slope: "Up" })}
            className="px-3 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50 text-[#15803D] font-medium hover:bg-emerald-100 cursor-pointer"
          >
            Fill Low-Risk Sample
          </button>
          <button
            type="button"
            onClick={() => setForm({ age: "62", sex: "M", chest_pain_type: "ASY", resting_bp: "160", cholesterol: "310", fasting_bs: 1, resting_ecg: "ST", max_hr: "108", exercise_angina: "Y", oldpeak: "2.4", st_slope: "Flat" })}
            className="px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-[#722F37] font-medium hover:bg-rose-100 cursor-pointer"
          >
            Fill Elevated-Risk Sample
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-[#722F37] text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {FIELD_DEFINITIONS.map((field) => (
          <div key={field.name} className="space-y-1">
            <label htmlFor={`pred-${field.name}`} className="block text-xs font-medium text-slate-700">
              {field.label}
            </label>
            {field.options ? (
              <select
                id={`pred-${field.name}`}
                value={form[field.name]}
                onChange={(e) =>
                  setForm({
                    ...form,
                    [field.name]: field.numeric ? Number(e.target.value) : e.target.value,
                  })
                }
                className="w-full rounded-lg border border-sky-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-[#722F37]"
              >
                {field.options.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            ) : (
              <input
                id={`pred-${field.name}`}
                type="text"
                inputMode={field.inputMode || "numeric"}
                autoComplete="off"
                required
                placeholder={field.placeholder}
                value={form[field.name]}
                onChange={(e) =>
                  setForm({
                    ...form,
                    [field.name]: filterNumericTyping(e.target.value, {
                      allowDecimal: field.allowDecimal,
                      allowNegative: field.allowNegative,
                    }),
                  })
                }
                className="w-full rounded-lg border border-sky-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-[#722F37]"
              />
            )}
            <p className="text-[11px] text-slate-500">{field.help}</p>
          </div>
        ))}

        <div className="sm:col-span-2 lg:col-span-3 pt-2 flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2.5 rounded-lg bg-[#15803D] text-white font-medium text-sm hover:bg-[#166534] disabled:opacity-60 cursor-pointer"
          >
            {submitting ? "Processing..." : "Submit Prediction"}
          </button>
        </div>
      </form>
    </div>
  );
}
