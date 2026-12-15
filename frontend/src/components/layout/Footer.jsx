import { Link } from "react-router-dom";
import Container from "./Container";
import BrandLogo from "../../assets/BrandLogo";

const year = new Date().getFullYear();

export default function Footer() {
  return (
    <footer id="contact" className="border-t border-slate-200 bg-slate-50 py-12">
      <Container>
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 text-lg font-bold text-slate-900"
            >
              <BrandLogo className="h-7 w-7" />
              <span>LifePulse</span>
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-600">
              Clinical-grade Hospital Blood Bank Inventory &amp; Donor Management
              System with FEFO rotation, ABO/Rh compatibility, Code Black triage,
              and inter-hospital stock transfers.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">Platform</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li><Link to="/#features" className="hover:text-brand-700">Features</Link></li>
              <li><Link to="/#how" className="hover:text-brand-700">Clinical Lifecycle</Link></li>
              <li><Link to="/login" className="hover:text-brand-700">Log in</Link></li>
              <li><Link to="/register" className="hover:text-brand-700">Create account</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">Compliance</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li><Link to="/terms" className="hover:text-brand-700">Terms &amp; Conditions</Link></li>
              <li><Link to="/terms#privacy" className="hover:text-brand-700">Clinical Data Privacy</Link></li>
              <li><Link to="/terms#security" className="hover:text-brand-700">Security &amp; Audit</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-slate-200 pt-6 text-center text-sm text-slate-500 sm:flex-row sm:text-left">
          <p>LifePulse — Group 4 (Softwarica College / Coventry University)</p>
          <p>&copy; {year} LifePulse. All rights reserved.</p>
        </div>
      </Container>
    </footer>
  );
}
