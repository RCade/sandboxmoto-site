const reel = document.querySelector(".hero-reel video");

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

// The links still open the clips directly in browsers without dialog support.
const viewer = document.querySelector("#ride-viewer");
if (viewer?.showModal) {
  const clip = viewer.querySelector("video");
  const rides = [...document.querySelectorAll(".ride-choice")];
  document.querySelectorAll(".ride-choice, .vehicle-chip").forEach(link => {
    const ride = rides.find(card => card.href === link.href);
    if (!ride) return;
    link.addEventListener("click", event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      reel?.pause();
      viewer.querySelector("h3").textContent = ride.textContent.trim();
      clip.poster = ride.querySelector("img").src;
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
