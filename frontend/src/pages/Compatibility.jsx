import { useState } from "react";
import Button from "../components/ui/Button";
import Alert from "../components/ui/Alert";
import { checkCompatibility } from "../api/bloodBank";

const BLOOD_GROUPS = ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"];

export default function Compatibility() {
  const [recipientGroup, setRecipientGroup] = useState("A+");
  const [componentType, setComponentType] = useState("PRBC");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleCheck(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await checkCompatibility({
        recipient_blood_group: recipientGroup,
        component_type: componentType,
      });
      setResult(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
          Compatibility Checker
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Cross-match reference engine for Red Blood Cells (ABO/Rh) &amp; Reverse Plasma (FFP)
        </p>
      </div>

      <Alert>{error}</Alert>

      <form
        onSubmit={handleCheck}
        className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:grid-cols-3"
      >
        <div>
          <label className="text-xs font-semibold uppercase text-slate-500">
            Patient Recipient Blood Group
          </label>
          <select
            value={recipientGroup}
            onChange={(e) => setRecipientGroup(e.target.value)}
            className="mt-1.5 min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm font-semibold"
          >
            {BLOOD_GROUPS.map((bg) => (
              <option key={bg} value={bg}>{bg}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs font-semibold uppercase text-slate-500">
            Required Component
          </label>
          <select
            value={componentType}
            onChange={(e) => setComponentType(e.target.value)}
            className="mt-1.5 min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm font-semibold"
          >
            <option value="PRBC">Packed Red Blood Cells (PRBC)</option>
            <option value="Whole Blood">Whole Blood</option>
            <option value="FFP">Fresh Frozen Plasma (FFP - Reverse)</option>
          </select>
        </div>

        <div className="flex items-end">
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Checking..." : "Run Compatibility Check"}
          </Button>
        </div>
      </form>

      {result && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
            <p className="text-xs font-semibold uppercase text-emerald-700">
              {result.protocol}
            </p>
            <h2 className="mt-1 text-lg font-bold text-slate-900">
              Compatible Donor Types for Recipient {result.recipientGroup} ({result.componentType})
            </h2>
            <p className="mt-1 text-sm text-emerald-800">
              Total immediately available in vault: <strong>{result.totalAvailableUnits} units</strong>
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <h3 className="text-sm font-bold text-emerald-700">
                Permitted Donor Units
              </h3>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {result.stockByPermittedGroup.map((g) => (
                  <div
                    key={g.blood_group}
                    className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/60 px-3 py-2"
                  >
                    <span className="font-bold text-slate-900">{g.blood_group}</span>
                    <span className="text-xs font-semibold text-emerald-700">
                      {g.units} units
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <h3 className="text-sm font-bold text-red-700">
                Contraindicated Donor Types
              </h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {result.contraindicatedDonors.length === 0 ? (
                  <p className="text-sm text-slate-500">None — Universal recipient for this protocol.</p>
                ) : (
                  result.contraindicatedDonors.map((bg) => (
                    <span
                      key={bg}
                      className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700"
                    >
                      {bg} Incompatible
                    </span>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
