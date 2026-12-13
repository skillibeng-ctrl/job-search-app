import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Download, Save, Plus, Trash2, Mail, Phone, MapPin, Linkedin, Globe, Briefcase, GraduationCap, Code, User, Eye, Pencil } from "lucide-react";

const STORAGE_KEY = "jobflow_resume";
const FONT = { fontFamily: "'Plus Jakarta Sans', Inter, system-ui, sans-serif" };
const FOCUS = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6845F5]";
const INPUT = "w-full rounded-xl border border-[#E8EAF3] bg-white px-3.5 py-2.5 text-sm text-[#171A2E] outline-none transition placeholder:text-[#9AA0B6] focus:border-[#6845F5] focus:ring-4 focus:ring-[#6845F5]/10";
const PAPER_PX = 794; // 210mm at 96dpi

const SAMPLE = {
  name: "Alex Johnson",
  title: "Senior Frontend Engineer",
  email: "alex@example.com",
  phone: "+234 800 000 0000",
  location: "Lagos, Nigeria",
  website: "alexj.dev",
  linkedin: "linkedin.com/in/alexj",
  summary: "Frontend engineer with 5+ years of experience building fast, accessible web applications with React and TypeScript.",
  experience: [{ id: 1, role: "Senior Frontend Engineer", company: "Example Co", dates: "Jan 2022 - Present", desc: "Led a team of 4 to rebuild the core dashboard, improving load times by 40%.\nBuilt a design system used across 3 products." }],
  education: [{ id: 1, degree: "BSc Computer Science", school: "Example University", dates: "2015 - 2019", desc: "First Class Honours" }],
  skills: "React, TypeScript, Next.js, Tailwind CSS, Node.js, GraphQL, Figma",
};

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (saved && typeof saved === "object") return { ...SAMPLE, ...saved };
  } catch { /* fall through */ }
  return SAMPLE;
}

const PRINT_CSS = `
@media print {
  @page { size: A4; margin: 0; }
  header, footer, [data-sonner-toaster], .rb-no-print { display: none !important; }
  body { background: #fff !important; }
  .rb-root { display: block !important; height: auto !important; overflow: visible !important; }
  .rb-preview { display: block !important; width: auto !important; height: auto !important; overflow: visible !important; padding: 0 !important; background: #fff !important; }
  .rb-paper { zoom: 1 !important; width: 210mm !important; box-shadow: none !important; margin: 0 !important; }
}
`;

const Field = ({ label, className = "", children }) => (
  <label className={`block ${className}`}>
    <span className="mb-1.5 block text-xs font-semibold text-[#4B5068]">{label}</span>
    {children}
  </label>
);

const Section = ({ icon: Icon, title, action, children }) => (
  <section className="space-y-4">
    <div className="flex items-center justify-between">
      <h2 className="flex items-center gap-2 text-base font-extrabold text-[#171A2E]">
        {Icon && <Icon className="h-5 w-5 text-[#6845F5]" aria-hidden />}{title}
      </h2>
      {action}
    </div>
    {children}
  </section>
);

