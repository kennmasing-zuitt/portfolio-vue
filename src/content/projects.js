// Work copy, verbatim from the live page (docs/migration/content-inventory.md, "Work").
// Straight apostrophes ("Masing's", "owner's") and "&" are as published; "2026 – now" uses an en dash.
// Paths stay relative (assets/...) as on live. No card is hidden on live, so there is no hidden flag.
const OPEN = "assets/icons/ms-open-in-new.svg";
const CODE = "assets/icons/ms-code.svg";
const FIGMA = "assets/icons/figma.svg";
const SERVER = "assets/icons/ms-dns.svg";

const video = (name, height = 364) => ({
    type: "video",
    src: `assets/media/${name}.mp4`,
    poster: `assets/media/${name}-poster.jpg`,
    width: 560,
    height,
});

const PROJECTS = [
    {
        id: "masings-business-platform",
        number: "_01",
        year: "2026 – now",
        title: "Masing's Business Platform",
        description:
            "Staff app, GraphQL API and booking site, deployed per client with one command.",
        delivery: { strong: "6 DAYS", label: "POS MVP to production" },
        chips: ["Next.js", "GraphQL", "Terraform"],
        status: "Live in 3 branches",
        media: video("staging-hub"),
        links: [
            {
                label: "Inspect demo (login on request): Masing's Business Platform",
                href: "https://staging-hub.masings.com/",
                icon: OPEN,
            },
        ],
    },
    {
        id: "agentic-loop",
        number: "_02",
        year: "2026",
        title: "Agentic Loop",
        description:
            "An AI software factory: Slack request in, reviewed pull request out, with a human approval at each gate. Private repo.",
        delivery: null,
        chips: ["LangGraph", "Claude API", "Postgres"],
        status: "In progress",
        media: {
            type: "image",
            src: "assets/media/agentic-loop-diagram.webp",
            alt: "Agentic Loop multi-agent architecture diagram",
            width: 1600,
            height: 1000,
            loading: "lazy",
        },
        links: [
            {
                label: "Full diagram: Agentic Loop",
                href: "assets/media/agentic-loop-diagram-full.png",
                icon: OPEN,
            },
        ],
    },
    {
        id: "hollow-hall",
        number: "_03",
        year: "2026",
        title: "Hollow Hall",
        description:
            "Event booking app with events, VIP tickets, checkout and an admin area. Runs on demo data until the Express API ships.",
        delivery: null,
        chips: ["Vue.js", "Express", "TypeScript"],
        status: "Build ongoing",
        media: video("hollow-hall"),
        links: [
            {
                label: "Figma design: Hollow Hall",
                href: "https://www.figma.com/design/Slqy7eXUPG4SayBfH5s7z7",
                icon: FIGMA,
            },
            {
                label: "Inspect demo: Hollow Hall",
                href: "https://hollowhall.masings.com/",
                icon: OPEN,
            },
            {
                label: "Client source code: Hollow Hall",
                href: "https://github.com/kennmasing-zuitt/hollow-hall-client",
                icon: CODE,
            },
            {
                label: "Server source code: Hollow Hall",
                href: "https://github.com/kennmasing-zuitt/event-booking-system-server",
                icon: SERVER,
            },
        ],
    },
    {
        id: "kisetsu-spa",
        number: "_04",
        year: "2026",
        title: "Kisetsu Spa",
        description: "Client site built from the owner's Figma design.",
        delivery: null,
        chips: ["HTML", "CSS", "Figma"],
        status: "Live",
        media: video("kisetsu-spa"),
        links: [
            {
                label: "Inspect demo: Kisetsu Spa",
                href: "https://kisetsuspa.masings.com/",
                icon: OPEN,
            },
            {
                label: "Source code: Kisetsu Spa",
                href: "https://github.com/kennmasing-zuitt/kisetsuspa-web",
                icon: CODE,
            },
        ],
    },
    {
        id: "hiraya",
        number: "_05",
        year: "2026",
        title: "Hiraya",
        description: "Booking site for a made-up Philippine airline.",
        delivery: null,
        chips: ["HTML", "CSS", "Bootstrap 5"],
        status: "Live",
        media: video("hiraya", 307),
        links: [
            {
                label: "Figma design: Hiraya",
                href: "https://www.figma.com/design/rdM885pLqrH995q4N2ArD2",
                icon: FIGMA,
            },
            {
                label: "Inspect demo: Hiraya",
                href: "https://airline-booking-system.masings.com/",
                icon: OPEN,
            },
            {
                label: "Source code: Hiraya",
                href: "https://github.com/kennmasing-zuitt/airline-booking-system",
                icon: CODE,
            },
        ],
    },
    {
        id: "altmobility",
        number: "_06",
        year: "2019",
        title: "AltMobility",
        description: "Static site for a Filipino commuter advocacy group.",
        delivery: null,
        chips: ["HTML", "Sass", "Bootstrap"],
        status: "Live",
        media: video("altmobility"),
        links: [
            {
                label: "Inspect demo: AltMobility",
                href: "https://altmobility.masings.com/",
                icon: OPEN,
            },
            {
                label: "Source code: AltMobility",
                href: "https://github.com/kennmasing-zuitt/b40-capstone1-revamp",
                icon: CODE,
            },
        ],
    },
];

const byId = (id) => PROJECTS.find((p) => p.id === id);

export const WORK = {
    heading: "Selected work",
    meta: "98 ticketed PRs shipped",
    featured: byId("masings-business-platform"),
    groups: [
        {
            label: "In progress",
            row: "two",
            projects: [byId("agentic-loop"), byId("hollow-hall")],
        },
        {
            label: "Client & early work",
            row: "three",
            projects: [byId("kisetsu-spa"), byId("hiraya"), byId("altmobility")],
        },
    ],
};
