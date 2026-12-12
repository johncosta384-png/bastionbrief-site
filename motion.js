// BastionBrief motion system (cinematic-gsap-lenis-motion-system skill, restrained cut).
// Lenis smooth scroll + GSAP ScrollTrigger reveals. No cursor, no pinning, no parallax.
// Content is always visible without JS, with reduced motion, or if the CDN fails:
// the hidden state only applies under html.has-motion, which is removed on any failure.
(function () {
  "use strict";

  var root = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reduceMotion || !window.gsap || !window.ScrollTrigger) {
    root.classList.remove("has-motion");
    return;
  }

  var gsap = window.gsap;
  var ScrollTrigger = window.ScrollTrigger;
  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: "power3.out", duration: 0.85 });

  var HEADER_OFFSET = -76;
  var coarse = window.matchMedia("(pointer: coarse)").matches;

  // ---------- Smooth scroll ----------
  var lenis = null;
  if (window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.09, smoothWheel: true, wheelMultiplier: 0.9 });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);

    // In-page links: smooth scroll with the sticky header accounted for, then move focus.
    document.addEventListener("click", function (event) {
      var link = event.target.closest('a[href^="#"]');
      if (!link || link.classList.contains("skip-link")) return;
      var id = link.getAttribute("href");
      var target = id.length > 1 ? document.querySelector(id) : null;
      if (!target) return;
      event.preventDefault();
      lenis.scrollTo(target, {
        offset: HEADER_OFFSET,
        duration: 1.1,
        onComplete: function () {
          if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
          target.focus({ preventScroll: true });
        }
      });
      history.pushState(null, "", id);
    });
  }

  // ---------- Word splitting (keeps inline markup such as <em>) ----------
  function splitWords(el) {
    if (el.dataset.motionSplit === "true") return [];
    var label = el.textContent.replace(/\s+/g, " ").trim();
    var words = [];

    function wrap(text, wrapperTag) {
      var frag = document.createDocumentFragment();
      text.split(/(\s+)/).forEach(function (part) {
        if (!part) return;
        if (!part.trim()) { frag.appendChild(document.createTextNode(part)); return; }
        var mask = document.createElement("span");
        mask.className = "motion-word-mask";
        var word = document.createElement("span");
        word.className = "motion-word";
        if (wrapperTag) {
          var inner = document.createElement(wrapperTag);
          inner.textContent = part;
          word.appendChild(inner);
        } else {
          word.textContent = part;
        }
        mask.appendChild(word);
        frag.appendChild(mask);
        words.push(word);
      });
      return frag;
    }

    Array.prototype.slice.call(el.childNodes).forEach(function (node) {
      if (node.nodeType === 3) {
        el.replaceChild(wrap(node.textContent, null), node);
      } else if (node.nodeType === 1) {
        el.replaceChild(wrap(node.textContent, node.tagName.toLowerCase()), node);
      }
    });

    // Screen readers get the sentence once, not word fragments.
    el.setAttribute("aria-label", label);
    Array.prototype.forEach.call(el.querySelectorAll(".motion-word-mask"), function (m) {
      m.setAttribute("aria-hidden", "true");
    });
    el.dataset.motionSplit = "true";
    return words;
  }

  function wordsIn(el, stagger, delay) {
    var words = splitWords(el);
    gsap.set(el, { autoAlpha: 1 });
    return gsap.fromTo(words,
      { yPercent: 110, autoAlpha: 0 },
      { yPercent: 0, autoAlpha: 1, duration: 1, ease: "power4.out", stagger: stagger, delay: delay || 0 });
  }

  // ---------- Hero: choreographed on load ----------
  var hero = document.querySelector("[data-hero]");
  if (hero) {
    var tl = gsap.timeline({ defaults: { ease: "power4.out" } });
    var line = hero.querySelector("[data-hero-line]");
    var h1 = hero.querySelector("[data-motion-text]");
    var after = hero.querySelectorAll("[data-hero-after]");
    if (line) tl.fromTo(line, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.7 }, 0.1);
    if (h1) {
      var words = splitWords(h1);
      gsap.set(h1, { autoAlpha: 1 });
      tl.fromTo(words, { yPercent: 110, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 1.05, stagger: 0.055 }, 0.25);
    }
    if (after.length) tl.fromTo(after, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.12 }, "-=0.55");
  }

  // ---------- Section headings ----------
  gsap.utils.toArray("[data-motion-text]").forEach(function (el) {
    if (el.closest("[data-hero]")) return;
    ScrollTrigger.create({
      trigger: el, start: "top 85%", once: true,
      onEnter: function () { wordsIn(el, 0.045); }
    });
  });

  // Kicker rules draw in from the left.
  gsap.utils.toArray("[data-rule]").forEach(function (el) {
    gsap.set(el, { autoAlpha: 1 });
    gsap.fromTo(el, { "--rule-scale": 0 }, {
      "--rule-scale": 1, duration: 0.9, ease: "power3.out",
      scrollTrigger: { trigger: el, start: "top 88%", once: true }
    });
  });

  // ---------- Single reveals ----------
  gsap.utils.toArray("[data-reveal]").forEach(function (el) {
    gsap.set(el, { autoAlpha: 1 });
    gsap.fromTo(el, { y: 28, autoAlpha: 0 }, {
      y: 0, autoAlpha: 1, duration: 0.9, ease: "power4.out",
      delay: Number(el.dataset.revealDelay || 0),
      scrollTrigger: { trigger: el, start: "top 86%", once: true }
    });
  });

  // ---------- Grouped reveals (reading order) ----------
  gsap.utils.toArray("[data-reveal-group]").forEach(function (group) {
    var items = group.querySelectorAll("[data-reveal-item]");
    gsap.fromTo(items, { y: 32, autoAlpha: 0 }, {
      y: 0, autoAlpha: 1, duration: 0.9, ease: "power4.out", stagger: 0.08,
      scrollTrigger: { trigger: group, start: "top 84%", once: true }
    });
  });

  // ---------- Ledger count-up ----------
  gsap.utils.toArray("[data-count]").forEach(function (el) {
    var end = Number(el.dataset.count);
    var state = { v: 0 };
    el.textContent = "0";
    gsap.to(state, {
      v: end, duration: 1.4, ease: "power3.out",
      onUpdate: function () { el.textContent = String(Math.round(state.v)); },
      scrollTrigger: { trigger: el, start: "top 85%", once: true }
    });
  });

  // ---------- Magnetic primary buttons (pointer devices only) ----------
  if (!coarse) {
    gsap.utils.toArray("[data-magnetic]").forEach(function (el) {
      var strength = Number(el.dataset.magnetic || 0.2);
      var xTo = gsap.quickTo(el, "x", { duration: 0.45, ease: "power3.out" });
      var yTo = gsap.quickTo(el, "y", { duration: 0.45, ease: "power3.out" });
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * strength);
        yTo((e.clientY - r.top - r.height / 2) * strength);
      });
      el.addEventListener("pointerleave", function () { xTo(0); yTo(0); });
    });
  }

  // ---------- Safety net: never leave content invisible ----------
  // If a reveal doesn't fire (printing, a throttled device, an unusual scroll), show the element as-is.
  var REVEAL_SEL = "[data-motion-text], [data-reveal], [data-reveal-item], [data-hero-line], [data-hero-after]";
  function showNow(el) {
    var parts = [el].concat(Array.prototype.slice.call(el.querySelectorAll("*")));
    gsap.killTweensOf(parts);
    gsap.set(parts, { clearProps: "opacity,visibility,transform,filter,clipPath" });
    el.style.visibility = "visible";
    el.dataset.revealed = "fallback";
  }
  function stillHidden(el) {
    var cs = getComputedStyle(el);
    return cs.visibility === "hidden" || parseFloat(cs.opacity) < 0.05;
  }
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        setTimeout(function () { if (stillHidden(en.target)) showNow(en.target); }, 1800);
      });
    }, { rootMargin: "0px 0px -22% 0px" });   // only once it's well inside the screen, past its scroll trigger
    gsap.utils.toArray(REVEAL_SEL).forEach(function (el) { io.observe(el); });
  }
  window.addEventListener("beforeprint", function () {
    gsap.utils.toArray(REVEAL_SEL).forEach(showNow);
    root.classList.remove("has-motion");
  });

  // Fonts and the example iframe change layout after load.
  window.addEventListener("load", function () { ScrollTrigger.refresh(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
})();
