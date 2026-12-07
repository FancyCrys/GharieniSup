export const SITES = ["Gharieni", "GharieniGroup", "Bentlon", "Cobot", "MetaWell"];

// Old site names → current names, so existing tickets show and filter correctly.
export const SITE_RENAMES = { Cobalt: "Cobot" };

export const TYPES = [
  { value: "issue", label: "Report an issue", hint: "Something's broken, wrong or out of date", icon: "🛠️", short: "Issue" },
  { value: "idea", label: "Share an idea", hint: "Suggest an improvement or something new", icon: "💡", short: "Idea" },
];

// Ideas aren't "fixes", so the priority wording changes with the type.
export const IDEA_PRIORITY_HINTS = {
  high: "Would make a big difference",
  medium: "A nice improvement",
  low: "Nice to have, someday",
};

export const PRIORITIES = [
  { value: "high", label: "High", hint: "Immediate fix needed" },
  { value: "medium", label: "Medium", hint: "Fix soon" },
  { value: "low", label: "Low", hint: "When there's time" },
];

export const STATUSES = [
  { value: "open", label: "Open" },
  { value: "in_progress", label: "In progress" },
  { value: "done", label: "Done" },
];

export const PRIORITY_RANK = { high: 0, medium: 1, low: 2 };
export const STATUS_RANK = { open: 0, in_progress: 1, done: 2 };
