import { useState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { User, Camera, Loader2, CheckCircle2, AlertCircle } from "lucide-react";

export default function ProfileSettings() {
  // 1. Expanded State
  const [profile, setProfile] = useState({
    name: "",
    email: "",
    headline: "",
    location: "",
    bio: "",
    website: "",
    avatar: "",
    role: "Job seeker",
    workStyle: "Remote",
    employmentType: "Full-time"
  });

  const [originalProfile, setOriginalProfile] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const fileInputRef = useRef(null);

  // 2. Load Data
  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem("jobflow_user") || "{}");
    const storedPrefs = JSON.parse(localStorage.getItem("jobflow_preferences") || "{}");
    
    const initialData = {
      name: storedUser.name || "",
      email: storedUser.email || "",
      headline: storedUser.headline || "",
      location: storedPrefs.location || "",
      bio: storedUser.bio || "",
      website: storedUser.website || "",
      avatar: storedUser.avatar || "",
      role: storedUser.role === "employer" ? "Employer" : "Job seeker",
      workStyle: storedPrefs.workStyle === "hybrid" ? "Hybrid" : storedPrefs.workStyle === "onsite" ? "On-site" : "Remote",
      employmentType: storedPrefs.jobTypes?.[0] || "Full-time"
    };
    
    setProfile(initialData);
    setOriginalProfile(initialData);
  }, []);

  // 3. Check if user made changes
  const isDirty = JSON.stringify(profile) !== JSON.stringify(originalProfile);

  // 4. Handle Avatar Upload
  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      toast.error("Image must be smaller than 2MB");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setProfile(prev => ({ ...prev, avatar: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  // 5. Validate & Save
  const handleSave = async (e) => {
    e.preventDefault();
    const newErrors = {};

    if (!profile.name.trim()) newErrors.name = "Name is required.";
    
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(profile.email)) newErrors.email = "Invalid email address.";

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      toast.error("Please fix the errors before saving.");
      return;
    }

    setErrors({});
    setIsSaving(true);

    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 800));

      // Save to localStorage
      const currentUser = JSON.parse(localStorage.getItem("jobflow_user") || "{}");
      localStorage.setItem("jobflow_user", JSON.stringify({ 
        ...currentUser, 
        name: profile.name, 
        email: profile.email,
        headline: profile.headline,
        bio: profile.bio,
        website: profile.website,
        avatar: profile.avatar
      }));
      
      const currentPrefs = JSON.parse(localStorage.getItem("jobflow_preferences") || "{}");
      localStorage.setItem("jobflow_preferences", JSON.stringify({ 
        ...currentPrefs, 
        location: profile.location, 
        workStyle: profile.workStyle.toLowerCase(),
        jobTypes: [profile.employmentType.toLowerCase()]
      }));

      setOriginalProfile(profile);
      toast.success("Profile updated successfully!");
    } catch (err) {
      toast.error("Failed to save changes. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      
      {/* --- Personal Information Card --- */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-1">My Profile</h1>
        <p className="text-gray-500 mb-8">Manage your personal information and public presence.</p>

        {/* Avatar Section */}
        <div className="flex items-center gap-6 mb-8 pb-8 border-b border-gray-100">
          <div className="relative group">
            <div className="h-24 w-24 rounded-full bg-emerald-50 flex items-center justify-center overflow-hidden border-4 border-white shadow-lg">
              {profile.avatar ? (
                <img src={profile.avatar} alt="Profile" className="h-full w-full object-cover" />
              ) : (
                <User className="h-10 w-10 text-emerald-600" />
              )}
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="absolute bottom-0 right-0 p-2 bg-white rounded-full shadow-md text-gray-600 hover:text-emerald-600 transition border border-gray-100"
            >
              <Camera className="h-4 w-4" />
            </button>
            <input type="file" ref={fileInputRef} onChange={handleAvatarChange} accept="image/*" className="hidden" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-900">{profile.name || "Your Name"}</h3>
            <p className="text-sm text-gray-500 mb-2">{profile.role}</p>
            <p className="text-xs text-gray-400">JPG, PNG or WebP. Max 2MB.</p>
          </div>
        </div>

        {/* Form Inputs */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Full name</label>
            <input
              type="text"
              value={profile.name}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
              className={`w-full rounded-xl border px-4 py-3 text-sm focus:ring-2 focus:ring-emerald-500 outline-none transition ${errors.name ? "border-rose-300" : "border-gray-300"}`}
            />
            {errors.name && <p className="text-xs text-rose-500 mt-1 flex items-center gap-1"><AlertCircle className="h-3 w-3" />{errors.name}</p>}
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Email address</label>
            <input
              type="email"
              value={profile.email}
              onChange={(e) => setProfile({ ...profile, email: e.target.value })}
              className={`w-full rounded-xl border px-4 py-3 text-sm focus:ring-2 focus:ring-emerald-500 outline-none transition ${errors.email ? "border-rose-300" : "border-gray-300"}`}
            />
            {errors.email && <p className="text-xs text-rose-500 mt-1 flex items-center gap-1"><AlertCircle className="h-3 w-3" />{errors.email}</p>}
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Professional Headline</label>
            <input
              type="text"
              value={profile.headline}
              onChange={(e) => setProfile({ ...profile, headline: e.target.value })}
              placeholder="e.g. Senior Frontend Developer"
              className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Portfolio / Website</label>
            <input
              type="url"
              value={profile.website}
              onChange={(e) => setProfile({ ...profile, website: e.target.value })}
              placeholder="https://yourportfolio.com"
              className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1.5">About you</label>
            <textarea
              value={profile.bio}
              onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
              rows={4}
              placeholder="Briefly describe your background, skills, and what you're looking for..."
              className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm focus:ring-2 focus:ring-emerald-500 outline-none resize-none"
            />
          </div>
        </div>
      </div>

      {/* --- Job Preferences Card --- */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
        <h2 className="text-xl font-bold text-gray-900 mb-1">Job preferences</h2>
        <p className="text-gray-500 mb-6">Customize your job recommendations.</p>

        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Preferred location</label>
            <input
              type="text"
              value={profile.location}
              onChange={(e) => setProfile({ ...profile, location: e.target.value })}
              placeholder="e.g. Lagos, Nigeria"
              className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">Work arrangement</label>
            <div className="flex gap-3">
              {["Remote", "Hybrid", "On-site"].map((style) => (
                <button
                  key={style}
                  type="button"
                  onClick={() => setProfile({ ...profile, workStyle: style })}
                  className={`px-5 py-2.5 rounded-xl text-sm font-medium border transition ${
                    profile.workStyle === style
                      ? "bg-emerald-50 border-emerald-500 text-emerald-700"
                      : "bg-white border-gray-200 text-gray-600 hover:border-gray-300"
                  }`}
                >
                  {style}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Employment type</label>
            <select
              value={profile.employmentType}
              onChange={(e) => setProfile({ ...profile, employmentType: e.target.value })}
              className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
            >
              <option value="Full-time">Full-time</option>
              <option value="Part-time">Part-time</option>
              <option value="Contract">Contract</option>
              <option value="Internship">Internship</option>
            </select>
          </div>
        </div>
      </div>

      {/* --- Sticky Save Bar --- */}
      <div className="sticky bottom-6 flex justify-end">
        <button
          type="submit"
          disabled={!isDirty || isSaving}
          className={`flex items-center gap-2 px-8 py-3.5 rounded-xl font-bold shadow-lg transition-all ${
            isDirty 
              ? "bg-emerald-600 text-white hover:bg-emerald-700 hover:-translate-y-0.5" 
              : "bg-gray-100 text-gray-400 cursor-not-allowed"
          }`}
        >
          {isSaving ? <Loader2 className="h-5 w-5 animate-spin" /> : <CheckCircle2 className="h-5 w-5" />}
          {isSaving ? "Saving..." : isDirty ? "Save Changes" : "All Saved"}
        </button>
      </div>

    </form>
  );
}