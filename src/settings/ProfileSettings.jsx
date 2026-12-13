import { useEffect, useId, useRef, useState } from "react";
import { toast } from "sonner";
import { User, Camera, Loader2, Check, Trash2 } from "lucide-react";
import { Field, TextInput, SectionHeading, Notice } from "../settings/SettingsUI";

const FOCUS = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6845F5]";
const ALLOWED = ["image/jpeg", "image/png", "image/webp"];
const BIO_MAX = 500;
const HEADLINE_MAX = 80;

const safeParse = (key) => {
  try { return JSON.parse(localStorage.getItem(key) || "{}") || {}; } catch { return {}; }
};

function readProfile() {
  const user = safeParse("jobflow_user");
  const prefs = safeParse("jobflow_preferences");
  return {
    name: user.name || "",
    email: user.email || "",
    headline: user.headline || "",
    location: prefs.location || "",
    bio: user.bio || "",
    website: user.website || "",
    avatar: user.avatar || "",
  };
}

// Shrinks the photo to 256px JPEG so it doesn't eat the ~5 MB localStorage quota
function resizeImage(file, size = 256) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const s = Math.min(img.width, img.height);
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = size;
      canvas.getContext("2d").drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("bad image")); };
    img.src = url;
  });
}

function normalizeUrl(v) {
  const t = v.trim();
  if (!t) return "";
  return /^https?:\/\//i.test(t) ? t : `https://${t}`;
}

function validate(p) {
  const e = {};
  if (!p.name.trim()) e.name = "Enter your name.";
  if (p.website.trim()) {
    try { const u = new URL(normalizeUrl(p.website)); if (!u.hostname.includes(".")) throw new Error(); }
    catch { e.website = "Enter a valid website, like yourname.com."; }
  }
  return e;
}

