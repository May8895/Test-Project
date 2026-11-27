/* ==========================================================================
   Our Little Love Story | Just Give May Studio
   Website features. Customer content lives in config.js, not here.
   ========================================================================== */

(function () {
  "use strict";

  let CONFIG = window.CONFIG; // loaded from config.js
  // True only inside the preview frame of customize.html
  const isPreview =
    new URLSearchParams(window.location.search).has("preview") && window.parent !== window;

  const $ = (selector) => document.querySelector(selector);
  const SVG_NS = "http://www.w3.org/2000/svg";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const welcome = $("#welcome");
  const openButton = $("#open-button");
  const main = $("#main");
  const footer = $("#footer");
  const musicButton = $("#music-button");
  const topButton = $("#top-button");
  const audio = $("#audio");
  const toast = $("#toast");

  /* ---------- Small helpers ---------- */

  // Creates an element. textContent is used so config text is never run as HTML.
  function createElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function createIcon(name) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("class", "icon");
    svg.setAttribute("aria-hidden", "true");
    const use = document.createElementNS(SVG_NS, "use");
    use.setAttribute("href", `#${name}`);
    svg.appendChild(use);
    return svg;
  }

  let toastTimer;
  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 5000);
  }

  /* ---------- Fill the page from CONFIG ---------- */

  // Elements such as data-text="names.first" receive the matching config value
  function renderSimpleText() {
    document.querySelectorAll("[data-text]").forEach((element) => {
      const value = element.dataset.text
        .split(".")
        .reduce((object, key) => (object ? object[key] : undefined), CONFIG);
      element.textContent = value || "";
    });
  }

  function renderParagraphs(container, paragraphs) {
    paragraphs.forEach((text) => container.appendChild(createElement("p", "", text)));
  }

  function renderDate() {
    const dateElement = $("#anniversary-date");
    const daysElement = $("#days-together");
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(CONFIG.anniversaryDate);
    let date = null;

    if (match) {
      const [, year, month, day] = match.map(Number);
      const candidate = new Date(year, month - 1, day);
      // Rejects impossible dates such as 2025-02-30
      if (candidate.getMonth() === month - 1 && candidate.getDate() === day) {
        date = candidate;
      }
    }

    if (!date) {
      // Show the raw text so the mistake is easy to spot and fix
      dateElement.textContent = CONFIG.anniversaryDate;
      console.warn("anniversaryDate should be a real date written as YYYY-MM-DD.");
      return;
    }

    dateElement.dateTime = CONFIG.anniversaryDate;
    const options = { year: "numeric", month: "long", day: "numeric" };
    try {
      dateElement.textContent = date.toLocaleDateString(CONFIG.dateLocale, options);
    } catch (error) {
      dateElement.textContent = date.toLocaleDateString("en-US", options);
    }

    // UTC maths avoids daylight-saving errors when counting whole days
    const now = new Date();
    const days = Math.round(
      (Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) -
        Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())) / 86400000
    );

    if (CONFIG.showDaysTogether && days > 0) {
      const unit = days === 1 ? "day" : "days";
      daysElement.textContent = `${days.toLocaleString("en-US")} ${unit} of loving you`;
      daysElement.hidden = false;
    }
  }

  // Draws a pastel placeholder image, so no external photo service is needed
  function placeholderImage(number, message) {
    const colors = ["#FCE8EC", "#FFF4E8", "#E9B9C5"];
    const background = colors[(number - 1) % colors.length];
    const svg =
      `<svg xmlns="${SVG_NS}" viewBox="0 0 400 500">` +
      `<rect width="400" height="500" fill="${background}"/>` +
      `<path transform="translate(140 150) scale(5)" fill="#B77C8B" d="M12 21C5 15.5 2 12 2 8.3 2 5.4 4.3 3 7.2 3c1.9 0 3.7 1 4.8 2.7C13.1 4 14.9 3 16.8 3 19.7 3 22 5.4 22 8.3c0 3.7-3 7.2-10 12.7z"/>` +
      `<text x="200" y="340" text-anchor="middle" font-family="Georgia, serif" font-size="42" fill="#684B55">${message}</text>` +
      `</svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }

  function renderGallery() {
    const gallery = $("#gallery");

    CONFIG.photos.forEach((photo, index) => {
      const number = index + 1;
      const item = createElement("li");
      const figure = createElement("figure", "polaroid");
      const tape = createElement("span", "tape tape--center");
      tape.setAttribute("aria-hidden", "true");

      const image = createElement("img");
      image.width = 400;
      image.height = 500;
      image.loading = "lazy";

      if (photo.image) {
        image.alt = photo.alt || photo.caption;
        // If a link is broken, say so instead of showing an empty box
        image.addEventListener("error", () => {
          image.src = placeholderImage(number, "Photo not found");
          image.alt = `Photo ${number} could not be loaded`;
        }, { once: true });
        image.src = photo.image;
      } else {
        image.alt = `Placeholder for photo ${number}`;
        image.src = placeholderImage(number, `Photo ${number}`);
      }

      figure.append(tape, image, createElement("figcaption", "", photo.caption));
      item.appendChild(figure);
      gallery.appendChild(item);
    });
  }

  function renderTimeline() {
    const list = $("#timeline-list");

    CONFIG.timeline.forEach((event) => {
      const item = createElement("li", "timeline__item");
      const marker = createElement("span", "timeline__marker");
      marker.appendChild(createIcon("heart"));

      const card = createElement("div", "card");
      card.append(
        createElement("span", "timeline__date", event.date),
        createElement("h3", "", event.title),
        createElement("p", "", event.text)
      );

      item.append(marker, card);
      list.appendChild(item);
    });
  }

  /* ---------- Floating hearts ---------- */

  function createFloatingHearts() {
    if (!CONFIG.floatingHearts || reduceMotion.matches) return;

    const layer = $("#hearts");
    const count = window.innerWidth < 600 ? 10 : 18;

    for (let i = 0; i < count; i++) {
      // Every fourth item is a sparkle; every third heart is an outline
      const isSparkle = i % 4 === 3;
      const style = isSparkle ? " hearts__item--sparkle" : i % 3 === 1 ? " hearts__item--outline" : "";
      const heart = createElement("span", "hearts__item" + style);
      const size = 10 + Math.random() * 20;
      const duration = 13 + Math.random() * 13;

      heart.style.left = `${(i + Math.random()) * (100 / count)}%`;
      heart.style.width = heart.style.height = `${size}px`;
      heart.style.animationDuration = `${duration}s`;
      // A negative delay means hearts are already floating when the page loads
      heart.style.animationDelay = `${-Math.random() * duration}s`;

      heart.appendChild(createIcon(isSparkle ? "sparkle" : "heart"));
      layer.appendChild(heart);
    }
  }

  /* ---------- Gentle section transitions ---------- */

  // Content fades up the first time it scrolls into view. The classes are
  // added here, so everything stays visible if this feature cannot run.
  function initScrollReveal() {
    if (reduceMotion.matches || !("IntersectionObserver" in window)) return;

    const targets = document.querySelectorAll(
      ".section__title, .story, .gallery > li, .timeline__item, .letter"
    );

    const observer = new IntersectionObserver((entries) => {
      let order = 0;
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        // Items appearing together follow one another slightly
        entry.target.style.transitionDelay = `${order++ * 110}ms`;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -6% 0px" });

    targets.forEach((target) => {
      target.classList.add("reveal");
      observer.observe(target);
    });
  }

  /* ---------- Welcome screen ---------- */

  // Keeps hidden content out of keyboard and screen-reader reach
  function lockPage(locked) {
    main.inert = locked;
    footer.inert = locked;
    document.body.classList.toggle("is-locked", locked);
  }

  function openSurprise() {
    openButton.disabled = true;
    welcome.classList.add("is-opening"); // envelope animation

    const envelopeTime = reduceMotion.matches ? 0 : 1500;
    const fadeTime = reduceMotion.matches ? 0 : 700;

    setTimeout(() => {
      window.scrollTo({ top: 0, behavior: "instant" });
      lockPage(false);
      welcome.classList.add("is-leaving");

      setTimeout(() => {
        welcome.hidden = true;
        setUpMusicButton();
        $("#anniversary-title").focus({ preventScroll: true });
      }, fadeTime);
    }, envelopeTime);
  }

  /* ---------- Music (off until the visitor turns it on) ---------- */

  function setMusicState(isPlaying) {
    musicButton.setAttribute("aria-pressed", String(isPlaying));
    $("#music-label").textContent = isPlaying ? "Music on" : "Music off";
  }

  function setUpMusicButton() {
    if (CONFIG.music.src) {
      musicButton.hidden = false;
      return;
    }
    if (!CONFIG.music.hideButtonIfEmpty) {
      musicButton.hidden = false;
      musicButton.disabled = true;
      $("#music-label").textContent = "No song added";
    }
  }

  function reportMusicError() {
    audio.pause();
    setMusicState(false);
    showToast("The song could not play. Check the file name in config.js and use an MP3 file.");
  }

  function toggleMusic() {
    if (!audio.paused) {
      audio.pause();
      return;
    }
    // Reload after an earlier failure so the visitor can try again
    if (audio.error) audio.load();
    audio.play().catch((error) => {
      // AbortError only means the visitor paused before playback began
      if (error.name !== "AbortError") reportMusicError();
    });
  }

  function initMusic() {
    if (!CONFIG.music.src) return;

    audio.src = CONFIG.music.src;
    audio.volume = Math.min(1, Math.max(0, Number(CONFIG.music.volume) || 0));
    audio.addEventListener("play", () => setMusicState(true));
    audio.addEventListener("pause", () => setMusicState(false));
    audio.addEventListener("error", reportMusicError);
    musicButton.addEventListener("click", toggleMusic);
  }

  /* ---------- Final surprise ---------- */

  function launchHeartBurst(originElement) {
    if (reduceMotion.matches) return;

    const box = originElement.getBoundingClientRect();
    const total = 22;

    for (let i = 0; i < total; i++) {
      const heart = createElement("span", "burst");
      const angle = (Math.PI * 2 * i) / total;
      const distance = 80 + Math.random() * 130;

      heart.style.left = `${box.left + box.width / 2}px`;
      heart.style.top = `${box.top + box.height / 2}px`;
      heart.style.setProperty("--x", `${Math.cos(angle) * distance}px`);
      heart.style.setProperty("--y", `${Math.sin(angle) * distance}px`);
      heart.appendChild(createIcon("heart"));
      heart.addEventListener("animationend", () => heart.remove());
      document.body.appendChild(heart);
    }
  }

  function initReveal() {
    const button = $("#reveal-button");
    const secret = $("#secret");

    button.addEventListener("click", () => {
      const willShow = secret.hidden;

      secret.hidden = !willShow;
      button.setAttribute("aria-expanded", String(willShow));
      button.textContent = willShow ? "Hide the message" : "Reveal my final surprise";

      if (willShow) {
        // The text is added on reveal so screen readers announce it
        $("#secret-title").textContent = CONFIG.finalMessage.title;
        $("#secret-message").textContent = CONFIG.finalMessage.message;
        launchHeartBurst(button);
        secret.scrollIntoView({
          behavior: reduceMotion.matches ? "auto" : "smooth",
          block: "nearest"
        });
      }
    });
  }

  /* ---------- Back to top ---------- */

  function initBackToTop() {
    const update = () => {
      topButton.hidden = window.scrollY < 500;
    };

    window.addEventListener("scroll", update, { passive: true });

    topButton.addEventListener("click", () => {
      $("#anniversary-title").focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: reduceMotion.matches ? "auto" : "smooth" });
    });

    update();
  }

  /* ---------- Start ---------- */

  // Shown instead of an empty page if config.js is missing or has a typo
  function showSettingsError(error) {
    console.error("config.js could not be used.", error);
    $("#welcome-title").textContent = "This surprise is not ready yet. Please check config.js.";
    openButton.disabled = true;
  }

  function init() {
    // Always begin at the welcome screen, even after a refresh
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    window.scrollTo(0, 0);

    try {
      renderSimpleText();
      renderDate();
      renderParagraphs($("#story-text"), CONFIG.story);
      renderGallery();
      renderTimeline();
      renderParagraphs($("#letter-body"), CONFIG.letter.paragraphs);

      lockPage(true);
      openButton.addEventListener("click", openSurprise, { once: true });

      createFloatingHearts();
      initScrollReveal();
      initMusic();
      initReveal();
      initBackToTop();

      // These are read later, so check them now
      if (!CONFIG.finalMessage || !CONFIG.music) throw new Error("A settings group is missing.");
    } catch (error) {
      showSettingsError(error);
    }
  }

  // The customizer sends unsaved form values to the preview frame
  function waitForPreviewSettings() {
    function receive(event) {
      const sameSite = window.location.protocol === "file:" || event.origin === window.location.origin;
      if (event.source !== window.parent || !sameSite) return;
      if (!event.data || event.data.type !== "love-story-config") return;

      window.removeEventListener("message", receive);
      CONFIG = event.data.config;
      init();
    }

    window.addEventListener("message", receive);
    window.parent.postMessage({ type: "love-story-ready" }, "*");
  }

  if (isPreview) {
    waitForPreviewSettings();
  } else {
    init();
  }
})();
