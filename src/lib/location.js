// Unknown-URL handling for the single-page shell (PVUE-3).
// The live site serves one page at "/". Any other path is folded back to "/" instead of
// getting a page of its own. A hash survives only if it names a published section.

export const SECTION_IDS = ["top", "main", "story", "work", "how-i-work", "toolbelt", "contact"];

// Returns the URL to replace the current one with ("/" or "/#section"), or null when the
// path is already "/" ("/index.html" and every other path are replaced). Unknown hashes on
// "/" are left alone (native browser behavior).
export function normalizeLocation(pathname, hash = "") {
    if (pathname === "/") return null;
    const id = hash.replace(/^#/, "");
    const keep = SECTION_IDS.includes(id) ? `#${id}` : "";
    return `/${keep}`;
}