export default function ResumeBuilder() {
  const [resume, setResume] = useState(load);
  const [tab, setTab] = useState("edit"); // mobile only
  const [saved, setSaved] = useState(true);
  const [scale, setScale] = useState(1);
  const previewRef = useRef(null);
  const first = useRef(true);

  useEffect(() => { document.title = "Resume builder | JobFlow"; }, []);

  // autosave (this device only)
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    setSaved(false);
    const t = setTimeout(() => {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(resume)); setSaved(true); } catch { /* storage full or blocked */ }
    }, 700);
    return () => clearTimeout(t);
  }, [resume]);

  // fit the A4 sheet into the preview pane
  useEffect(() => {
    const el = previewRef.current;
    if (!el) return;
    const fit = () => setScale(Math.min(1, (el.clientWidth - 32) / PAPER_PX) || 1);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [tab]);

  const set = (patch) => setResume((r) => ({ ...r, ...patch }));
  const onChange = (e) => set({ [e.target.name]: e.target.value });

  const list = (key, blank) => ({
    add: () => setResume((r) => ({ ...r, [key]: [...r[key], { id: Date.now(), ...blank }] })),
    update: (id, field, val) => setResume((r) => ({ ...r, [key]: r[key].map((x) => (x.id === id ? { ...x, [field]: val } : x)) })),
    remove: (id) => setResume((r) => ({ ...r, [key]: r[key].filter((x) => x.id !== id) })),
  });
  const exp = list("experience", { role: "", company: "", dates: "", desc: "" });
  const edu = list("education", { degree: "", school: "", dates: "", desc: "" });

  const saveNow = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(resume));
      setSaved(true);
      toast.success("Resume saved on this device");
    } catch {
      toast.error("Couldn’t save. Your browser may be blocking storage.");
    }
  };

  const download = () => {
    setTab("preview");
    toast("In the print window, choose “Save as PDF”.");
    setTimeout(() => window.print(), 300);
  };

  const skills = resume.skills.split(",").map((s) => s.trim()).filter(Boolean);

  return (
    <div className="rb-root flex h-[calc(100dvh-4rem)] flex-col bg-[#F7F8FC] text-[#171A2E] lg:flex-row" style={FONT}>
      <style>{PRINT_CSS}</style>

      {/* mobile tab switch */}
      <div role="tablist" aria-label="Resume view" className="rb-no-print grid grid-cols-2 gap-1 border-b border-[#E8EAF3] bg-white p-2 lg:hidden">
        {[["edit", "Edit", Pencil], ["preview", "Preview", Eye]].map(([id, label, Icon]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold ${FOCUS} ${tab === id ? "bg-[#6845F5] text-white" : "text-[#4B5068] hover:bg-[#F1EDFF]"}`}>
            <Icon className="h-4 w-4" aria-hidden />{label}
          </button>
        ))}
      </div>

      {/* ================= EDITOR ================= */}
      <div className={`rb-no-print rb-editor min-h-0 flex-1 overflow-y-auto border-[#E8EAF3] bg-white p-5 sm:p-8 lg:w-1/2 lg:flex-none lg:border-r ${tab === "edit" ? "block" : "hidden lg:block"}`}>
        <div className="mx-auto max-w-xl space-y-9 pb-16">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF0F7] pb-5">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight">Resume builder</h1>
              <p className="mt-0.5 text-sm text-[#777D91]" aria-live="polite">{saved ? "All changes saved on this device" : "Saving…"}</p>
            </div>
            <div className="flex gap-2">
              <button onClick={saveNow} className={`flex items-center gap-2 rounded-xl border border-[#E8EAF3] bg-white px-4 py-2.5 text-sm font-bold text-[#4B5068] hover:bg-[#F7F8FC] ${FOCUS}`}><Save className="h-4 w-4" aria-hidden />Save</button>
              <button onClick={download} className={`flex items-center gap-2 rounded-xl bg-[#6845F5] px-4 py-2.5 text-sm font-bold text-white shadow-[0_8px_20px_-8px_rgba(104,69,245,.7)] hover:bg-[#5936E0] ${FOCUS}`}><Download className="h-4 w-4" aria-hidden />Download PDF</button>
            </div>
          </div>

          <Section icon={User} title="Personal details">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Full name" className="sm:col-span-2"><input name="name" value={resume.name} onChange={onChange} className={INPUT} autoComplete="name" /></Field>
              <Field label="Target job title" className="sm:col-span-2"><input name="title" value={resume.title} onChange={onChange} className={INPUT} /></Field>
              <Field label="Email"><input name="email" type="email" value={resume.email} onChange={onChange} className={INPUT} autoComplete="email" /></Field>
              <Field label="Phone"><input name="phone" value={resume.phone} onChange={onChange} className={INPUT} autoComplete="tel" /></Field>
              <Field label="Location"><input name="location" value={resume.location} onChange={onChange} placeholder="Lagos, NG" className={INPUT} /></Field>
              <Field label="Portfolio website"><input name="website" value={resume.website} onChange={onChange} className={INPUT} /></Field>
              <Field label="LinkedIn" className="sm:col-span-2"><input name="linkedin" value={resume.linkedin} onChange={onChange} className={INPUT} /></Field>
            </div>
          </Section>

          <Section title="Professional summary">
            <textarea name="summary" aria-label="Professional summary" value={resume.summary} onChange={onChange} rows={4} placeholder="Two or three sentences on your experience and strengths" className={INPUT} />
          </Section>

          <Section icon={Briefcase} title="Experience" action={<button onClick={exp.add} className={`flex items-center gap-1 rounded text-sm font-bold text-[#6845F5] hover:underline ${FOCUS}`}><Plus className="h-4 w-4" aria-hidden />Add role</button>}>
            {resume.experience.map((x) => (
              <div key={x.id} className="relative space-y-3 rounded-2xl border border-[#E8EAF3] bg-[#F7F8FC] p-5">
                <button onClick={() => exp.remove(x.id)} aria-label={`Remove ${x.role || "this role"}`} className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-lg text-[#9AA0B6] hover:bg-[#FDECEC] hover:text-[#E5484D] ${FOCUS}`}><Trash2 className="h-4 w-4" aria-hidden /></button>
                <div className="grid grid-cols-1 gap-3 pr-8 sm:grid-cols-2 sm:pr-0">
                  <Field label="Job title"><input value={x.role} onChange={(e) => exp.update(x.id, "role", e.target.value)} className={INPUT} /></Field>
                  <Field label="Company"><input value={x.company} onChange={(e) => exp.update(x.id, "company", e.target.value)} className={INPUT} /></Field>
                  <Field label="Dates" className="sm:col-span-2"><input value={x.dates} onChange={(e) => exp.update(x.id, "dates", e.target.value)} placeholder="Jan 2020 - Present" className={INPUT} /></Field>
                </div>
                <Field label="Achievements (one per line)"><textarea value={x.desc} onChange={(e) => exp.update(x.id, "desc", e.target.value)} rows={4} className={INPUT} /></Field>
              </div>
            ))}
          </Section>

          <Section icon={GraduationCap} title="Education" action={<button onClick={edu.add} className={`flex items-center gap-1 rounded text-sm font-bold text-[#6845F5] hover:underline ${FOCUS}`}><Plus className="h-4 w-4" aria-hidden />Add degree</button>}>
            {resume.education.map((x) => (
              <div key={x.id} className="relative space-y-3 rounded-2xl border border-[#E8EAF3] bg-[#F7F8FC] p-5">
                <button onClick={() => edu.remove(x.id)} aria-label={`Remove ${x.degree || "this degree"}`} className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-lg text-[#9AA0B6] hover:bg-[#FDECEC] hover:text-[#E5484D] ${FOCUS}`}><Trash2 className="h-4 w-4" aria-hidden /></button>
                <div className="grid grid-cols-1 gap-3 pr-8 sm:grid-cols-2 sm:pr-0">
                  <Field label="Degree"><input value={x.degree} onChange={(e) => edu.update(x.id, "degree", e.target.value)} className={INPUT} /></Field>
                  <Field label="School"><input value={x.school} onChange={(e) => edu.update(x.id, "school", e.target.value)} className={INPUT} /></Field>
                  <Field label="Dates" className="sm:col-span-2"><input value={x.dates} onChange={(e) => edu.update(x.id, "dates", e.target.value)} placeholder="2015 - 2019" className={INPUT} /></Field>
                </div>
                <Field label="Grade or achievements"><input value={x.desc} onChange={(e) => edu.update(x.id, "desc", e.target.value)} className={INPUT} /></Field>
              </div>
            ))}
          </Section>

          <Section icon={Code} title="Skills">
            <input name="skills" aria-label="Skills, separated by commas" value={resume.skills} onChange={onChange} placeholder="React, TypeScript, Node.js" className={INPUT} />
            <p className="text-xs text-[#777D91]">Separate skills with commas.</p>
          </Section>
        </div>
      </div>

      {/* ================= PREVIEW ================= */}
      <div ref={previewRef} className={`rb-preview min-h-0 flex-1 overflow-auto bg-[#E9E7F5] p-4 sm:p-8 lg:w-1/2 lg:flex-none ${tab === "preview" ? "block" : "hidden lg:block"}`}>
        <div className="rb-paper mx-auto flex min-h-[297mm] w-[210mm] flex-col bg-white p-12 text-[#171A2E] shadow-[0_24px_48px_-24px_rgba(16,21,46,.35)]" style={{ zoom: scale }}>
          <div className="mb-6 border-b-2 border-[#6845F5] pb-6">
            <h1 className="text-4xl font-extrabold tracking-tight">{resume.name}</h1>
            <p className="mt-1 text-xl font-semibold text-[#4A2FC4]">{resume.title}</p>
            <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm font-medium text-[#4B5068]">
              {resume.email && <span className="flex items-center gap-1"><Mail className="h-3.5 w-3.5" aria-hidden />{resume.email}</span>}
              {resume.phone && <span className="flex items-center gap-1"><Phone className="h-3.5 w-3.5" aria-hidden />{resume.phone}</span>}
              {resume.location && <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" aria-hidden />{resume.location}</span>}
              {resume.website && <span className="flex items-center gap-1"><Globe className="h-3.5 w-3.5" aria-hidden />{resume.website}</span>}
              {resume.linkedin && <span className="flex items-center gap-1"><Linkedin className="h-3.5 w-3.5" aria-hidden />{resume.linkedin}</span>}
            </div>
          </div>

          <div className="flex-1 space-y-6">
            {resume.summary && (
              <section>
                <h2 className="mb-2 text-sm font-bold uppercase tracking-wider text-[#4A2FC4]">Professional summary</h2>
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#4B5068]">{resume.summary}</p>
              </section>
            )}
            {resume.experience.length > 0 && (
              <section>
                <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-[#4A2FC4]">Experience</h2>
                <div className="space-y-4">
                  {resume.experience.map((x) => (
                    <div key={x.id} style={{ breakInside: "avoid" }}>
                      <div className="mb-1 flex items-baseline justify-between gap-3">
                        <h3 className="text-base font-bold">{x.role}</h3>
                        <span className="shrink-0 text-sm font-medium text-[#777D91]">{x.dates}</span>
                      </div>
                      <p className="mb-1.5 text-sm font-semibold text-[#6845F5]">{x.company}</p>
                      <ul className="list-disc space-y-1 pl-4 text-sm text-[#4B5068]">
                        {x.desc.split("\n").filter(Boolean).map((line, i) => <li key={i}>{line}</li>)}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
            )}
            {resume.education.length > 0 && (
              <section>
                <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-[#4A2FC4]">Education</h2>
                <div className="space-y-3">
                  {resume.education.map((x) => (
                    <div key={x.id} style={{ breakInside: "avoid" }}>
                      <div className="mb-1 flex items-baseline justify-between gap-3">
                        <h3 className="text-base font-bold">{x.degree}</h3>
                        <span className="shrink-0 text-sm font-medium text-[#777D91]">{x.dates}</span>
                      </div>
                      <p className="text-sm font-semibold text-[#4B5068]">{x.school}</p>
                      {x.desc && <p className="mt-1 text-sm text-[#4B5068]">{x.desc}</p>}
                    </div>
                  ))}
                </div>
              </section>
            )}
            {skills.length > 0 && (
              <section>
                <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-[#4A2FC4]">Skills</h2>
                <div className="flex flex-wrap gap-2">
                  {skills.map((s, i) => <span key={i} className="rounded-md border border-[#E6DFFF] bg-[#F1EDFF] px-2.5 py-1 text-xs font-semibold text-[#4A2FC4]">{s}</span>)}
                </div>
              </section>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}