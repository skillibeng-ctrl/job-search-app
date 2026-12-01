import { useState, useEffect, useMemo } from "react";

/* ========================================================= */
/* CONSTANTS & DEFAULT STATE                                 */
/* ========================================================= */

const SETTINGS_KEY = "jobflow_settings";
const USER_KEY = "jobflow_user";
const PREFERENCES_KEY = "jobflow_preferences";

const DEFAULT_SETTINGS = {
  profile: { 
    name: "", 
    email: "", 
    headline: "", 
    location: "", 
    bio: "", 
    website: "", 
    avatar: "" 
  },
  preferences: { 
    workStyle: "Remote", 
    employmentType: "Full-time", 
    experience: "Entry level", 
    salaryMin: "", 
    salaryMax: "", 
    jobLocations: [], 
    currency: "NGN", 
    jobAlerts: true 
  },
  notifications: { 
    emailAlerts: true, 
    jobRecommendations: true, 
    applicationUpdates: true, 
    weeklyDigest: true, 
    marketingEmails: false, 
    browserNotifications: false 
  },
  privacy: { 
    publicProfile: true, 
    allowRecruiters: true, 
    showLocation: true, 
    showEmail: false 
  },
};

/* ========================================================= */
/* HELPER FUNCTIONS                                          */
/* ========================================================= */

function safeRead(key) {
  try {
    const value = localStorage.getItem(key);
    if (!value) return {};
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {}; // If localStorage is corrupted, return empty object
  }
}

function createInitialSettings() {
  const saved = safeRead(SETTINGS_KEY);
  const user = safeRead(USER_KEY);
  const oldPrefs = safeRead(PREFERENCES_KEY);

  // Normalize legacy data from previous onboarding flows
  const oldWorkStyle = String(oldPrefs.workStyle || "").toLowerCase();
  const workStyle =
    oldWorkStyle === "remote" ? "Remote" :
    oldWorkStyle === "hybrid" ? "Hybrid" :
    oldWorkStyle === "on-site" || oldWorkStyle === "onsite" ? "On-site" :
    DEFAULT_SETTINGS.preferences.workStyle;

  const oldJobTypes = Array.isArray(oldPrefs.jobTypes) ? oldPrefs.jobTypes : [];

  return {
    profile: {
      ...DEFAULT_SETTINGS.profile,
      ...(saved.profile || {}),
      name: saved.profile?.name || user.name || DEFAULT_SETTINGS.profile.name,
      email: saved.profile?.email || user.email || DEFAULT_SETTINGS.profile.email,
      location: saved.profile?.location || oldPrefs.location || DEFAULT_SETTINGS.profile.location,
    },
    preferences: {
      ...DEFAULT_SETTINGS.preferences,
      ...(saved.preferences || {}),
      workStyle: saved.preferences?.workStyle || workStyle,
      employmentType: saved.preferences?.employmentType || oldJobTypes[0] || DEFAULT_SETTINGS.preferences.employmentType,
      jobLocations: Array.isArray(saved.preferences?.jobLocations)
        ? saved.preferences.jobLocations
        : oldPrefs.location
          ? [oldPrefs.location]
          : [],
    },
    notifications: {
      ...DEFAULT_SETTINGS.notifications,
      ...(saved.notifications || {}),
    },
    privacy: {
      ...DEFAULT_SETTINGS.privacy,
      ...(saved.privacy || {}),
    },
  };
}

/* ========================================================= */
/* THE HOOK                                                  */
/* ========================================================= */

export function useSettings() {
  const [settings, setSettings] = useState(createInitialSettings);
  const [savedSnapshot, setSavedSnapshot] = useState(() => JSON.stringify(createInitialSettings()));
  const [saving, setSaving] = useState(false);

  // Determines if the user has changed anything without saving
  const isDirty = useMemo(
    () => JSON.stringify(settings) !== savedSnapshot,
    [settings, savedSnapshot]
  );

  // Warns the user before they close the tab if they have unsaved changes
  useEffect(() => {
    const handleBeforeUnload = (event) => {
      if (!isDirty) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  // Allows you to update a specific field (e.g. updateSection("profile", "name", "John"))
  const updateSection = (section, field, value) => {
    setSettings((current) => ({
      ...current,
      [section]: {
        ...current[section],
        [field]: value,
      },
    }));
  };

  // Validates the data before saving
  const validateSettings = () => {
    const errors = [];
    if (!settings.profile.name.trim()) errors.push("Please enter your full name.");
    
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(settings.profile.email.trim())) errors.push("Please enter a valid email.");

    if (settings.profile.website.trim()) {
      try {
        const url = new URL(settings.profile.website);
        if (!["http:", "https:"].includes(url.protocol)) throw new Error();
      } catch {
        errors.push("Website must start with http:// or https://");
      }
    }
    return { isValid: errors.length === 0, error: errors[0] };
  };

  // Saves the data to LocalStorage and syncs legacy keys
  const saveSettings = () => {
    if (saving) return false;
    
    const { isValid, error } = validateSettings();
    if (!isValid) {
      return { success: false, error };
    }

    setSaving(true);
    try {
      // 1. Clean up the data before saving (trim whitespace)
      const normalized = {
        ...settings,
        profile: {
          ...settings.profile,
          name: settings.profile.name.trim(),
          email: settings.profile.email.trim().toLowerCase(),
          website: settings.profile.website.trim(),
        },
      };

      // 2. Save to main settings key
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(normalized));

      // 3. Keep old keys in sync for backward compatibility with NavBar/Jobs
      const existingUser = safeRead(USER_KEY);
      localStorage.setItem(USER_KEY, JSON.stringify({
        ...existingUser,
        name: normalized.profile.name,
        email: normalized.profile.email,
      }));

      const existingPreferences = safeRead(PREFERENCES_KEY);
      localStorage.setItem(PREFERENCES_KEY, JSON.stringify({
        ...existingPreferences,
        location: normalized.profile.location,
        workStyle: normalized.preferences.workStyle.toLowerCase(),
      }));

      // 4. Update state
      setSettings(normalized);
      setSavedSnapshot(JSON.stringify(normalized));
      
      return { success: true };
    } catch (err) {
      return { success: false, error: "Could not save settings. Storage may be full." };
    } finally {
      setSaving(false);
    }
  };

  return {
    settings,
    updateSection,
    isDirty,
    saving,
    saveSettings,
  };
}