export default function ProfileSettings() {
  const uid = useId();
  const id = (n) => `${uid}-${n}`;
  const [initial] = useState(readProfile); // no empty-form flash
  const [profile, setProfile] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [isSaving, setIsSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [errors, setErrors] = useState({});
  const fileRef = useRef(null);
  const formRef = useRef(null);

  const isDirty = JSON.stringify(profile) !== JSON.stringify(saved);

  useEffect(() => {
    if (!isDirty) return;
    const warn = (e) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty]);

  const set = (field) => (e) => {
    setProfile((p) => ({ ...p, [field]: e.target.value }));
    if (errors[field]) setErrors((x) => ({ ...x, [field]: undefined }));
  };

  const onAvatar = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow picking the same file again
    if (!file) return;
    if (!ALLOWED.includes(file.type)) return toast.error("Use a JPG, PNG or WebP image.");
    if (file.size > 5 * 1024 * 1024) return toast.error("Image must be smaller than 5 MB.");
    setUploading(true);
    try {
      const avatar = await resizeImage(file);
      setProfile((p) => ({ ...p, avatar }));
    } catch {
      toast.error("We couldn’t read that image. Try another one.");
    } finally {
      setUploading(false);
    }
  };

  const save = async (e) => {
    e.preventDefault();
    const found = validate(profile);
    if (Object.keys(found).length) {
      setErrors(found);
      toast.error("Please fix the highlighted fields.");
      const first = Object.keys(found)[0];
      formRef.current?.querySelector(`[name="${first}"]`)?.focus();
      return;
    }

    setIsSaving(true);
    try {
      // NOTE: this only stores the profile in this browser. When your backend has a
      // profile endpoint, send `next` to it here before writing to localStorage.
      const next = { ...profile, name: profile.name.trim(), headline: profile.headline.trim(), website: normalizeUrl(profile.website) };

      const user = safeParse("jobflow_user");
      localStorage.setItem("jobflow_user", JSON.stringify({ ...user, name: next.name, headline: next.headline, bio: next.bio, website: next.website, avatar: next.avatar }));
      const prefs = safeParse("jobflow_preferences");
      localStorage.setItem("jobflow_preferences", JSON.stringify({ ...prefs, location: next.location.trim() }));

      setProfile(next);
      setSaved(next);
      window.dispatchEvent(new CustomEvent("jobflow:user-updated")); // lets the navbar refresh the name/avatar
      toast.success("Profile updated");
    } catch {
      toast.error("Couldn’t save your profile. Your browser storage may be full or blocked.");
    } finally {
      setIsSaving(false);
    }
  };

  const discard = () => { setProfile(saved); setErrors({}); };
  const role = safeParse("jobflow_user").role === "employer" ? "Employer" : "Job seeker";

  return (
    <form ref={formRef} onSubmit={save} noValidate className="space-y-10">
      <section aria-labelledby={id("photo")}>
        <SectionHeading id={id("photo")} title="Profile photo" description="This appears on your profile and in your applications." />
        <div className="flex flex-wrap items-center gap-5">
          <div className="relative">
            <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-[#F1EDFF] shadow-[0_8px_24px_-10px_rgba(104,69,245,.5)]">
              {profile.avatar ? <img src={profile.avatar} alt="Your profile photo" className="h-full w-full object-cover" /> : <User className="h-10 w-10 text-[#6845F5]" aria-hidden />}
              {uploading && <span className="absolute inset-0 flex items-center justify-center rounded-full bg-white/70" role="status" aria-label="Processing photo"><Loader2 className="h-6 w-6 animate-spin text-[#6845F5]" aria-hidden /></span>}
            </div>
            <button type="button" onClick={() => fileRef.current?.click()} aria-label="Change profile photo" className={`absolute bottom-0 right-0 flex h-9 w-9 items-center justify-center rounded-full border border-[#E8EAF3] bg-white text-[#4B5068] shadow-md transition hover:text-[#6845F5] ${FOCUS}`}>
              <Camera className="h-4 w-4" aria-hidden />
            </button>
            <input ref={fileRef} type="file" accept={ALLOWED.join(",")} onChange={onAvatar} className="hidden" tabIndex={-1} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-lg font-extrabold text-[#171A2E]">{profile.name || "Your name"}</p>
            <p className="text-sm text-[#777D91]">{role}</p>
            <div className="mt-2 flex items-center gap-3">
              <p className="text-xs text-[#9AA0B6]">JPG, PNG or WebP, up to 5 MB</p>
              {profile.avatar && (
                <button type="button" onClick={() => setProfile((p) => ({ ...p, avatar: "" }))} className={`flex items-center gap-1 rounded text-xs font-bold text-[#E5484D] hover:underline ${FOCUS}`}>
                  <Trash2 className="h-3.5 w-3.5" aria-hidden />Remove
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby={id("about")}>
        <SectionHeading id={id("about")} title="Personal information" description="Employers see this when you apply." />
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <Field label="Full name" id={id("name")} error={errors.name}>
            <TextInput id={id("name")} name="name" value={profile.name} onChange={set("name")} invalid={!!errors.name} autoComplete="name" required />
          </Field>
          <Field label="Email address" id={id("email")} hintId={id("email-hint")} hint="Your email is your sign-in. Changing it needs verification, so it’s locked for now.">
            <TextInput id={id("email")} hintId={id("email-hint")} type="email" value={profile.email} readOnly disabled autoComplete="email" />
          </Field>
          <div className="md:col-span-2">
            <Field label="Professional headline" id={id("headline")} hintId={id("headline-hint")} hint={`${profile.headline.length}/${HEADLINE_MAX}`}>
              <TextInput id={id("headline")} hintId={id("headline-hint")} name="headline" value={profile.headline} onChange={set("headline")} maxLength={HEADLINE_MAX} placeholder="Senior Frontend Developer" />
            </Field>
          </div>
          <Field label="Location" id={id("location")}>
            <TextInput id={id("location")} name="location" value={profile.location} onChange={set("location")} placeholder="Lagos, Nigeria" autoComplete="address-level2" />
          </Field>
          <Field label="Portfolio or website" id={id("website")} error={errors.website}>
            <TextInput id={id("website")} name="website" value={profile.website} onChange={set("website")} invalid={!!errors.website} placeholder="yourportfolio.com" autoComplete="url" inputMode="url" />
          </Field>
          <div className="md:col-span-2">
            <Field label="About you" id={id("bio")} hintId={id("bio-hint")} hint={`${profile.bio.length}/${BIO_MAX}`}>
              <textarea
                id={id("bio")}
                aria-describedby={id("bio-hint")}
                name="bio"
                value={profile.bio}
                onChange={set("bio")}
                maxLength={BIO_MAX}
                rows={5}
                placeholder="Your background, skills, and what you’re looking for"
                className="w-full resize-y rounded-xl border border-[#E8EAF3] bg-white px-4 py-3 text-sm text-[#171A2E] outline-none transition placeholder:text-[#9AA0B6] hover:border-[#D3C9FF] focus-visible:border-[#6845F5] focus-visible:ring-4 focus-visible:ring-[#6845F5]/15"
              />
            </Field>
          </div>
        </div>
      </section>

      <Notice tone="blue">Work arrangement and employment type are managed under <strong>Job preferences</strong>.</Notice>

      <div className="sticky bottom-0 -mx-6 -mb-6 flex items-center justify-between gap-3 border-t border-[#EEF0F7] bg-white/90 px-6 py-4 backdrop-blur sm:-mx-8 sm:-mb-8 sm:px-8">
        <button type="button" onClick={discard} disabled={!isDirty || isSaving} className={`rounded-lg px-2 py-1 text-sm font-semibold text-[#777D91] hover:text-[#E5484D] disabled:cursor-not-allowed disabled:opacity-40 ${FOCUS}`}>Discard changes</button>
        <button type="submit" disabled={!isDirty || isSaving || uploading} className={`flex items-center gap-2 rounded-xl bg-[#6845F5] px-8 py-3 text-sm font-bold text-white shadow-[0_8px_20px_-8px_rgba(104,69,245,.7)] transition hover:bg-[#5936E0] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none ${FOCUS}`}>
          {isSaving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Check className="h-4 w-4" aria-hidden />}
          {isSaving ? "Saving…" : isDirty ? "Save changes" : "All saved"}
        </button>
      </div>
    </form>
  );
}