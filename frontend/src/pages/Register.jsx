import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Alert from "../components/ui/Alert";
import Input from "../components/ui/Input";
import PasswordInput from "../components/ui/PasswordInput";
import Button from "../components/ui/Button";
import BrandLogo from "../assets/BrandLogo";
import { useAuth } from "../hooks/useAuth";
import { validateRegister } from "../utils/validators";

const BLOOD_GROUPS = ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"];

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    email: "",
    role: "lab_tech",
    blood_group: "",
    password: "",
    confirmPassword: "",
    acceptTerms: false,
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function handleChange(e) {
    const { name, type, checked, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError("");
    const nextErrors = validateRegister(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        role: form.role,
        blood_group: form.blood_group || null,
        password: form.password,
      });
      navigate("/login", { state: { registered: true } });
    } catch (error) {
      setServerError(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid min-h-[calc(100vh-4rem)] lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-brand-700 p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <BrandLogo className="h-9 w-9" />
          <span className="text-xl font-bold">LifePulse Clinical Network</span>
        </div>

        <div className="max-w-md">
          <h2 className="text-4xl font-extrabold leading-tight">
            Give Blood. Save Lives. All in One Place.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-red-100">
            Join hospitals, phlebotomists, lab technicians, and voluntary donors
            coordinating emergency cross-matches, real-time platelet stores, and
            clinical donations.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 text-xs">
          <div className="rounded-xl bg-white/10 p-3">Blood Donors</div>
          <div className="rounded-xl bg-white/10 p-3">Urgent Supply</div>
          <div className="rounded-xl bg-white/10 p-3">Unit Tracking</div>
        </div>
      </div>

      <div className="flex items-center justify-center bg-slate-50 px-4 py-10 sm:px-8">
        <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xs ring-1 ring-slate-200 sm:p-8">
          <h1 className="text-2xl font-bold text-slate-900">Create Account</h1>
          <p className="mt-1 text-sm text-slate-500">
            Start donating and managing blood units with LifePulse
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-4">
            <Alert>{serverError}</Alert>
            <Input
              id="name"
              name="name"
              label="Full Name"
              placeholder="Enter your full name"
              value={form.name}
              onChange={handleChange}
              error={errors.name}
            />
            <Input
              id="email"
              name="email"
              type="email"
              label="Email Address"
              placeholder="Enter your email address"
              value={form.email}
              onChange={handleChange}
              error={errors.email}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="role" className="text-sm font-medium text-slate-700">
                  Clinical Role
                </label>
                <select
                  id="role"
                  name="role"
                  value={form.role}
                  onChange={handleChange}
                  className="min-h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-brand-600"
                >
                  <option value="lab_tech">Lab Technician</option>
                  <option value="doctor">Emergency Doctor</option>
                  <option value="admin">Administrator</option>
                  <option value="donor">Voluntary Donor</option>
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="blood_group" className="text-sm font-medium text-slate-700">
                  Blood Group (Optional)
                </label>
                <select
                  id="blood_group"
                  name="blood_group"
                  value={form.blood_group}
                  onChange={handleChange}
                  className="min-h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-brand-600"
                >
                  <option value="">Select blood type</option>
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>{bg}</option>
                  ))}
                </select>
              </div>
            </div>
            <PasswordInput
              id="password"
              name="password"
              label="Password"
              value={form.password}
              onChange={handleChange}
              error={errors.password}
            />
            <PasswordInput
              id="confirmPassword"
              name="confirmPassword"
              label="Confirm Password"
              value={form.confirmPassword}
              onChange={handleChange}
              error={errors.confirmPassword}
            />
            <div>
              <label className="flex items-start gap-2.5 text-sm text-slate-600">
                <input
                  type="checkbox"
                  name="acceptTerms"
                  checked={form.acceptTerms}
                  onChange={handleChange}
                  className="mt-0.5 h-4 w-4 accent-brand-600"
                />
                <span>
                  I agree to the{" "}
                  <Link to="/terms" className="font-semibold text-brand-700 hover:underline">
                    Terms of Service
                  </Link>{" "}
                  and Privacy Policy.
                </span>
              </label>
              {errors.acceptTerms && (
                <p className="mt-1 text-sm text-red-600">{errors.acceptTerms}</p>
              )}
            </div>
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? "Creating Account..." : "Create Account →"}
            </Button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-600">
            Already have an account?{" "}
            <Link to="/login" className="font-semibold text-brand-700 hover:underline">
              Log In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
