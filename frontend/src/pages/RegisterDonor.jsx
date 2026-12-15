import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";
import Alert from "../components/ui/Alert";
import { registerDonor } from "../api/bloodBank";

const BLOOD_GROUPS = ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"];

export default function RegisterDonor() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    full_name: "",
    phone: "",
    email: "",
    dob: "1998-05-14",
    biological_sex: "Female",
    blood_group: "O+",
    address: "",
    weight_kg: "60",
    hemoglobin: "13.5",
    systolic_bp: "120",
    diastolic_bp: "80",
    last_donation_date: "",
  });
  const [error, setError] = useState("");
  const [screeningResult, setScreeningResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setScreeningResult(null);
    setSubmitting(true);
    try {
      const res = await registerDonor({
        ...form,
        weight_kg: Number(form.weight_kg),
        hemoglobin: Number(form.hemoglobin),
        systolic_bp: Number(form.systolic_bp),
        diastolic_bp: Number(form.diastolic_bp),
        last_donation_date: form.last_donation_date || null,
      });
      setScreeningResult(res);
      if (res.screening?.eligible) {
        setTimeout(() => navigate("/donors"), 1000);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
          Register Donor
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          WHO pre-donation vitals screening &amp; 90-day cooldown check
        </p>
      </div>

      <Alert>{error}</Alert>
      {screeningResult && (
        <div
          className={`rounded-xl border p-4 text-sm ${
            screeningResult.screening?.eligible
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-amber-200 bg-amber-50 text-amber-900"
          }`}
        >
          <p className="font-bold">{screeningResult.message}</p>
          {screeningResult.screening?.reasons?.length > 0 && (
            <ul className="mt-1 list-disc pl-5 text-xs">
              {screeningResult.screening.reasons.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">
            1. Personal Demographics
          </h2>
          <Input
            id="full_name"
            label="Full Name"
            placeholder="Eleanor Vance"
            value={form.full_name}
            onChange={(e) => setForm({ ...form, full_name: e.target.value })}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              id="phone"
              label="Primary Phone"
              placeholder="9841001122"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
            <Input
              id="email"
              type="email"
              label="Email Address"
              placeholder="donor@clinical.org"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              id="dob"
              type="date"
              label="Date of Birth"
              value={form.dob}
              onChange={(e) => setForm({ ...form, dob: e.target.value })}
            />
            <div>
              <label className="text-sm font-medium text-slate-700">Biological Sex</label>
              <select
                value={form.biological_sex}
                onChange={(e) => setForm({ ...form, biological_sex: e.target.value })}
                className="mt-1.5 min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm"
              >
                <option value="Female">Female</option>
                <option value="Male">Male</option>
              </select>
            </div>
          </div>
          <Input
            id="address"
            label="Street Address"
            placeholder="Patan, Lalitpur"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
          />
        </div>

        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">
            2. Clinical &amp; Medical Baseline (WHO Rules)
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-sm font-medium text-slate-700">Blood Group</label>
              <select
                value={form.blood_group}
                onChange={(e) => setForm({ ...form, blood_group: e.target.value })}
                className="mt-1.5 min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm font-semibold"
              >
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>{bg}</option>
                ))}
              </select>
            </div>
            <Input
              id="last_donation_date"
              type="date"
              label="Last Donation Date (90d check)"
              value={form.last_donation_date}
              onChange={(e) => setForm({ ...form, last_donation_date: e.target.value })}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              id="hemoglobin"
              type="number"
              step="0.1"
              label="Hb Level (g/dL — min 12.5/13.0)"
              value={form.hemoglobin}
              onChange={(e) => setForm({ ...form, hemoglobin: e.target.value })}
            />
            <Input
              id="weight_kg"
              type="number"
              step="0.5"
              label="Body Weight (kg — min 50)"
              value={form.weight_kg}
              onChange={(e) => setForm({ ...form, weight_kg: e.target.value })}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              id="systolic_bp"
              type="number"
              label="Systolic BP (100–140 mmHg)"
              value={form.systolic_bp}
              onChange={(e) => setForm({ ...form, systolic_bp: e.target.value })}
            />
            <Input
              id="diastolic_bp"
              type="number"
              label="Diastolic BP (60–90 mmHg)"
              value={form.diastolic_bp}
              onChange={(e) => setForm({ ...form, diastolic_bp: e.target.value })}
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="outline" onClick={() => navigate("/donors")}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Screening..." : "Complete Registration & Intake →"}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
