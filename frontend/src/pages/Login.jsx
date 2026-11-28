import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Alert from "../components/ui/Alert";
import Input from "../components/ui/Input";
import PasswordInput from "../components/ui/PasswordInput";
import Button from "../components/ui/Button";
import BrandLogo from "../assets/BrandLogo";
import { useAuth } from "../hooks/useAuth";
import { validateLogin } from "../utils/validators";

export default function Login() {
  const { login } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError("");
    const nextErrors = validateLogin(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      await login({ email: form.email.trim(), password: form.password });
      const dest = location.state?.from?.pathname || "/dashboard";
      navigate(dest, { replace: true });
    } catch (error) {
      setServerError(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid min-h-[calc(100vh-4rem)] lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-brand-900 p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <BrandLogo className="h-9 w-9" />
          <span className="text-xl font-bold">LifePulse</span>
        </div>

        <div className="max-w-md">
          <h2 className="text-4xl font-extrabold leading-tight">
            Real-Time Blood Supply. All in One Place.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-red-100/80">
            Manage blood inventory with FEFO rotation, track urgent clinical
            requests, screen donors, and coordinate inter-hospital transfers
            seamlessly.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 text-xs">
          <div className="rounded-xl bg-white/10 p-3">Inventory &amp; Stocks</div>
          <div className="rounded-xl bg-white/10 p-3">Urgent Requests</div>
          <div className="rounded-xl bg-white/10 p-3">Donor Drives</div>
        </div>
      </div>

      <div className="flex items-center justify-center bg-slate-50 px-4 py-10 sm:px-8">
        <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xs ring-1 ring-slate-200 sm:p-8">
          <h1 className="text-2xl font-bold text-slate-900">Welcome Back</h1>
          <p className="mt-1 text-sm text-slate-500">
            Log in to your LifePulse clinical portal
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-4">
            {location.state?.registered && (
              <Alert type="success">Account created. You can log in now.</Alert>
            )}
            <Alert>{serverError}</Alert>
            <Input
              id="email"
              name="email"
              type="email"
              label="Email Address"
              placeholder="name@lifepulse-hospital.org"
              autoComplete="email"
              value={form.email}
              onChange={handleChange}
              error={errors.email}
            />
            <PasswordInput
              id="password"
              name="password"
              label="Password"
              autoComplete="current-password"
              value={form.password}
              onChange={handleChange}
              error={errors.password}
            />
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? "Signing in..." : "Login →"}
            </Button>
          </form>

          <div className="mt-5 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
            <p className="font-semibold text-slate-700">Seeded Demo Accounts (password123):</p>
            <p className="mt-1">admin@lifepulse.org &bull; lab@lifepulse.org &bull; doctor@lifepulse.org</p>
          </div>

          <p className="mt-5 text-center text-sm text-slate-600">
            Don&apos;t have an account?{" "}
            <Link to="/register" className="font-semibold text-brand-700 hover:underline">
              Sign Up
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
