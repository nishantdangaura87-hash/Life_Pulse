import { Link } from "react-router-dom";
import Container from "../components/layout/Container";
import Button from "../components/ui/Button";

export default function Terms() {
  return (
    <section className="bg-slate-50 py-12 sm:py-16">
      <Container className="max-w-3xl">
        <div className="rounded-2xl bg-white p-6 shadow-xs ring-1 ring-slate-200 sm:p-10">
          <h1 className="text-3xl font-extrabold text-slate-900">
            LifePulse Terms &amp; Clinical Compliance
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Effective Date: November 15, 2026
          </p>
          <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-600">
            <section id="privacy">
              <h2 className="text-base font-bold text-slate-900">1. Clinical Data Privacy</h2>
              <p className="mt-1">
                Donor demographics, serological screening outcomes, and transfusion
                requisitions are restricted to authorized clinical personnel under
                role-based access control.
              </p>
            </section>
            <section id="security">
              <h2 className="text-base font-bold text-slate-900">2. Security &amp; Audit Trail</h2>
              <p className="mt-1">
                Passwords are hashed with bcrypt, sessions use signed HTTP-only
                JWT cookies, and every blood unit movement, Code Black override,
                and inter-hospital transfer is recorded in an immutable audit log.
              </p>
            </section>
          </div>
          <div className="mt-8 flex gap-3">
            <Button as={Link} to="/" variant="outline">Back to Home</Button>
            <Button as={Link} to="/register">Continue to Sign Up</Button>
          </div>
        </div>
      </Container>
    </section>
  );
}
