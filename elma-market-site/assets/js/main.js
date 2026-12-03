const config = {
  appReleased: false,
  appStoreUrls: {
    ios: "https://apps.apple.com/tr/app/elma-gelsin/idXXXXXXXXX",
    android: "https://play.google.com/store/apps/details?id=com.elmamarket.gelsin",
  },
  slideInterval: 6000,
  counterDuration: 1600,
  heroPlaybackRate: 0.85,
};

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

function lockScroll(locked) {
  document.body.classList.toggle("is-locked", locked);
}

function initHeader() {
  const header = $("#site-header");
  const nav = $("#site-nav");
  const toggle = $("#menu-toggle");

  const setMenuOpen = (open) => {
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Menüyü kapat" : "Menüyü aç");
    lockScroll(open);
  };

  toggle.addEventListener("click", () => setMenuOpen(!nav.classList.contains("is-open")));
  $$("a", nav).forEach((link) => link.addEventListener("click", () => setMenuOpen(false)));

  const updateOnScroll = () => {
    header.classList.toggle("is-scrolled", window.scrollY > 10);
    header.classList.toggle("is-compact", window.scrollY > 38);
  };

  window.addEventListener("scroll", updateOnScroll, { passive: true });
  updateOnScroll();
}

function initHeroSlider() {
  const slides = $$(".hero__slide");
  const dotsContainer = $("#hero-dots");
  if (!slides.length || !dotsContainer) return;
  let current = 0;
  let timer;

  const dots = slides.map((_, index) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.setAttribute("aria-label", `Slayt ${index + 1}`);
    dot.addEventListener("click", () => goTo(index, true));
    dotsContainer.append(dot);
    return dot;
  });

  function goTo(index, userInitiated = false) {
    current = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => slide.classList.toggle("is-active", i === current));
    dots.forEach((dot, i) => dot.classList.toggle("is-active", i === current));
    if (userInitiated) restart();
  }

  function restart() {
    clearInterval(timer);
    timer = setInterval(() => goTo(current + 1), config.slideInterval);
  }

  $("#hero-prev").addEventListener("click", () => goTo(current - 1, true));
  $("#hero-next").addEventListener("click", () => goTo(current + 1, true));

  goTo(0);
  restart();
}

function initHeroVideo() {
  const video = $("#hero-video");
  const saveData = navigator.connection?.saveData === true;

  if (!video || prefersReducedMotion || saveData) return;

  const start = () => {
    video.src = video.dataset.src;
    video.defaultPlaybackRate = config.heroPlaybackRate;
    video.playbackRate = config.heroPlaybackRate;
    video.play().catch(() => {});
  };
  if (document.readyState === "complete") {
    start();
  } else {
    window.addEventListener("load", start, { once: true });
  }
}

function initTabs() {
  $$("[data-tabs]").forEach((tabs) => {
    const buttons = $$('[role="tab"]', tabs);
    const panels = $$('[role="tabpanel"]', tabs);

    const select = (button) => {
      buttons.forEach((item) => {
        const selected = item === button;
        item.setAttribute("aria-selected", String(selected));
        item.tabIndex = selected ? 0 : -1;
      });
      panels.forEach((panel) => {
        panel.hidden = panel.id !== button.getAttribute("aria-controls");
      });
    };

    buttons.forEach((button, index) => {
      button.addEventListener("click", () => select(button));
      button.addEventListener("keydown", (event) => {
        if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
        const step = event.key === "ArrowRight" ? 1 : -1;
        const next = buttons[(index + step + buttons.length) % buttons.length];
        next.focus();
        select(next);
      });
    });
  });
}

function animateCounter(element) {
  const target = Number(element.dataset.count);
  const useGrouping = !element.hasAttribute("data-count-plain");
  const start = performance.now();

  const render = (value) => {
    element.textContent = useGrouping ? value.toLocaleString("tr-TR") : String(value);
  };

  if (prefersReducedMotion) {
    render(target);
    return;
  }

  const tick = (now) => {
    const progress = Math.min((now - start) / config.counterDuration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    render(Math.round(target * eased));
    if (progress < 1) requestAnimationFrame(tick);
  };

  requestAnimationFrame(tick);
}

function initRevealOnScroll() {
  const targets = $$(".reveal, .reveal-wipe");
  const counters = $$("[data-count]");

  if (!("IntersectionObserver" in window)) {
    targets.forEach((target) => target.classList.add("is-visible"));
    counters.forEach(animateCounter);
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        $$("[data-count]", entry.target).forEach(animateCounter);
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.15 }
  );

  targets.forEach((target) => observer.observe(target));
}

