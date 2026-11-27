/* ==========================================================================
   Gift Customizer | Just Give May Studio
   Reads the form, previews the gift and creates a personalized config.js.
   Everything happens in the browser. Nothing is uploaded anywhere.
   ========================================================================== */
(function () {
  "use strict";

  const PHOTO_COUNT = 6;
  const MAX_PHOTO_SIDE = 1200;   // pixels
  const PHOTO_QUALITY = 0.82;    // JPEG quality, 0 to 1

  const $ = (selector) => document.querySelector(selector);
  const form = $("#form");
  const statusBox = $("#status");
  const preview = $("#preview");

  let settings;          // the values being edited
  let isDirty = false;   // true when there are changes not yet downloaded
  let photosLoading = 0;

  /* ---------- Helpers ---------- */

  function createElement(tag, properties = {}, ...children) {
    const element = Object.assign(document.createElement(tag), properties);
    element.append(...children);
    return element;
  }

  function showStatus(message, details = []) {
    statusBox.replaceChildren(createElement("strong", {}, message));
    if (details.length) {
      const list = createElement("ul");
      details.forEach((detail) => list.append(createElement("li", {}, detail)));
      statusBox.append(list);
    }
  }

  const getValue = (path) => path.split(".").reduce((object, key) => object[key], settings);

  function setValue(path, value) {
    const keys = path.split(".");
    const last = keys.pop();
    keys.reduce((object, key) => object[key], settings)[last] = value;
  }

  // Builds a complete, predictable settings object from loaded data
  function normalize(data) {
    if (!data || typeof data !== "object" || !data.names || !data.letter) {
      throw new Error("This is not a love story settings file.");
    }
    const text = (value) => (typeof value === "string" ? value : "");
    const list = (value) => (Array.isArray(value) ? value : []);
    const music = data.music || {};
    const finalMessage = data.finalMessage || {};

    return {
      names: { first: text(data.names.first), second: text(data.names.second) },
      anniversaryDate: text(data.anniversaryDate),
      dateLocale: text(data.dateLocale) || "en-US",
      showDaysTogether: data.showDaysTogether !== false,
      envelopeNote: text(data.envelopeNote),
      story: list(data.story).map(text),
      photos: Array.from({ length: PHOTO_COUNT }, (unused, index) => {
        const photo = list(data.photos)[index] || {};
        return { image: text(photo.image), alt: text(photo.alt), caption: text(photo.caption) };
      }),
      timeline: list(data.timeline).map((moment) => ({
        date: text(moment.date), title: text(moment.title), text: text(moment.text)
      })),
      letter: {
        greeting: text(data.letter.greeting),
        paragraphs: list(data.letter.paragraphs).map(text),
        signoff: text(data.letter.signoff),
        signature: text(data.letter.signature)
      },
      finalMessage: { title: text(finalMessage.title), message: text(finalMessage.message) },
      music: {
        src: text(music.src),
        volume: typeof music.volume === "number" ? music.volume : 0.5,
        hideButtonIfEmpty: music.hideButtonIfEmpty !== false
      },
      floatingHearts: data.floatingHearts !== false
    };
  }

  /* ---------- Simple fields ---------- */

  function fillSimpleFields() {
    form.querySelectorAll("[data-field]").forEach((input) => {
      const value = getValue(input.dataset.field);
      if (input.type === "checkbox") input.checked = value;
      else if ("paragraphs" in input.dataset) input.value = value.join("\n\n");
      else {
        // Keep a custom date style that is not in the list
        if (input.tagName === "SELECT" && ![...input.options].some((o) => o.value === value)) {
          input.add(new Option(value, value));
        }
        input.value = value;
      }
    });
  }

  function readSimpleField(input) {
    let value = input.value;
    if (input.type === "checkbox") value = input.checked;
    else if ("number" in input.dataset) value = Number(value);
    else if ("paragraphs" in input.dataset) {
      value = value.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);
    }
    setValue(input.dataset.field, value);
  }

  // A labelled input bound to one property of a photo or timeline moment
  function boundField(labelText, object, key, tag = "input") {
    const input = createElement(tag, { value: object[key] });
    if (tag === "textarea") input.rows = 3;
    input.addEventListener("input", () => { object[key] = input.value; });
    return createElement("label", {}, labelText, input);
  }

  /* ---------- Photos ---------- */

  // Resizes an uploaded photo and returns it as text that fits inside config.js
  function resizePhoto(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const image = new Image();

      image.onload = () => {
        const scale = Math.min(1, MAX_PHOTO_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
        const canvas = createElement("canvas", {
          width: Math.round(image.naturalWidth * scale),
          height: Math.round(image.naturalHeight * scale)
        });
        const context = canvas.getContext("2d");
        context.fillStyle = "#FFFFFF"; // transparent areas become white
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL("image/jpeg", PHOTO_QUALITY));
      };

      image.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("Unreadable image"));
      };

      image.src = url;
    });
  }

  function createPhotoCard(photo, index) {
    const number = index + 1;
    const thumb = createElement("img", { className: "thumb" });
    const fileInput = createElement("input", { type: "file", accept: "image/*" });
    const linkInput = createElement("input", { placeholder: "https://... or photos/1.jpg" });
    const removeButton = createElement("button", { type: "button", className: "secondary" }, "Remove photo");

    function refresh() {
      const uploaded = photo.image.startsWith("data:");
      thumb.hidden = !photo.image;
      if (photo.image) thumb.src = photo.image;
      thumb.alt = `Selected photo ${number}`;
      linkInput.value = uploaded ? "" : photo.image;
      linkInput.placeholder = uploaded ? "Using your uploaded photo" : "https://... or photos/1.jpg";
      removeButton.hidden = !photo.image;
    }

    fileInput.addEventListener("change", async () => {
      const file = fileInput.files[0];
      if (!file) return;
      const target = settings; // ignore the result if another file is loaded meanwhile
      photosLoading++;
      showStatus(`Preparing photo ${number}...`);
      try {
        const image = await resizePhoto(file);
        if (target !== settings) return;
        photo.image = image;
        isDirty = true;
        refresh();
        showStatus(`Photo ${number} added.`);
      } catch (error) {
        fileInput.value = "";
        showStatus(`Photo ${number} could not be read. Save it as JPG or PNG and try again.`);
      } finally {
        photosLoading--;
      }
    });

    linkInput.addEventListener("input", () => {
      photo.image = linkInput.value.trim();
      thumb.hidden = !photo.image;
      if (photo.image) thumb.src = photo.image;
      removeButton.hidden = !photo.image;
    });

    removeButton.addEventListener("click", () => {
      photo.image = "";
      fileInput.value = "";
      isDirty = true;
      refresh();
    });

    refresh();

    return createElement("div", { className: "item" },
      createElement("h3", {}, `Photo ${number}`),
      thumb,
      createElement("label", {}, "Upload a photo", fileInput),
      createElement("label", {}, "Or use an image link", linkInput),
      boundField("Caption", photo, "caption"),
      boundField("Describe the photo (read aloud by screen readers)", photo, "alt"),
      removeButton
    );
  }

  function renderPhotos() {
    $("#photo-list").replaceChildren(...settings.photos.map(createPhotoCard));
  }

  /* ---------- Timeline ---------- */

  function renderTimeline() {
    const cards = settings.timeline.map((moment, index) => {
      const removeButton = createElement("button", { type: "button", className: "secondary" }, "Remove this moment");
      removeButton.addEventListener("click", () => {
        settings.timeline.splice(index, 1);
        isDirty = true;
        renderTimeline();
        $("#add-moment").focus();
      });

      return createElement("div", { className: "item" },
        createElement("h3", {}, `Moment ${index + 1}`),
        boundField("When", moment, "date"),
        boundField("Title", moment, "title"),
        boundField("What happened", moment, "text", "textarea"),
        removeButton
      );
    });
    $("#timeline-fields").replaceChildren(...cards);
  }

  /* ---------- Checking ---------- */

  function findProblems() {
    const problems = [];

    form.querySelectorAll("[data-field]").forEach((input) => {
      const missing = input.required && !input.value.trim();
      input.setAttribute("aria-invalid", String(missing));
      if (missing) {
        const label = input.closest("label").firstChild.textContent.trim();
        const group = input.closest("fieldset").querySelector("legend").textContent;
        problems.push(`${group}: fill in "${label}".`);
      }
    });

    if (!settings.timeline.length) problems.push("Timeline: add at least one moment.");
    settings.timeline.forEach((moment, index) => {
      if (!moment.title.trim()) problems.push(`Timeline: give moment ${index + 1} a title.`);
    });

    const song = settings.music.src;
    if (song && /[\\/:?#%]/.test(song)) {
      problems.push("Music: enter only the file name, for example our-song.mp3.");
    }
    return problems;
  }

  /* ---------- Preview ---------- */

  $("#preview-button").addEventListener("click", () => {
    if (photosLoading) return showStatus("Please wait until the photos are ready.");
    preview.hidden = false;
    preview.src = `index.html?preview=1&time=${Date.now()}`; // reload with new values
    preview.scrollIntoView({ behavior: "smooth", block: "nearest" });
    showStatus("Preview updated. Press this button again after more changes.");
  });

  // The preview frame says when it is ready to receive the settings
  window.addEventListener("message", (event) => {
    if (event.source !== preview.contentWindow) return;
    if (!event.data || event.data.type !== "love-story-ready") return;
    preview.contentWindow.postMessage({ type: "love-story-config", config: settings }, "*");
  });

  /* ---------- Download ---------- */

  $("#download-button").addEventListener("click", () => {
    if (photosLoading) return showStatus("Please wait until the photos are ready.");

    const problems = findProblems();
    if (problems.length) return showStatus("Please fix these first:", problems);

    const content =
      "/* Personalized settings for Our Little Love Story | Just Give May Studio\n" +
      "   Put this file in the gift folder, replacing the old config.js. */\n\n" +
      `window.CONFIG = ${JSON.stringify(settings, null, 2)};\n`;
    const blob = new Blob([content], { type: "text/javascript" });
    const link = createElement("a", { href: URL.createObjectURL(blob), download: "config.js" });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
    isDirty = false;

    const notes = ["If your browser named it config (1).js, rename it to config.js."];
    const missing = settings.photos.filter((photo) => !photo.image).length;
    if (missing) notes.push(`${missing} photo(s) are empty and will show a placeholder.`);
    if (settings.music.src) notes.push(`Also include the song file "${settings.music.src}".`);
    const local = settings.photos.some((p) => p.image && !/^(data:|https?:)/.test(p.image));
    if (local) notes.push("Also include the photo files you typed as file names.");
    notes.push(`File size: ${(blob.size / 1048576).toFixed(2)} MB.`);
    showStatus("Your config.js has been created.", notes);
  });

  /* ---------- Load an earlier config.js ---------- */

  $("#import-file").addEventListener("change", async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    try {
      const content = await file.text();
      const marker = content.indexOf("window.CONFIG");
      if (marker < 0) throw new Error("No settings found");
      // The file is read as data only. It is never run as code.
      const json = content.slice(content.indexOf("{", marker), content.lastIndexOf("}") + 1);
      const loaded = normalize(JSON.parse(json));
      if (isDirty && !window.confirm("Replace your unsaved changes with this file?")) return;
      load(loaded);
      showStatus(`Loaded ${file.name}.`);
    } catch (error) {
      showStatus("That file could not be loaded. Choose a config.js made by this customizer.");
    } finally {
      event.target.value = "";
    }
  });

  /* ---------- Start ---------- */

  function load(newSettings) {
    settings = newSettings;
    isDirty = false;
    preview.hidden = true;
    fillSimpleFields();
    renderPhotos();
    renderTimeline();
  }

  form.addEventListener("input", (event) => {
    if (event.target.id === "song-file") return;
    isDirty = true;
    if (event.target.dataset.field) {
      readSimpleField(event.target);
      event.target.removeAttribute("aria-invalid");
    }
  });

  form.addEventListener("submit", (event) => event.preventDefault());

  $("#add-moment").addEventListener("click", () => {
    settings.timeline.push({ date: "", title: "", text: "" });
    isDirty = true;
    renderTimeline();
    $("#timeline-fields .item:last-child input").focus();
  });

  $("#song-file").addEventListener("change", (event) => {
    const file = event.target.files[0];
    if (!file) return;
    $("#song-name").value = file.name;
    settings.music.src = file.name;
    isDirty = true;
  });

  // Warn before closing the page with work that has not been downloaded
  window.addEventListener("beforeunload", (event) => {
    if (!isDirty) return;
    event.preventDefault();
    event.returnValue = "";
  });

  try {
    load(normalize(window.CONFIG));
  } catch (error) {
    showStatus("config.js is missing or has a typo. Restore the original file, then refresh.");
    form.inert = true;
    $("#preview-button").disabled = $("#download-button").disabled = true;
  }
})();
