// src/component/FilterSidebar.jsx
// Pure filter groups. The heading, "Reset" button and sticky wrapper live in Jobs.jsx
// (desktop panel + mobile drawer), so this file no longer duplicates them.

const ARRANGEMENTS = [
  ["Any", ""],
  ["Remote", "remote"],
  ["Hybrid", "hybrid"],
  ["On-site", "on-site"],
];
const POSTED = [["Past 24 hours", "1"], ["Past 3 days", "3"], ["Past 7 days", "7"], ["Past 30 days", "30"]];
const LEVELS = ["entry", "mid", "senior", "lead"];
const TYPES = [["Full-time", "full-time"], ["Part-time", "part-time"], ["Contract", "contract"], ["Internship", "internship"]];

export default function FilterSidebar({ filters, setFilters }) {
  const minSalary = parseInt(filters.minSalary, 10) || 0;

  return (
    <div className="divide-y divide-[#EEF0F7]">
      <Group title="Work arrangement">
        {ARRANGEMENTS.map(([label, value]) => (
          <Radio
            key={label}
            name="remote"
            label={label}
            checked={(filters.arrangement || (filters.remote === true ? "remote" : "")) === value}
            // `remote` is still sent so a backend that only knows `remote` keeps working
            onChange={() => setFilters({ arrangement: value, remote: value === "remote" ? true : undefined })}
          />
        ))}
      </Group>

      <Group title="Date posted">
        {POSTED.map(([label, value]) => (
          <Radio
            key={value}
            name="postedWithin"
            label={label}
            checked={filters.postedWithin === value}
            onChange={() => setFilters({ postedWithin: filters.postedWithin === value ? "" : value })}
          />
        ))}
      </Group>

      <Group title="Experience level">
        {LEVELS.map((level) => (
          <Radio
            key={level}
            name="seniority"
            label={level.charAt(0).toUpperCase() + level.slice(1)}
            checked={filters.seniority === level}
            onChange={() => setFilters({ seniority: filters.seniority === level ? "" : level })}
          />
        ))}
      </Group>

      <Group title="Employment type">
        {TYPES.map(([label, value]) => (
          <Radio
            key={value}
            name="jobType"
            label={label}
            checked={filters.jobType === value}
            onChange={() => setFilters({ jobType: filters.jobType === value ? "" : value })}
          />
        ))}
      </Group>

      <Group title="Minimum salary">
        <input
          type="range"
          min="0"
          max="20000000"
          step="500000"
          value={minSalary}
          aria-label="Minimum salary"
          onChange={(e) => setFilters({ minSalary: e.target.value === "0" ? "" : e.target.value })}
          className="w-full accent-[#6845F5]"
        />
        <div className="mt-2 flex items-center justify-between text-xs font-medium text-[#777D91]">
          <span>Any</span>
          <span className="rounded-md bg-[#F1EDFF] px-2 py-1 text-[#4A2FC4]">
            {!minSalary ? "Any" : minSalary >= 1_000_000 ? `${(minSalary / 1e6).toFixed(1)}M+` : `${(minSalary / 1000).toFixed(0)}k+`}
          </span>
        </div>
        <p className="mt-2 text-xs text-[#777D91]">Compared against the top of each job’s salary range.</p>
      </Group>
    </div>
  );
}

const Group = ({ title, children }) => (
  <fieldset className="m-0 border-0 px-0 py-5 first:pt-0 last:pb-0">
    <legend className="mb-3 text-sm font-bold text-[#171A2E]">{title}</legend>
    <div className="space-y-2.5">{children}</div>
  </fieldset>
);

const Radio = ({ name, label, checked, onChange }) => (
  <label className="group flex cursor-pointer items-center gap-3">
    <input type="radio" name={name} checked={!!checked} onChange={onChange} className="peer sr-only" />
    <span className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border-2 border-[#CBD0E1] transition-colors group-hover:border-[#6845F5] peer-checked:border-[#6845F5] peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#6845F5]">
      {checked && <span className="h-2 w-2 rounded-full bg-[#6845F5]" />}
    </span>
    <span className={`text-sm transition-colors ${checked ? "font-semibold text-[#171A2E]" : "text-[#4B5068] group-hover:text-[#171A2E]"}`}>{label}</span>
  </label>
);