function initAppLinks() {
  const modal = $("#app-modal");

  const openModal = () => {
    modal.hidden = false;
    $(".modal__close", modal).focus();
  };
  const closeModal = () => {
    modal.hidden = true;
  };

  $$("[data-store]").forEach((link) => {
    if (config.appReleased) {
      link.href = config.appStoreUrls[link.dataset.store];
      link.target = "_blank";
      link.rel = "noopener";
      return;
    }
    link.classList.add("is-disabled");
    link.setAttribute("aria-disabled", "true");
    link.addEventListener("click", (event) => event.preventDefault());
  });

  if (!modal) return;

  $$("[data-app-preview]").forEach((device) => {
    device.addEventListener("click", () => {
      if (!config.appReleased) {
        openModal();
        return;
      }
      const platform = /iPhone|iPad|iPod/i.test(navigator.userAgent)
        ? "ios"
        : /Android/i.test(navigator.userAgent)
          ? "android"
          : null;
      if (platform) {
        window.location.href = config.appStoreUrls[platform];
      } else {
        openModal();
      }
    });
  });

  $(".modal__close", modal).addEventListener("click", closeModal);
  modal.addEventListener("click", (event) => {
    if (event.target === modal) closeModal();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !modal.hidden) closeModal();
  });
}

function initLightbox() {
  const lightbox = $("#lightbox");
  if (!lightbox) return;
  const image = $(".lightbox__image", lightbox);
  const videoContainer = $(".lightbox__video", lightbox);
  const title = $(".lightbox__title", lightbox);
  const counter = $(".lightbox__counter", lightbox);
  let images = [];
  let index = 0;

  const show = (nextIndex) => {
    index = (nextIndex + images.length) % images.length;
    image.src = images[index];
    counter.textContent = images.length > 1 ? `${index + 1} / ${images.length}` : "";
  };

  const open = ({ caption, isVideo }) => {
    title.textContent = caption;
    lightbox.classList.toggle("is-video", isVideo);
    lightbox.classList.toggle("is-single", isVideo || images.length < 2);
    lightbox.hidden = false;
    lockScroll(true);
    $(".lightbox__close", lightbox).focus();
  };

  const close = () => {
    lightbox.hidden = true;
    lightbox.classList.remove("is-video");
    videoContainer.replaceChildren();
    lockScroll(false);
  };

  $$("[data-gallery]").forEach((trigger) => {
    trigger.addEventListener("click", () => {
      images = trigger.dataset.gallery.split(",").map((src) => src.trim());
      image.alt = trigger.dataset.caption;
      show(0);
      open({ caption: trigger.dataset.caption, isVideo: false });
    });
  });

  $$("[data-video]").forEach((trigger) => {
    trigger.addEventListener("click", () => {
      const frame = document.createElement("iframe");
      frame.src = `https://www.youtube-nocookie.com/embed/${trigger.dataset.video}?autoplay=1&rel=0`;
      frame.title = trigger.dataset.caption;
      frame.allow = "autoplay; encrypted-media; picture-in-picture";
      frame.allowFullscreen = true;
      videoContainer.replaceChildren(frame);
      counter.textContent = "";
      open({ caption: trigger.dataset.caption, isVideo: true });
    });
  });

  $(".lightbox__close", lightbox).addEventListener("click", close);
  $(".lightbox__nav--prev", lightbox).addEventListener("click", () => show(index - 1));
  $(".lightbox__nav--next", lightbox).addEventListener("click", () => show(index + 1));
  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) close();
  });

  document.addEventListener("keydown", (event) => {
    if (lightbox.hidden) return;
    if (event.key === "Escape") close();
    if (lightbox.classList.contains("is-single")) return;
    if (event.key === "ArrowLeft") show(index - 1);
    if (event.key === "ArrowRight") show(index + 1);
  });
}

