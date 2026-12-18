import { watch } from "vue";
import { useMediaQuery } from "./useMediaQuery.js";

// Reduced motion for the project videos (live site.js updateMotion).
//   videos: () => [<video>] (WorkSection.videos)
// Returns `posterOnly`, which WorkSection passes down: ProjectMedia then renders no `autoplay` and keeps the
// MP4 in `data-src`, so at mount nothing is requested and only the poster shows. When the preference changes
// at runtime, this runs after Vue has swapped those attributes and restarts each video's loading.
export function useReducedMotionVideos({ videos }) {
    const posterOnly = useMediaQuery("(prefers-reduced-motion: reduce)");

    watch(
        posterOnly,
        (reduced) => {
            for (const video of videos()) {
                if (reduced) {
                    // No source is left, so load() drops the media and the poster is what shows.
                    video.pause();
                    video.load();
                } else {
                    video.load();
                    // A blocked autoplay rejects; the poster simply stays.
                    video.play()?.catch(() => {});
                }
            }
        },
        { flush: "post" },
    );

    return { posterOnly };
}
