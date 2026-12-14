// Smooth anchor navigation is handled in CSS; this small script keeps the page easy to extend.
document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener('click', (event) => {
    const target = document.querySelector(link.getAttribute('href'));
    if (!target) event.preventDefault();
  });
});

const revealSelectors = [
  ".hero .eyebrow", ".hero h1", ".hero-bottom p",
  ".showreel-copy", ".showreel-placeholder", ".section-heading > div", ".section-heading > p",
  ".project-card", ".placeholder-note", ".more-strip", ".about-aside",
  ".about-grid>div:nth-child(2)", ".contact-section>.kicker", ".contact-section>h2",
  ".contact-actions", ".contact-section>.socials"
];
const revealTargets = revealSelectors.flatMap((selector) => [...document.querySelectorAll(`.home-page ${selector}`)]);
revealTargets.forEach((element) => {
  element.classList.add("scroll-reveal");
  const siblingIndex = [...element.parentElement.children].indexOf(element);
  element.style.setProperty("--reveal-delay", `${Math.max(0, siblingIndex) * 100}ms`);
});
if ("IntersectionObserver" in window) {
  const repeatRevealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      entry.target.classList.toggle("is-visible", entry.isIntersecting);
    });
  }, { threshold: 0.14, rootMargin: "160px 0px" });
  revealTargets.forEach((element) => repeatRevealObserver.observe(element));
} else {
  revealTargets.forEach((element) => element.classList.add("is-visible"));
}

if (document.body.classList.contains("home-page")) {
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  window.scrollTo(0, 0);
}

const heroArtwork = document.querySelector(".home-page .hero-artwork");
const heroSection = document.querySelector(".home-page .hero");
if (heroArtwork && heroSection && "IntersectionObserver" in window) {
  let lastHeroScrollY = window.scrollY;
  let heroScrollDirection = 0;
  let hasObservedHero = false;
  window.addEventListener("scroll", () => {
    const currentScrollY = window.scrollY;
    if (currentScrollY !== lastHeroScrollY) heroScrollDirection = currentScrollY < lastHeroScrollY ? -1 : 1;
    lastHeroScrollY = currentScrollY;
  }, { passive: true });
  const heroArtworkObserver = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      if (!hasObservedHero || heroScrollDirection < 0) heroArtwork.classList.add("is-entering");
    } else {
      heroArtwork.classList.remove("is-entering");
    }
    hasObservedHero = true;
  }, { threshold: 0.01 });
  heroArtworkObserver.observe(heroSection);
} else {
  heroArtwork?.classList.add("is-entering");
}

const backToTop = document.querySelector(".back-to-top");
backToTop?.addEventListener("click", () => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
});

document.querySelector(".page-back")?.addEventListener("click", () => {
  const fallback = document.querySelector(".page-back")?.dataset.fallback || "projects.html";
  const cameFromThisSite = document.referrer && new URL(document.referrer).origin === window.location.origin;
  if (cameFromThisSite && window.history.length > 1) window.history.back();
  else window.location.href = fallback;
});

document.querySelectorAll(".copy-email, .copy-contact").forEach((button) => {
  button.addEventListener("click", async () => {
    const email = button.dataset.copy;
    const originalLabel = button.textContent;
    try {
      await navigator.clipboard.writeText(email);
      button.textContent = "Copied";
    } catch {
      const field = document.createElement("textarea");
      field.value = email;
      field.setAttribute("readonly", "");
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.appendChild(field);
      field.select();
      const copied = document.execCommand("copy");
      field.remove();
      button.textContent = copied ? "Copied" : "Copy failed";
    }
    window.setTimeout(() => { button.textContent = originalLabel; }, 1600);
  });
});

