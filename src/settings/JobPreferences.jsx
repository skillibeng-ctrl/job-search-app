import { useSettings } from "../hooks/useSettings";
import { SectionHeading, Field, SelectInput, TextInput, Toggle } from "../settings/SettingsUI";

export default function JobPreferences() {
  const { settings, updateSection } = useSettings();
  const prefs = settings.preferences;
  return (
    <div>
      <SectionHeading title="Job preferences" description="Set the types of opportunities you want." />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Work arrangement">
          <SelectInput value={prefs.workStyle} onChange={(e) => updateSection("preferences", "workStyle", e.target.value)}>
            <option>Remote</option><option>Hybrid</option><option>On-site</option><option>Any</option>
          </SelectInput>
        </Field>
        <Field label="Employment type">
          <SelectInput value={prefs.employmentType} onChange={(e) => updateSection("preferences", "employmentType", e.target.value)}>
            <option>Full-time</option><option>Part-time</option><option>Contract</option><option>Internship</option>
          </SelectInput>
        </Field>
        <Field label="Experience level">
          <SelectInput value={prefs.experience} onChange={(e) => updateSection("preferences", "experience", e.target.value)}>
            <option>Entry level</option><option>Junior</option><option>Mid-level</option><option>Senior</option><option>Lead</option>
          </SelectInput>
        </Field>
        <Field label="Minimum salary">
          <TextInput type="number" value={prefs.salaryMin} onChange={(e) => updateSection("preferences", "salaryMin", e.target.value)} placeholder="e.g. 150000" />
        </Field>
      </div>
      <div className="mt-6 border-t border-gray-100 pt-3">
        <Toggle label="Job alerts" description="Receive alerts for matching opportunities." checked={prefs.jobAlerts} onChange={(v) => updateSection("preferences", "jobAlerts", v)} />
      </div>
    </div>
  );
}