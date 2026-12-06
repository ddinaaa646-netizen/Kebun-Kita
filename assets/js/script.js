/**
 * Kebun Kita — TEFA Kebun Inovasi POLIJE
 * Vanilla JavaScript untuk navigasi responsif, smooth scroll,
 * scroll reveal, animasi statistik, dan recenter peta.
 */
(function () {
  "use strict";

  // === FUNGSI BANTU (HELPER) ===
  // Menentukan ID bagian halaman yang aktif berdasarkan posisi scroll
  function computeActiveSectionId(params) {
    var scrollY = params.scrollY;
    var headerHeight = params.headerHeight || 76;
    var viewportHeight = params.viewportHeight;
    var documentHeight = params.documentHeight;
    var sections = params.sections || [];

    if (!sections.length) {
      return "#beranda";
    }

    var scrollPosition = scrollY + headerHeight + 90;
    var activeId = "#" + sections[0].id;

    for (var i = 0; i < sections.length; i += 1) {
      if (sections[i].offsetTop <= scrollPosition) {
        activeId = "#" + sections[i].id;
      }
    }

    if (viewportHeight + scrollY >= documentHeight - 40) {
      activeId = "#" + sections[sections.length - 1].id;
    }

    return activeId;
  }

  // Memformat angka statistik dengan efek easing saat animasi hitung berjalan
  function formatCounterValue(target, progress, suffix) {
    var clampedProgress = Math.max(0, Math.min(1, progress));
    var eased = 1 - Math.pow(1 - clampedProgress, 3);
    var currentValue = Math.round(eased * target);
    return String(currentValue) + (suffix || "");
  }

  // Memastikan URL iframe berasal dari tautan embed resmi Google Maps
  function isValidMapEmbedUrl(url) {
    if (typeof url !== "string") {
      return false;
    }
    return url.indexOf("https://www.google.com/maps/embed?") === 0;
  }

  // Menghitung rasio progres scroll halaman dari 0 sampai 1
  function computeScrollProgress(scrollY, documentHeight, viewportHeight) {
    var maxScrollable = (documentHeight || 0) - (viewportHeight || 0);
    if (maxScrollable <= 0) {
      return 0;
    }
    return Math.max(0, Math.min(1, (scrollY || 0) / maxScrollable));
  }

  // Ekspor fungsi bantu jika dijalankan di lingkungan modul pengujian
  var helpers = {
    computeActiveSectionId: computeActiveSectionId,
    formatCounterValue: formatCounterValue,
    isValidMapEmbedUrl: isValidMapEmbedUrl,
    computeScrollProgress: computeScrollProgress,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = helpers;
  }

  // Hentikan eksekusi DOM jika skrip tidak dijalankan di browser
  if (typeof window === "undefined" || typeof document === "undefined") {
    return;
  }

  // Cek apakah pengguna mengaktifkan preferensi kurangi gerak (reduced motion)
  var prefersReducedMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // === NAVBAR, DROPDOWN, MENU MOBILE & SCROLL-SPY ===
  // Mengatur menu mobile, dropdown navigasi, scroll halus, garis progres, dan status menu aktif
  function initNavigation() {
    var header = document.getElementById("site-header");
    var toggleBtn = document.getElementById("nav-toggle");
    var nav = document.getElementById("primary-nav");
    var progressBar = document.getElementById("header-progress");
    var navLinks = Array.prototype.slice.call(
      document.querySelectorAll("[data-nav-link]")
    );
    var subLinks = Array.prototype.slice.call(
      document.querySelectorAll("[data-nav-sublink]")
    );
    var dropdownItems = Array.prototype.slice.call(
      document.querySelectorAll("[data-nav-dropdown]")
    );

    if (!header || !toggleBtn || !nav) {
      return;
    }

    // Mengatur status buka atau tutup pada satu item dropdown
    var setDropdownState = function (item, isOpen) {
      item.classList.toggle("is-open", isOpen);
      var btn = item.querySelector("[data-dropdown-toggle]");
      if (btn) {
        btn.setAttribute("aria-expanded", String(isOpen));
      }
    };

    // Menutup seluruh dropdown kecuali item yang dikecualikan
    var closeAllDropdowns = function (exceptItem) {
      dropdownItems.forEach(function (item) {
        if (item !== exceptItem) {
          setDropdownState(item, false);
        }
      });
    };

    // Mengatur buka atau tutup menu navigasi pada tampilan mobile
    var setMenuState = function (isOpen) {
      nav.classList.toggle("is-open", isOpen);
      toggleBtn.classList.toggle("is-open", isOpen);
      toggleBtn.setAttribute("aria-expanded", String(isOpen));
      toggleBtn.setAttribute(
        "aria-label",
        isOpen ? "Tutup menu navigasi" : "Buka menu navigasi"
      );

      if (!isOpen) {
        closeAllDropdowns(null);
      } else if (window.innerWidth <= 920) {
        // Buka otomatis submenu halaman aktif agar navigasi mobile langsung jelas
        dropdownItems.forEach(function (item) {
          var isCurrentPageDropdown = Boolean(
            item.querySelector(".is-current-page")
          );
          setDropdownState(item, isCurrentPageDropdown);
        });
      }
    };

    // Buka atau tutup menu mobile saat tombol hamburger diklik
    toggleBtn.addEventListener("click", function () {
      var isCurrentlyOpen = nav.classList.contains("is-open");
      setMenuState(!isCurrentlyOpen);
    });

    // Buka atau tutup panel dropdown saat tombol panahnya diklik
    dropdownItems.forEach(function (item) {
      var btn = item.querySelector("[data-dropdown-toggle]");
      if (!btn) {
        return;
      }

      btn.addEventListener("click", function (event) {
        event.preventDefault();
        event.stopPropagation();
        var willOpen = !item.classList.contains("is-open");
        closeAllDropdowns(item);
        setDropdownState(item, willOpen);
      });
    });

    // Tutup dropdown atau menu mobile saat menekan tombol Escape
    document.addEventListener("keydown", function (event) {
      if (event.key !== "Escape") {
        return;
      }

      var openDropdown = dropdownItems.find(function (item) {
        return item.classList.contains("is-open");
      });

      if (openDropdown && window.innerWidth > 920) {
        setDropdownState(openDropdown, false);
        var btn = openDropdown.querySelector("[data-dropdown-toggle]");
        if (btn) {
          btn.focus();
        }
        return;
      }

      if (nav.classList.contains("is-open")) {
        setMenuState(false);
        toggleBtn.focus();
      }
    });

    // Tutup dropdown & menu mobile saat klik di luar header
    document.addEventListener("click", function (event) {
      if (!header.contains(event.target)) {
        closeAllDropdowns(null);
        if (nav.classList.contains("is-open")) {
          setMenuState(false);
        }
      }
    });

    // Menandai tautan navigasi yang sesuai dengan bagian aktif
    var setActiveLinks = function (links, hash, preserveCurrentPageAria) {
      links.forEach(function (link) {
        var isMatch = link.getAttribute("href") === hash;
        link.classList.toggle("is-active", isMatch);
        if (preserveCurrentPageAria && link.classList.contains("is-current-page")) {
          link.setAttribute("aria-current", "page");
        } else if (isMatch) {
          link.setAttribute("aria-current", "location");
        } else {
          link.removeAttribute("aria-current");
        }
      });
    };

    // Mengatur perpindahan scroll halus saat tautan anchor (#bagian) diklik
    var bindSmoothAnchor = function (link, onAfterScroll) {
      link.addEventListener("click", function (event) {
        var href = link.getAttribute("href");
        if (!href || href.charAt(0) !== "#") {
          closeAllDropdowns(null);
          setMenuState(false);
          return;
        }

        var target = document.querySelector(href);
        if (!target) {
          return;
        }

        event.preventDefault();
        closeAllDropdowns(null);
        setMenuState(false);

        var headerOffset = header.offsetHeight || 76;
        var targetTop =
          target.getBoundingClientRect().top + window.pageYOffset - headerOffset;

        window.scrollTo({
          top: Math.max(0, targetTop),
          behavior: prefersReducedMotion ? "auto" : "smooth",
        });

        if (onAfterScroll) {
          onAfterScroll(href);
        }

        if (window.history && window.history.replaceState) {
          window.history.replaceState(null, "", href);
        }
      });
    };

    navLinks.forEach(function (link) {
      bindSmoothAnchor(link, function (href) {
        setActiveLinks(navLinks, href, true);
      });
    });

    subLinks.forEach(function (link) {
      bindSmoothAnchor(link, function (href) {
        setActiveLinks(subLinks, href, false);
      });
    });

    // Mengumpulkan elemen section dari daftar tautan anchor yang ada di halaman
    var collectSections = function (links) {
      var seen = {};
      return links
        .map(function (link) {
          var href = link.getAttribute("href");
          if (!href || href.charAt(0) !== "#" || seen[href]) {
            return null;
          }
          seen[href] = true;
          return document.querySelector(href);
        })
        .filter(Boolean);
    };

    var primarySections = collectSections(navLinks);
    var subSections = collectSections(subLinks);

    // Memperbarui bayangan navbar, garis progres, dan penanda menu aktif saat di-scroll
    var updateOnScroll = function () {
      var scrollY = window.scrollY;
      var headerHeight = header.offsetHeight || 76;
      var viewportHeight = window.innerHeight;
      var documentHeight = document.documentElement.scrollHeight;

      header.classList.toggle("is-scrolled", scrollY > 12);

      if (progressBar) {
        var ratio = computeScrollProgress(scrollY, documentHeight, viewportHeight);
        progressBar.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
      }

      if (primarySections.length) {
        var primaryMetrics = primarySections.map(function (section) {
          return { id: section.id, offsetTop: section.offsetTop };
        });

        var activePrimaryId = computeActiveSectionId({
          scrollY: scrollY,
          headerHeight: headerHeight,
          viewportHeight: viewportHeight,
          documentHeight: documentHeight,
          sections: primaryMetrics,
        });

        setActiveLinks(navLinks, activePrimaryId, true);
      }

      if (subSections.length) {
        var subMetrics = subSections.map(function (section) {
          return { id: section.id, offsetTop: section.offsetTop };
        });

        var activeSubId = computeActiveSectionId({
          scrollY: scrollY,
          headerHeight: headerHeight,
          viewportHeight: viewportHeight,
          documentHeight: documentHeight,
          sections: subMetrics,
        });

        setActiveLinks(subLinks, activeSubId, false);
      }
    };

    // Pantau event scroll dan reset menu mobile saat layar diperbesar ke desktop
    window.addEventListener("scroll", updateOnScroll, { passive: true });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 920) {
        closeAllDropdowns(null);
        if (nav.classList.contains("is-open")) {
          setMenuState(false);
        }
      }
    });

    updateOnScroll();
  }

  // === ANIMASI SCROLL REVEAL ===
  // Memunculkan elemen berkelas .reveal secara halus saat masuk ke layar
  function initScrollReveal() {
    var revealElements = Array.prototype.slice.call(
      document.querySelectorAll(".reveal")
    );

    if (!revealElements.length) {
      return;
    }

    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      revealElements.forEach(function (el) {
        el.classList.add("is-visible");
      });
      return;
    }

    document.documentElement.classList.add("js-reveal-ready");

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) {
            return;
          }

          var target = entry.target;
          var delay = Number(target.getAttribute("data-reveal-delay") || 0);
          if (delay > 0) {
            target.style.transitionDelay = delay + "ms";
          }

          target.classList.add("is-visible");
          observer.unobserve(target);
        });
      },
      {
        threshold: 0.12,
        rootMargin: "0px 0px -36px 0px",
      }
    );

    revealElements.forEach(function (el) {
      observer.observe(el);
    });
  }

  // === ANIMASI ANGKA STATISTIK ===
  // Menjalankan animasi hitung angka statistik saat elemen terlihat di layar
  function initStatCounters() {
    var counters = Array.prototype.slice.call(
      document.querySelectorAll("[data-counter]")
    );

    if (
      !counters.length ||
      prefersReducedMotion ||
      !("IntersectionObserver" in window)
    ) {
      return;
    }

    // Menjalankan animasi pertambahan angka dari 0 sampai nilai target
    var animateCounter = function (el) {
      var target = parseInt(el.getAttribute("data-counter"), 10);
      var suffix = el.getAttribute("data-suffix") || "";
      if (isNaN(target) || target <= 0) {
        return;
      }

      var duration = 850;
      var startTime = null;

      var step = function (timestamp) {
        if (!startTime) {
          startTime = timestamp;
        }
        var progress = Math.min((timestamp - startTime) / duration, 1);
        el.textContent = formatCounterValue(target, progress, suffix);

        if (progress < 1) {
          window.requestAnimationFrame(step);
        } else {
          el.textContent = target + suffix;
        }
      };

      window.requestAnimationFrame(step);
    };

    var statsObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) {
            return;
          }
          animateCounter(entry.target);
          statsObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.35 }
    );

    counters.forEach(function (counterEl) {
      statsObserver.observe(counterEl);
    });
  }

  // === TOMBOL PUSATKAN ULANG PETA ===
  // Mengembalikan tampilan iframe Google Maps ke titik koordinat awal Kebun Inovasi POLIJE
  function initMapRecenter() {
    var mapIframe = document.getElementById("kebun-map-iframe");
    var recenterBtn = document.getElementById("map-recenter-btn");
    var statusEl = document.getElementById("map-status");

    if (!mapIframe || !recenterBtn) {
      return;
    }

    var defaultMapUrl = mapIframe.getAttribute("src");
    var statusTimer = null;
    var spinTimer = null;

    recenterBtn.addEventListener("click", function () {
      if (!isValidMapEmbedUrl(defaultMapUrl)) {
        return;
      }

      recenterBtn.classList.add("is-recentering");
      recenterBtn.setAttribute("aria-busy", "true");

      // Muat ulang iframe secara bersih ke URL embed Kebun Inovasi POLIJE
      // agar posisi & zoom kembali terpusat walau pengguna sudah menggeser peta.
      mapIframe.src = "about:blank";
      window.requestAnimationFrame(function () {
        mapIframe.src = defaultMapUrl;
      });

      if (spinTimer) {
        window.clearTimeout(spinTimer);
      }
      spinTimer = window.setTimeout(function () {
        recenterBtn.classList.remove("is-recentering");
        recenterBtn.removeAttribute("aria-busy");
      }, 480);

      if (statusEl) {
        statusEl.textContent = "Peta dipusatkan kembali ke Kebun Inovasi POLIJE";
        statusEl.classList.add("is-visible");

        if (statusTimer) {
          window.clearTimeout(statusTimer);
        }
        statusTimer = window.setTimeout(function () {
          statusEl.classList.remove("is-visible");
        }, 2600);
      }
    });
  }

  // === INISIALISASI HALAMAN ===
  // Menjalankan seluruh fitur interaktif setelah struktur HTML selesai dimuat
  document.addEventListener("DOMContentLoaded", function () {
    initNavigation();
    initScrollReveal();
    initStatCounters();
    initMapRecenter();
  });
})();