const resumeDialog = document.querySelector(".resume-dialog");
const resumeImage = resumeDialog?.querySelector("img");
let resumeScrollPosition = { x: 0, y: 0 };
const restoreResumeScroll = () => {
  window.scrollTo({ left: resumeScrollPosition.x, top: resumeScrollPosition.y, behavior: "instant" });
};
let resumeZoom = 1;
let resumePanY = 0;
let resumeDragging = false;
let resumeDragMoved = false;
let resumeDragStartY = 0;
let resumePanStartY = 0;
const setResumeZoom = (zoom) => {
  resumeZoom = Math.min(3, Math.max(1, zoom));
  if (!resumeImage) return;
  if (resumeZoom === 1) resumePanY = 0;
  resumeImage.style.transform = `translateY(${resumePanY}px) scale(${resumeZoom})`;
  resumeImage.classList.toggle("is-zoomed", resumeZoom > 1);
  resumeImage.setAttribute("aria-label", `Resume preview, ${Math.round(resumeZoom * 100)} percent zoom`);
};
document.querySelector(".resume-link")?.addEventListener("click", (event) => {
  if (!resumeDialog?.showModal) return;
  event.preventDefault();
  resumeScrollPosition = { x: window.scrollX, y: window.scrollY };
  setResumeZoom(1);
  resumeDialog.showModal();
  restoreResumeScroll();
  requestAnimationFrame(restoreResumeScroll);
});
resumeImage?.addEventListener("click", (event) => {
  if (resumeDragMoved) {
    event.preventDefault();
    resumeDragMoved = false;
    return;
  }
  setResumeZoom(resumeZoom === 1 ? 1.6 : 1);
});
resumeImage?.addEventListener("pointerdown", (event) => {
  if (resumeZoom <= 1 || event.button !== 0) return;
  resumeDragging = true;
  resumeDragMoved = false;
  resumeDragStartY = event.clientY;
  resumePanStartY = resumePanY;
  resumeImage.classList.add("is-dragging");
  resumeImage.setPointerCapture(event.pointerId);
});
resumeImage?.addEventListener("pointermove", (event) => {
  if (!resumeDragging) return;
  const deltaY = event.clientY - resumeDragStartY;
  if (Math.abs(deltaY) > 3) resumeDragMoved = true;
  const maxPan = (resumeImage.offsetHeight * (resumeZoom - 1)) / 2;
  resumePanY = Math.max(-maxPan, Math.min(maxPan, resumePanStartY + deltaY));
  resumeImage.style.transform = `translateY(${resumePanY}px) scale(${resumeZoom})`;
});
const finishResumeDrag = () => {
  resumeDragging = false;
  resumeImage?.classList.remove("is-dragging");
};
resumeImage?.addEventListener("pointerup", finishResumeDrag);
resumeImage?.addEventListener("pointercancel", finishResumeDrag);
resumeImage?.addEventListener("wheel", (event) => {
  if (resumeZoom <= 1) return;
  event.preventDefault();
  const maxPan = (resumeImage.offsetHeight * (resumeZoom - 1)) / 2;
  resumePanY = Math.max(-maxPan, Math.min(maxPan, resumePanY - event.deltaY));
  resumeImage.style.transform = `translateY(${resumePanY}px) scale(${resumeZoom})`;
}, { passive: false });
resumeDialog?.querySelector(".resume-dialog-close")?.addEventListener("click", () => {
  setResumeZoom(1);
  resumeDialog.close();
});
resumeDialog?.addEventListener("click", (event) => {
  if (!event.target.closest("img, .resume-dialog-close, .resume-download")) {
    setResumeZoom(1);
    resumeDialog.close();
  }
});
resumeDialog?.addEventListener("close", restoreResumeScroll);

// Open linked project images in an accessible in-page lightbox.
const imageLightbox = document.createElement("dialog");
imageLightbox.className = "image-lightbox";
imageLightbox.setAttribute("aria-label", "Image preview");
imageLightbox.innerHTML = '<button class="image-lightbox-close" type="button" aria-label="Close image preview">×</button><img alt=""><p class="image-lightbox-caption"></p>';
document.body.appendChild(imageLightbox);
const lightboxImage = imageLightbox.querySelector("img");
const lightboxCaption = imageLightbox.querySelector(".image-lightbox-caption");
let lightboxScrollPosition = { x: 0, y: 0 };
const restoreLightboxScroll = () => {
  window.scrollTo({ left: lightboxScrollPosition.x, top: lightboxScrollPosition.y, behavior: "instant" });
};
imageLightbox.querySelector(".image-lightbox-close").addEventListener("click", () => imageLightbox.close());
imageLightbox.addEventListener("click", (event) => {
  if (!event.target.closest("img, .image-lightbox-close")) imageLightbox.close();
});
imageLightbox.addEventListener("close", restoreLightboxScroll);
document.addEventListener("click", (event) => {
  const link = event.target.closest("a[href]");
  if (!link || !link.querySelector("img")) return;
  const href = link.getAttribute("href");
  if (!/\.(?:avif|gif|jpe?g|png|webp|svg)(?:$|[?#])/i.test(href)) return;
  event.preventDefault();
  const thumbnail = link.querySelector("img");
  lightboxImage.src = link.href;
  lightboxImage.alt = thumbnail.alt || "Expanded project image";
  lightboxCaption.textContent = thumbnail.alt || "";
  lightboxScrollPosition = { x: window.scrollX, y: window.scrollY };
  imageLightbox.showModal();
  restoreLightboxScroll();
  requestAnimationFrame(restoreLightboxScroll);
});

// Keep category navigation fixed while swapping only the project panel.
document.querySelectorAll(".category-trigger").forEach((trigger) => {
  trigger.addEventListener("click", () => {
    document.querySelectorAll(".category-trigger").forEach((button) => {
      button.classList.remove("is-active");
      button.setAttribute("aria-pressed", "false");
    });
    document.querySelectorAll(".category-panel").forEach((panel) => {
      panel.hidden = true;
      panel.classList.remove("is-entering");
    });

    trigger.classList.add("is-active");
    trigger.setAttribute("aria-pressed", "true");
    const activePanel = document.getElementById(trigger.dataset.panel);
    activePanel.hidden = false;
    void activePanel.offsetWidth;
    activePanel.classList.add("is-entering");
    document.querySelector(".category-content").scrollTop = 0;
  });
});