function initStoreLocator() {
  const cards = $$("[data-store-card]");
  const map = $("#store-map");
  const directions = $("#store-map-directions");
  if (!cards.length || !map) return;

  const select = (card) => {
    cards.forEach((item) => {
      const active = item === card;
      item.classList.toggle("is-active", active);
      $(".store-card__select", item).setAttribute("aria-pressed", String(active));
    });
    map.src = card.dataset.mapSrc;
    directions.href = card.dataset.directions;
    if (window.matchMedia("(max-width: 960px)").matches) {
      map.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "center" });
    }
  };

  cards.forEach((card) => {
    $(".store-card__select", card).addEventListener("click", () => select(card));
  });
}

function initApplicationForm() {
  const modal = $("#application-modal");
  const form = $("#application-form");
  if (!modal || !form) return;

  const formView = $("[data-application-form-view]", modal);
  const successView = $("[data-application-success-view]", modal);
  const errorBox = $(".application__error", form);
  const submitButton = $(".application__submit", form);
  const maxFileSize = 5 * 1024 * 1024;
  const allowedExtensions = ["pdf", "doc", "docx", "jpg", "jpeg", "png"];

  const open = (view = "form") => {
    formView.hidden = view !== "form";
    successView.hidden = view !== "success";
    modal.hidden = false;
    lockScroll(true);
    const focusTarget = view === "form" ? $("#apply-name", form) : $("[data-close-application]", successView);
    focusTarget?.focus();
  };

  const close = () => {
    modal.hidden = true;
    lockScroll(false);
  };

  const showError = (message) => {
    errorBox.textContent = message;
    errorBox.hidden = !message;
  };

  const validate = () => {
    $$(".is-invalid", form).forEach((item) => item.classList.remove("is-invalid"));
    const invalid = $$("[required]", form).filter((input) => !input.checkValidity());
    invalid.forEach((input) => input.closest(".field, .consent")?.classList.add("is-invalid"));

    if (invalid.length) {
      const consentMissing = invalid.some((input) => input.type === "checkbox");
      return consentMissing && invalid.length === 1
        ? "Devam etmek için onay kutusunu işaretleyin."
        : "Lütfen işaretli alanları eksiksiz doldurun.";
    }

    const file = $("#apply-cv", form).files[0];
    const extension = file.name.split(".").pop().toLowerCase();
    if (!allowedExtensions.includes(extension)) {
      $("#apply-cv", form).closest(".field").classList.add("is-invalid");
      return "Özgeçmiş PDF, Word veya fotoğraf formatında olmalı.";
    }
    if (file.size > maxFileSize) {
      $("#apply-cv", form).closest(".field").classList.add("is-invalid");
      return "Özgeçmiş dosyası en fazla 5 MB olabilir.";
    }
    return "";
  };

  $("[data-application-next]", form).value = `${window.location.origin}${window.location.pathname}?basvuru=alindi#kariyer`;

  $$("[data-open-application]").forEach((button) => button.addEventListener("click", () => open("form")));
  $(".modal__close", modal).addEventListener("click", close);
  $("[data-close-application]", modal).addEventListener("click", close);
  modal.addEventListener("click", (event) => {
    if (event.target === modal) close();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !modal.hidden) close();
  });

  form.addEventListener("input", (event) => {
    event.target.closest(".field, .consent")?.classList.remove("is-invalid");
  });

  form.addEventListener("submit", (event) => {
    const error = validate();
    if (error) {
      event.preventDefault();
      showError(error);
      return;
    }
    if (form.action.includes("BASVURU_EPOSTASI")) {
      event.preventDefault();
      showError("Başvuru formu henüz aktif değil. Lütfen daha sonra tekrar deneyin.");
      return;
    }
    showError("");
    submitButton.disabled = true;
    submitButton.textContent = "Gönderiliyor…";
  });

  const params = new URLSearchParams(window.location.search);
  if (params.get("basvuru") === "alindi") {
    open("success");
    params.delete("basvuru");
    const query = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`);
  }
}

function initFooterYear() {
  $("#current-year").textContent = new Date().getFullYear();
}

initHeader();
initHeroSlider();
initHeroVideo();
initTabs();
initRevealOnScroll();
initAppLinks();
initLightbox();
initStoreLocator();
initApplicationForm();
initFooterYear();
