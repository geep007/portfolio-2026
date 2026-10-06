/* ---------------------------------------------------------------------------
   Media controls.

   Every looping clip on the site sits in a [data-media] wrapper with a visible
   play/pause button, and optionally a sound button. The buttons never guess:
   their labels are written from the video's own play / pause / volumechange /
   error events, so a refused autoplay or a failed play request shows up as
   "Play", not as a pause button over a still poster.

   - Clips autoplay muted, only near the viewport, and pause off-screen.
   - A clip the visitor paused stays paused. Scrolling back past it does not
     restart it; only the button does.
   - Reduced motion: nothing autoplays. The poster stands, and the button
     plays it on request.
--------------------------------------------------------------------------- */

const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

type Clip = {
  root: HTMLElement;
  video: HTMLVideoElement;
  toggle: HTMLButtonElement | null;
  sound: HTMLButtonElement | null;
  /** The visitor pressed pause. Autoplay must leave it alone. */
  userPaused: boolean;
  inView: boolean;
  failed: boolean;
};

function setLabel(button: HTMLButtonElement, text: string, label: string) {
  const el = button.querySelector<HTMLElement>("[data-media-text]");
  if (el) el.textContent = text;
  button.setAttribute("aria-label", label);
}

function sync(clip: Clip) {
  const { video, toggle, sound, root } = clip;
  const playing = !video.paused && !video.ended;
  root.dataset.state = clip.failed ? "error" : playing ? "playing" : "paused";

  if (toggle) {
    if (clip.failed) {
      setLabel(toggle, "Unavailable", "Video unavailable");
      toggle.disabled = true;
    } else {
      setLabel(toggle, playing ? "Pause" : "Play", playing ? "Pause video" : "Play video");
    }
  }

  const cursorText = root.querySelector<HTMLElement>("[data-media-cursor-text]");
  if (cursorText) cursorText.textContent = clip.failed ? "Unavailable" : playing ? "Pause" : "Play";

  if (sound) {
    sound.setAttribute("aria-pressed", String(!video.muted));
    const el = sound.querySelector<HTMLElement>("[data-media-text]");
    if (el) el.textContent = video.muted ? "Sound off" : "Sound on";
  }
}

function attempt(clip: Clip) {
  // play() rejects when autoplay is refused or the source can't load. Either
  // way the events below leave the label on "Play", which is the truth.
  clip.video.play().catch(() => sync(clip));
}

function initClip(root: HTMLElement): Clip | null {
  const video = root.querySelector<HTMLVideoElement>("video");
  if (!video) return null;

  const clip: Clip = {
    root,
    video,
    toggle: root.querySelector<HTMLButtonElement>("[data-media-toggle]"),
    sound: root.querySelector<HTMLButtonElement>("[data-media-sound]"),
    userPaused: false,
    inView: false,
    failed: false,
  };

  // The markup ships with autoplay off; this script decides. Under reduced
  // motion it never turns on.
  video.autoplay = false;
  video.muted = true;

  ["play", "playing", "pause", "ended", "volumechange"].forEach((type) =>
    video.addEventListener(type, () => sync(clip)),
  );

  // A source that fails to load reports on the <source>, not the <video>.
  const onError = () => {
    clip.failed = true;
    sync(clip);
  };
  video.addEventListener("error", onError);
  video.querySelectorAll("source").forEach((s, i, all) => {
    // Only the last source failing means the clip has nothing left to try.
    if (i === all.length - 1) s.addEventListener("error", onError);
  });

  clip.toggle?.addEventListener("click", () => {
    if (clip.failed) return;
    if (video.paused || video.ended) {
      clip.userPaused = false;
      attempt(clip);
    } else {
      clip.userPaused = true;
      video.pause();
    }
  });

  clip.sound?.addEventListener("click", () => {
    video.muted = !video.muted;
    // Unmuting a paused clip means "let me hear it", and the click is the
    // gesture that makes unmuted playback allowed.
    if (!video.muted && video.paused) {
      clip.userPaused = false;
      attempt(clip);
    }
  });

  // A surface clip (the showreel) also toggles from a click anywhere on the
  // frame, with a label that follows the pointer to say so.
  if (root.hasAttribute("data-media-surface")) initSurface(clip);

  sync(clip);
  return clip;
}

const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

function initSurface(clip: Clip) {
  const { root, video } = clip;
  const cursor = root.querySelector<HTMLElement>("[data-media-cursor]");

  root.addEventListener("click", (event) => {
    // The real buttons handle themselves.
    if ((event.target as Element).closest("button, a")) return;
    if (clip.failed) return;
    if (video.paused || video.ended) {
      clip.userPaused = false;
      attempt(clip);
    } else {
      clip.userPaused = true;
      video.pause();
    }
  });

  if (!cursor || !finePointer.matches) return;

  const place = (event: PointerEvent) => {
    const rect = root.getBoundingClientRect();
    const overControl = !!(event.target as Element).closest("button, a");
    cursor.classList.toggle("is-shown", !overControl);
    cursor.style.transform = `translate3d(${event.clientX - rect.left}px, ${event.clientY - rect.top}px, 0)`;
  };

  root.addEventListener("pointermove", (event) => {
    if (event.pointerType === "mouse") place(event);
  });
  root.addEventListener("pointerleave", () => cursor.classList.remove("is-shown"));
}

function boot() {
  const clips = Array.from(document.querySelectorAll<HTMLElement>("[data-media]"))
    .map(initClip)
    .filter((c): c is Clip => c !== null);
  if (!clips.length) return;

  const byVideo = new Map(clips.map((c) => [c.video, c]));

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const clip = byVideo.get(entry.target as HTMLVideoElement);
        if (!clip) continue;
        clip.inView = entry.isIntersecting;
        if (entry.isIntersecting) {
          if (!clip.userPaused && !reduced.matches && !document.hidden) attempt(clip);
        } else if (!clip.video.paused) {
          // Off-screen decode is wasted battery. This pause isn't the
          // visitor's, so it doesn't set userPaused.
          clip.video.pause();
        }
      }
    },
    { rootMargin: "200px 0px", threshold: 0.15 },
  );

  clips.forEach((clip) => observer.observe(clip.video));

  document.addEventListener("visibilitychange", () => {
    clips.forEach((clip) => {
      if (document.hidden) {
        if (!clip.video.paused) clip.video.pause();
      } else if (clip.inView && !clip.userPaused && !reduced.matches) {
        attempt(clip);
      }
    });
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot, { once: true });
} else {
  boot();
}
