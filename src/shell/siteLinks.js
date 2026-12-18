// One source for the shell links, copied verbatim from the live page (kenneth.masings.com).
// Rail, mobile dialog, top bar and footer all read from here so they cannot drift.

// Section links in page order. `number` is the rail and dialog index.
export const SECTION_LINKS = [
    { id: "story", label: "Story", number: "01" },
    { id: "work", label: "Work", number: "02" },
    { id: "how-i-work", label: "How I work", number: "03" },
    { id: "toolbelt", label: "Toolbelt", number: "04" },
    { id: "contact", label: "Contact", number: "05" },
];

// Relative on purpose: the live page links "cv.pdf" and the app always runs at "/".
export const CV_HREF = "cv.pdf";
export const EMAIL_HREF = "mailto:kennethmasing@gmail.com";
export const GITHUB_HREF = "https://github.com/kennmasing-zuitt";
export const LINKEDIN_HREF = "https://www.linkedin.com/in/kennmasing";
export const FIGMA_HREF = "https://www.figma.com/design/vBz92oszjc6LmBYQ8lDVmv";
export const SOURCE_HREF = "https://github.com/kennmasing-zuitt/portfolio-revamp";

// Icon sources are relative, as on the live page. Bound with :src so Vite leaves them alone.
export const FIGMA_ICON = "assets/icons/figma.svg";
export const SOCIALS = [
    { label: "GitHub", href: GITHUB_HREF, icon: "assets/icons/si-github.svg", external: true },
    {
        label: "LinkedIn",
        href: LINKEDIN_HREF,
        icon: "assets/icons/si-linkedin.svg",
        external: true,
    },
    { label: "Email", href: EMAIL_HREF, icon: "assets/icons/lucide-mail.svg", external: false },
];
