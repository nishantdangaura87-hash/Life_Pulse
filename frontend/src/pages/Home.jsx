import { Link } from "react-router-dom";
import Container from "../components/layout/Container";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";

const components = [
  { name: "PRBC", full: "Packed Red Blood Cells", life: "42 days", temp: "2°C – 6°C", use: "Trauma, surgery, anaemia" },
  { name: "Platelets", full: "Platelet Concentrate", life: "5 days", temp: "20°C – 24°C", use: "Bleeding disorders, oncology" },
  { name: "FFP", full: "Fresh Frozen Plasma", life: "365 days", temp: "Below -25°C", use: "Clotting-factor replacement" },
];

const features = [
  { title: "ABO/Rh & Plasma Matrix", desc: "Automated red-cell and reverse plasma compatibility checks with zero margin for error." },
  { title: "FEFO Inventory Rotation", desc: "First-Expiry-First-Out sorting with component shelf-life timers and cold-chain alerts." },
  { title: "90-Day Donor Safeguards", desc: "WHO vitals screening (Hb, weight, BP) and mandatory 90-day cooldown enforcement." },
  { title: "Code Black & Transfers", desc: "Instant O-negative emergency release plus 4-digit PIN inter-hospital stock transfers." },
];

export default function Home() {
  return (
    <>
      <section className="bg-linear-to-b from-brand-50 to-white">
        <Container className="py-16 text-center sm:py-24">
          <p className="inline-block rounded-full bg-brand-100 px-3 py-1 text-sm font-semibold text-brand-700">
            Hospital Blood Bank Inventory &amp; Donor Network
          </p>
          <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
            Every unit tracked. Every patient reached faster.
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-slate-600">
            LifePulse replaces paper blood bank ledgers with real-time FEFO
            inventory rotation, ABO/Rh compatibility validation, Code Black
            emergency triage, and inter-hospital stock transfers.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Button as={Link} to="/register" className="sm:min-w-44">
              Get started
            </Button>
            <Button as={Link} to="/login" variant="outline" className="sm:min-w-36">
              Clinical Login
            </Button>
          </div>
        </Container>
      </section>

      <section id="features" className="scroll-mt-16 py-16 sm:py-20">
        <Container>
          <h2 className="text-center text-3xl font-bold text-slate-900 sm:text-4xl">
            Clinical Safety &amp; Zero-Waste Operations
          </h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((f, i) => (
              <Card key={f.title}>
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-100 text-sm font-bold text-brand-700">
                  {i + 1}
                </div>
                <h3 className="mt-4 text-lg font-semibold text-slate-900">{f.title}</h3>
                <p className="mt-1 text-sm text-slate-600">{f.desc}</p>
              </Card>
            ))}
          </div>
        </Container>
      </section>

      <section id="how" className="scroll-mt-16 bg-slate-50 py-16 sm:py-20">
        <Container>
          <h2 className="text-center text-3xl font-bold text-slate-900 sm:text-4xl">
            Three Blood Components, Three Shelf-Life Clocks
          </h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {components.map((c) => (
              <Card key={c.name}>
                <span className="inline-block rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700">
                  {c.name}
                </span>
                <h3 className="mt-3 text-lg font-bold text-slate-900">{c.full}</h3>
                <p className="mt-2 text-3xl font-extrabold text-brand-600">{c.life}</p>
                <p className="mt-1 text-xs text-slate-500">Storage: {c.temp}</p>
                <p className="mt-2 text-sm text-slate-600">{c.use}</p>
              </Card>
            ))}
          </div>
        </Container>
      </section>

      <section className="py-16 sm:py-20">
        <Container>
          <div className="rounded-3xl bg-brand-600 px-6 py-12 text-center sm:px-12">
            <h2 className="text-3xl font-bold text-white sm:text-4xl">
              Ready to modernize your blood bank?
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-brand-100">
              Sign in as Lab Tech, Surgeon, Admin, or Donor to access the LifePulse clinical portal.
            </p>
            <div className="mt-8 flex justify-center gap-3">
              <Button as={Link} to="/register" variant="light">
                Create an account
              </Button>
              <Button
                as={Link}
                to="/login"
                className="border border-white/40 bg-transparent text-white hover:bg-white/10"
              >
                Log in
              </Button>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
