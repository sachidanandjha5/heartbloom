export default function DisclaimerBanner({ compact = false }) {
  return (
    <div className={`rounded-lg border border-sky-200 bg-sky-50 text-slate-700 ${compact ? "px-3.5 py-2.5 text-xs" : "p-4 text-sm"}`}>
      <strong className="text-[#722F37]">Disclaimer:</strong> This application provides predictions based on a machine learning model trained on a dataset. It is not a medical diagnostic tool and cannot confirm or rule out heart disease. Always consult a qualified healthcare professional for medical advice.
    </div>
  );
}
