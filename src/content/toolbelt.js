// Toolbelt copy, verbatim from the live page (docs/migration/content-inventory.md, "Toolbelt"; markup in
// portfolio-revamp/site/index.html lines 919-1235). Four groups of six, in published order. Icon paths stay relative
// (assets/icons/...) as on live and point at public/assets/icons. `wordmark` adds the published class on the img
// (Express and Nginx are wide wordmarks); `parts` renders "Digital<wbr />Ocean" so the name may wrap there.
const icon = (file) => `assets/icons/${file}`;

export const TOOLBELT = {
    heading: "Toolbelt",
    groups: [
        {
            id: "frontend",
            title: "Frontend",
            tools: [
                { id: "nextjs", name: "Next.js", icon: icon("nextjs-icon.svg") },
                { id: "react", name: "React", icon: icon("react.svg") },
                { id: "vue", name: "Vue.js", icon: icon("vue.svg") },
                { id: "typescript", name: "TypeScript", icon: icon("typescript-icon.svg") },
                { id: "tailwind", name: "Tailwind", icon: icon("tailwindcss-icon.svg") },
                { id: "figma", name: "Figma", icon: icon("figma.svg") },
            ],
        },
        {
            id: "backend-data",
            title: "Backend & Data",
            tools: [
                { id: "nodejs", name: "Node.js", icon: icon("nodejs-icon.svg") },
                { id: "express", name: "Express", icon: icon("express.svg"), wordmark: true },
                { id: "graphql", name: "GraphQL", icon: icon("graphql.svg") },
                { id: "rest", name: "REST", icon: icon("ms-api.svg") },
                { id: "mongodb", name: "MongoDB", icon: icon("mongodb-icon.svg") },
                { id: "postgresql", name: "PostgreSQL", icon: icon("postgresql.svg") },
            ],
        },
        {
            id: "cloud-devops",
            title: "Cloud & DevOps",
            tools: [
                {
                    id: "digitalocean",
                    name: "DigitalOcean",
                    parts: ["Digital", "Ocean"],
                    icon: icon("digital-ocean.svg"),
                },
                { id: "gcp", name: "GCP", icon: icon("google-cloud.svg") },
                { id: "terraform", name: "Terraform", icon: icon("terraform-icon.svg") },
                { id: "docker", name: "Docker", icon: icon("docker-icon.svg") },
                { id: "nginx", name: "Nginx", icon: icon("nginx.svg"), wordmark: true },
                { id: "github-actions", name: "GitHub Actions", icon: icon("github-actions.svg") },
            ],
        },
        {
            id: "ai-automation",
            title: "AI & Automation",
            tools: [
                { id: "python", name: "Python", icon: icon("python.svg") },
                { id: "langgraph", name: "LangGraph", icon: icon("si-langgraph.svg") },
                { id: "claude", name: "Claude", icon: icon("claude-icon.svg") },
                { id: "codex", name: "Codex", icon: icon("openai-icon.svg") },
                { id: "slack", name: "Slack", icon: icon("slack-icon.svg") },
                { id: "jira", name: "Jira", icon: icon("jira.svg") },
            ],
        },
    ],
};
