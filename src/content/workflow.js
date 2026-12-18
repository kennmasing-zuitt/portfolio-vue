// How I work copy and diagram data, verbatim from the live page (docs/migration/content-inventory.md,
// "How I work"; markup in portfolio-revamp/site/index.html lines 708-918). One list drives the desktop SVG,
// the mobile list and the screen-reader list, so a step is written once.

export const HOW = {
    label: "How I work",
    meta: "Sheet 03 / 05",
    heading: "AI does the legwork.",
    statement: { lead: "I make the ", em: "CALLS" },
    title: "Two lanes: human decisions and AI legwork",
    desc: "Eleven steps from Slack request to handover. Human approval gates at plan, merge and deploy.",
};

// Lanes: rect y (x 1, width 958, height 144, rx 12) and the name's y (x 20). `name` also feeds .workflow-lane-labels.
export const LANES = [
    { id: "me", name: "ME", y: 20, nameY: 48 },
    { id: "ai", name: "AI", y: 190, nameY: 218 },
];

// kind: node class (me | ai | gate | loop); the number text class is `<kind>-text`.
// cx, cy: node centre (the shadow is offset by 4, 4). labelY: y of the first label line (second line dy 17).
// lines: label lines in the SVG; the mobile and sr-only lists use lines joined by a space.
// tag and mobileClass: the mobile row's .label text and its classes. A "gate" step reads "Human approval: " to a
// screen reader.
export const STEPS = [
    {
        id: "slack-request",
        num: "01",
        kind: "me",
        cx: 116,
        cy: 92,
        labelY: 39,
        lines: ["Message the", "AI in Slack"],
        tag: "ME",
        mobileClass: "me human",
    },
    {
        id: "jira-ticket",
        num: "02",
        kind: "ai",
        cx: 194,
        cy: 262,
        labelY: 306,
        lines: ["AI opens the", "Jira ticket"],
        tag: "AI",
        mobileClass: "ai machine",
    },
    {
        id: "plan-recap",
        num: "03",
        kind: "ai",
        cx: 272,
        cy: 262,
        labelY: 306,
        lines: ["AI recaps the", "plan"],
        tag: "AI",
        mobileClass: "ai machine",
    },
    {
        id: "approve-plan",
        num: "04",
        kind: "gate",
        cx: 350,
        cy: 92,
        labelY: 39,
        lines: ["I approve"],
        tag: "ME",
        mobileClass: "gate human",
    },
    {
        id: "code-and-tests",
        num: "05",
        kind: "ai",
        cx: 428,
        cy: 262,
        labelY: 306,
        lines: ["AI codes +", "tests"],
        tag: "AI",
        mobileClass: "ai machine",
    },
    {
        id: "second-review",
        num: "06",
        kind: "ai",
        cx: 506,
        cy: 262,
        labelY: 306,
        lines: ["Second model", "reviews"],
        tag: "AI",
        mobileClass: "ai machine",
        labelClass: "step-06-two",
    },
    {
        id: "approve-merge",
        num: "07",
        kind: "gate",
        cx: 584,
        cy: 177,
        labelY: 124,
        lines: ["Merge on my", "approval"],
        tag: "ME + AI",
        mobileClass: "gate shared",
    },
    {
        id: "approve-deploy",
        num: "08",
        kind: "gate",
        cx: 662,
        cy: 177,
        labelY: 124,
        lines: ["Deploy on my", "go"],
        tag: "ME + AI",
        mobileClass: "gate shared",
    },
    {
        id: "documentation",
        num: "09",
        kind: "ai",
        cx: 740,
        cy: 262,
        labelY: 306,
        lines: ["Documentation"],
        tag: "AI",
        mobileClass: "ai machine",
    },
    {
        id: "handover",
        num: "10",
        kind: "ai",
        cx: 818,
        cy: 262,
        labelY: 226,
        lines: ["AI handover"],
        tag: "AI",
        mobileClass: "ai machine",
    },
    {
        id: "repeat",
        num: "11",
        kind: "loop",
        cx: 896,
        cy: 262,
        labelY: 306,
        lines: ["Repeat"],
        tag: "LOOP",
        mobileClass: "loop machine",
    },
];

// Brackets under the diagram run from x to `end` at y 365; `firstStep` is the step a mobile phase heading precedes.
export const PHASES = [
    {
        id: "plan",
        name: "PLAN",
        mobile: "Plan",
        sub: "Scope before any code",
        x: 92,
        end: 372,
        firstStep: "slack-request",
    },
    {
        id: "build",
        name: "BUILD",
        mobile: "Build",
        sub: "Code, then a second opinion",
        x: 404,
        end: 606,
        firstStep: "code-and-tests",
    },
    {
        id: "ship",
        name: "SHIP",
        mobile: "Ship",
        sub: "Release and hand over",
        x: 638,
        end: 918,
        firstStep: "approve-deploy",
    },
];

export const STATS = [
    { value: "98", label: "Ticketed PRs" },
    { value: "3", label: "Approval gates" },
    { value: "2", label: "AI models" },
];

// Connector through every node centre, in order: "M116 92 L194 262 ...".
export const WORKFLOW_PATH = STEPS.map((s, i) => `${i ? "L" : "M"}${s.cx} ${s.cy}`).join(" ");

// Phase bracket: a tick down, a bar and a tick down at the other end.
export const phasePath = (phase) => `M${phase.x} 365v16m0 -8H${phase.end}m0 -8v16`;

// What a screen reader gets (and the mobile row's text): the label lines on one line.
export const stepText = (step) => step.lines.join(" ");
export const stepSrText = (step) =>
    (step.kind === "gate" ? "Human approval: " : "") + stepText(step);
