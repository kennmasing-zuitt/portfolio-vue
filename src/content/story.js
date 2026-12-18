// Story copy, verbatim from the live page (docs/migration/content-inventory.md, "Story").
// "Masing’s" uses U+2019 and "2021 – 2025" an en dash, as published.
export const TIMELINE = [
    { year: "2013", title: "BS Architecture, UST", detail: "Top of class" },
    { year: "2015", title: "Licensed architect", detail: "PRC" },
    { year: "2019", title: "Zuitt bootcamp", detail: "Full-stack" },
    { year: "2021", title: "Theoria Medical", detail: "Developer to tech lead" },
    { year: "2026", title: "Masing’s + Agentic Loop", detail: "Platform + AI agents" },
];

export const EXPERIENCE = {
    id: "experience-theoria",
    label: "Experience · 2021 – 2025",
    title: "Theoria Medical",
    subtitle: "Developer to tech lead · ChartEasy, a clinical charting web app",
    columns: [
        {
            heading: "Led",
            items: [
                "A team of 5 full-stack developers.",
                "Sprint planning with the technical project manager: upcoming features, ticket requirements, assignments and progress.",
                "Guidance on an ICD-10 code cache: LLM suggestions are stored, so repeat lookups skip the model call.",
            ],
        },
        {
            heading: "Shipped",
            items: [
                "wRVU metrics for 500+ providers at 100+ US facilities: each sees their patient encounters and the wRVU that sets their pay.",
                "Provider clinical dashboard: the day's schedule, encounters and chronic care encounters by status.",
            ],
        },
        {
            heading: "Ran",
            items: [
                "Production release at the end of every 2-week sprint.",
                "On-call for production outages.",
            ],
        },
    ],
};
