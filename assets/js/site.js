/* Anthony's Painting Service Inc. — shared scripts
   Mobile nav, gallery filter, lightbox, contact form. No dependencies. */
(function () {
  "use strict";

  var root = document.documentElement;
  root.classList.remove("no-js");
  root.classList.add("js");

  /* ---------- Mobile nav ---------- */
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");

  if (toggle && nav) {
    var setOpen = function (open, fromKeyboard) {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      nav.classList.toggle("is-open", open);
      root.classList.toggle("nav-open", open); // stops the page scrolling behind the full-screen menu
      if (open && fromKeyboard) { // move focus into the menu for keyboard users only
        var first = nav.querySelector("a");
        if (first) first.focus({ preventScroll: true });
      }
    };

    // Close the phone menu if the screen grows to the desktop layout.
    window.matchMedia("(min-width: 1180px)").addEventListener("change", function (e) {
      if (e.matches) setOpen(false);
    });

    toggle.addEventListener("click", function (e) {
      // e.detail is 0 when the button was activated from the keyboard
      setOpen(toggle.getAttribute("aria-expanded") !== "true", e.detail === 0);
    });

    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) setOpen(false);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("is-open")) {
        setOpen(false);
        toggle.focus();
      }
    });

    document.addEventListener("click", function (e) {
      if (nav.classList.contains("is-open") &&
          !nav.contains(e.target) && !toggle.contains(e.target)) {
        setOpen(false);
      }
    });
  }

  /* ---------- Gallery filter ---------- */
  var filters = document.querySelector("[data-filters]");
  var gallery = document.querySelector("[data-gallery]");
  var items = gallery ? Array.prototype.slice.call(gallery.querySelectorAll("[data-category]")) : [];

  if (filters && gallery) {
    filters.hidden = false; // filter buttons only make sense with JS
    var buttons = Array.prototype.slice.call(filters.querySelectorAll("[data-filter]"));
    var intros = Array.prototype.slice.call(document.querySelectorAll("[data-intro]"));
    var status = document.querySelector("[data-filter-status]");

    var applyFilter = function (cat) {
      var shown = 0;
      buttons.forEach(function (b) {
        b.setAttribute("aria-pressed", String(b.getAttribute("data-filter") === cat));
      });
      items.forEach(function (item) {
        var match = cat === "all" || item.getAttribute("data-category") === cat;
        item.hidden = !match;
        if (match) shown++;
      });
      intros.forEach(function (intro) {
        intro.hidden = intro.getAttribute("data-intro") !== cat;
      });
      if (status) {
        var label = buttons.filter(function (b) { return b.getAttribute("data-filter") === cat; })[0];
        status.textContent = "Showing " + shown + " photo" + (shown === 1 ? "" : "s") +
          (cat === "all" ? "" : ": " + label.textContent.trim());
      }
    };

    buttons.forEach(function (b) {
      b.addEventListener("click", function () { applyFilter(b.getAttribute("data-filter")); });
    });
  }

  /* ---------- Lightbox ---------- */
  var dialog = document.getElementById("lightbox");

  if (dialog && gallery && typeof dialog.showModal === "function") {
    var lbImg = dialog.querySelector(".lightbox-stage img");
    var lbCaption = dialog.querySelector(".lightbox-caption");
    var lbCount = dialog.querySelector(".lightbox-count");
    var current = 0;
    var visible = [];

    var show = function (index) {
      current = (index + visible.length) % visible.length;
      var link = visible[current].querySelector(".gallery-link");
      var img = link.querySelector("img");
      var caption = visible[current].querySelector("figcaption");
      // Phones get the 800px file (already loaded as the thumbnail); larger screens the full photo.
      lbImg.src = window.matchMedia("(max-width: 599px)").matches ? img.currentSrc || img.src : link.getAttribute("href");
      lbImg.alt = img.alt;
      lbCaption.textContent = caption ? caption.textContent.trim() : img.alt;
      lbCount.textContent = (current + 1) + " / " + visible.length;
    };

    gallery.addEventListener("click", function (e) {
      var link = e.target.closest(".gallery-link");
      if (!link) return;
      e.preventDefault();
      visible = items.filter(function (i) { return !i.hidden; });
      show(visible.indexOf(link.closest("[data-category]")));
      dialog.showModal();
      root.classList.add("nav-open"); // reuse the scroll lock while the viewer is open
    });

    dialog.querySelector("[data-lb-prev]").addEventListener("click", function () { show(current - 1); });
    dialog.querySelector("[data-lb-next]").addEventListener("click", function () { show(current + 1); });
    dialog.querySelector("[data-lb-close]").addEventListener("click", function () { dialog.close(); });

    dialog.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") show(current - 1);
      if (e.key === "ArrowRight") show(current + 1);
    });

    // Click on the dark area around the photo closes it.
    dialog.addEventListener("click", function (e) {
      if (e.target === dialog || e.target.classList.contains("lightbox-stage")) dialog.close();
    });

    // Touch: swipe left/right for the next/previous photo, swipe down to close.
    // The photo follows the finger so the gesture feels direct.
    var startX = null, startY = null;
    var resetDrag = function () { lbImg.style.transform = ""; lbImg.style.opacity = ""; };
    dialog.addEventListener("touchstart", function (e) {
      if (e.touches.length !== 1) { startX = null; return; } // leave pinch-zoom alone
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      lbImg.style.transition = "none";
    }, { passive: true });
    dialog.addEventListener("touchmove", function (e) {
      if (startX === null) return;
      var dx = e.touches[0].clientX - startX, dy = e.touches[0].clientY - startY;
      if (Math.abs(dx) > Math.abs(dy)) {
        lbImg.style.transform = "translateX(" + dx + "px)";
      } else if (dy > 0) {
        lbImg.style.transform = "translateY(" + dy + "px)";
        lbImg.style.opacity = String(Math.max(0.3, 1 - dy / 400));
      }
    }, { passive: true });
    dialog.addEventListener("touchend", function (e) {
      if (startX === null) return;
      var dx = e.changedTouches[0].clientX - startX, dy = e.changedTouches[0].clientY - startY;
      lbImg.style.transition = "";
      resetDrag();
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) show(current + (dx < 0 ? 1 : -1));
      else if (dy > 90 && dy > Math.abs(dx)) dialog.close();
      startX = null;
    });
    dialog.addEventListener("touchcancel", function () { startX = null; lbImg.style.transition = ""; resetDrag(); });

    dialog.addEventListener("close", function () {
      resetDrag();
      root.classList.remove("nav-open");
      lbImg.removeAttribute("src");
      var link = visible[current] && visible[current].querySelector(".gallery-link");
      if (link) link.focus();
    });
  }

  /* ---------- Footer: MA HIC registration ----------
     The line stays hidden until a number is typed into [data-hic-number]. */
  var hic = document.querySelector("[data-hic]");
  if (hic) {
    var num = hic.querySelector("[data-hic-number]");
    if (num && num.textContent.trim()) hic.hidden = false;
  }

  /* ---------- Contact form ---------- */
  var form = document.querySelector("[data-contact-form]");
  var success = document.querySelector("[data-form-success]");

  if (form && success) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      /* TODO(Formspree): the form is not wired to a backend yet.
         1. Create a form at https://formspree.io and copy its endpoint.
         2. Put it in the form's action attribute in the HTML
            (action="https://formspree.io/f/YOUR_FORM_ID").
         3. Replace showThanks() below with:

            fetch(form.action, {
              method: "POST",
              body: new FormData(form),
              headers: { Accept: "application/json" }
            }).then(function (res) {
              if (res.ok) { showThanks(); }
              else { alert("Sorry, the message could not be sent. Please call (508) 360-4921."); }
            }).catch(function () {
              alert("Sorry, the message could not be sent. Please call (508) 360-4921.");
            });
      */
      showThanks();
    });

    var showThanks = function () {
      form.hidden = true;
      success.hidden = false;
      success.focus();
    };
  }
})();
