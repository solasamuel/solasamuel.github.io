// A valid post's front matter, used by the validation and component tests.
export const SPEEDS = {
  caption: "AMD FX-9800P with Radeon R7 graphics",
  columns: [
    { label: "Configuration" },
    { label: "Prompt tok/s", numeric: true },
    { label: "Generation tok/s", numeric: true },
  ],
  rows: [
    ["CPU, 3 threads", "~6.5", "~2.5"],
    ["Vulkan, all layers", "~40", "~3.0"],
  ],
  highlight: [[1, 1]],
  chart: {
    groups: ["Prompt processing", "Generation"],
    series: ["CPU", "Vulkan"],
    unit: "tokens per second",
    axis: "tokens per second (longer is faster)",
    caption: "Same figures as Table 1. Reading speeds up about sixfold; writing hardly changes.",
  },
};

export const validPost = () => ({
  title: "A title",
  standfirst: "A standfirst.",
  summary: "A one-line summary for lists.",
  date: new Date("2027-01-09"),
  updated: new Date("2027-01-10"),
  pillar: "private-ai",
  format: "benchmark",
  shows: "One claim.",
  does_not_show: "What not to conclude.",
  limitations: "One machine.",
  tables: { speeds: structuredClone(SPEEDS) },
  chart: "speeds",
});
