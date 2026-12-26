const reel = document.querySelector(".hero-reel video");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const playReel = document.querySelector(".reel-play");
if (reel && playReel) {
  reel.controls = false;
  playReel.hidden = false;
  playReel.addEventListener("click", () => {
    playReel.hidden = true;
    reel.controls = true;
    reel.focus({ preventScroll: true });
    // Keep native controls available if playback is interrupted.
    reel.play().catch(() => {});
  }, { once: true });
}

if (reel && "IntersectionObserver" in window) {
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) reel.pause();
  }).observe(reel);
}

const gallery = document.querySelector(".gallery");

if (gallery) {
  const slides = [...gallery.querySelectorAll(".stage-frame img")];
  const tabsWrap = gallery.querySelector(".showcase-tabs");
  const tabs = [...gallery.querySelectorAll(".tab")];
  const chips = [...document.querySelectorAll(".vehicle-chip")];
  const vehicleEl = gallery.querySelector(".vehicle");
  const captionEl = gallery.querySelector(".slide-caption");
  const controlsEl = gallery.querySelector(".controls");
  const playbackBtn = gallery.querySelector("#playback");
  const prevBtn = gallery.querySelector("#previous");
  const nextBtn = gallery.querySelector("#next");

  const DURATION = 6000;
  let current = 0;
  let playing = !reducedMotion.matches;
  let inView = false;
  let timer = null;

  function restartProgressAnimation(tab) {
    const bar = tab.querySelector(".tab-bar");
    if (!bar) return;
    bar.style.animation = "none";
    // Trigger reflow so the 6s progress bar restarts cleanly
    void bar.offsetWidth;
    bar.style.animation = "";
  }

  function renderSlide(nextIndex) {
    const target = (nextIndex + slides.length) % slides.length;
    slides.forEach((img, idx) => {
      const active = idx === target;
      img.classList.toggle("is-active", active);
      img.hidden = !active;
    });

    tabs.forEach((tab, idx) => {
      const active = idx === target;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", active ? "true" : "false");
      if (active) restartProgressAnimation(tab);
    });

    chips.forEach((chip) => {
      const chipIdx = Number(chip.dataset.jump);
      chip.classList.toggle("is-current", chipIdx === target);
    });

    current = target;
    const slide = slides[current];
    if (vehicleEl) vehicleEl.textContent = slide.dataset.vehicle || "";
    if (captionEl) captionEl.textContent = slide.dataset.caption || "";
  }

  function schedule() {
    clearInterval(timer);
    const activePlay = playing && inView && !document.hidden;
    gallery.classList.toggle("is-playing", activePlay);
    if (playbackBtn) {
      playbackBtn.textContent = playing ? "Pause" : "Play";
      playbackBtn.setAttribute("aria-label", playing ? "Pause slideshow" : "Play slideshow");
    }
    if (tabs[current]) restartProgressAnimation(tabs[current]);
    if (activePlay) {
      timer = setInterval(() => renderSlide(current + 1), DURATION);
    }
  }

  function jumpTo(index, pauseAuto = true) {
    if (pauseAuto) playing = false;
    renderSlide(index);
    schedule();
  }

  if (slides.length > 1) {
    if (controlsEl) controlsEl.hidden = false;
    if (tabsWrap) tabsWrap.hidden = false;

    playbackBtn?.addEventListener("click", () => {
      playing = !playing;
      schedule();
    });

    prevBtn?.addEventListener("click", () => jumpTo(current - 1, true));
    nextBtn?.addEventListener("click", () => jumpTo(current + 1, true));

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const idx = Number(tab.dataset.index);
        jumpTo(idx, true);
      });
    });

    chips.forEach((chip) => {
      chip.addEventListener("click", () => {
        const idx = Number(chip.dataset.jump);
        jumpTo(idx, true);
        reel?.pause();
        gallery.focus({ preventScroll: true });
        gallery.scrollIntoView({ block: "start" });
      });
    });

    gallery.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        jumpTo(current + 1, true);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        jumpTo(current - 1, true);
      }
    });

    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      schedule();
    }).observe(gallery);
    document.addEventListener("visibilitychange", schedule);
    renderSlide(0);
    schedule();
  }
}

// The links still open the clips directly in browsers without dialog support.
const viewer = document.querySelector("#ride-viewer");
if (viewer?.showModal) {
  const clip = viewer.querySelector("video");
  document.querySelectorAll(".ride-choice").forEach(link => {
    link.addEventListener("click", event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      reel?.pause();
      viewer.querySelector("h3").textContent = link.textContent.trim();
      clip.poster = link.querySelector("img").src;
      clip.src = link.href;
      viewer.showModal();
      clip.play().catch(() => {}); // Native controls remain available.
    });
  });
  viewer.querySelector("button").addEventListener("click", () => viewer.close());
  viewer.addEventListener("click", event => {
    if (event.target === viewer) viewer.close();
  });
  viewer.addEventListener("close", () => {
    clip.pause();
    clip.removeAttribute("src");
    clip.load();
  });
}
