/**
 * PITSTOP CARE — Interactive Frontend Script
 * Handles floating navigation, overlay drawer, scroll reveals,
 * gallery filtering & lightbox, service prefill, and WhatsApp booking enquiries.
 */

(() => {
  "use strict";

  const WHATSAPP_NUMBER = "918008580053";
  const DEMO_STORAGE_KEY = "pitstop_care_demo_enquiries_v1";

  // Available workshop time slots with 24-hour comparison metadata
  const TIME_SLOTS = [
    { label: "09:00 AM", hour: 9, minute: 0 },
    { label: "10:30 AM", hour: 10, minute: 30 },
    { label: "12:00 PM", hour: 12, minute: 0 },
    { label: "02:00 PM", hour: 14, minute: 0 },
    { label: "03:30 PM", hour: 15, minute: 30 },
    { label: "05:00 PM", hour: 17, minute: 0 },
    { label: "06:30 PM", hour: 18, minute: 30 }
  ];

  // ==================== DOM ELEMENTS ====================
  const siteHeader = document.getElementById("siteHeader");
  const menuToggleBtn = document.getElementById("menuToggleBtn");
  const sideNavOverlay = document.getElementById("sideNavOverlay");
  const sideNavBackdrop = document.getElementById("sideNavBackdrop");
  const sideNavCloseBtn = document.getElementById("sideNavCloseBtn");
  const sideNavLinks = document.querySelectorAll(".side-nav-link");
  const inlineNavLinks = document.querySelectorAll(".nav-inline-links a");

  const serviceSelect = document.getElementById("serviceSelect");
  const serviceBookBtns = document.querySelectorAll("[data-service]");
  const footerServiceLinks = document.querySelectorAll("[data-footer-service]");

  const filterChips = document.querySelectorAll(".filter-chip");
  const galleryItems = document.querySelectorAll(".gallery-item");
  const galleryTriggers = document.querySelectorAll(".gallery-trigger");
  const lightbox = document.getElementById("galleryLightbox");
  const lightboxBackdrop = document.getElementById("lightboxBackdrop");
  const lightboxCloseBtn = document.getElementById("lightboxCloseBtn");
  const lightboxImg = document.getElementById("lightboxImg");
  const lightboxTitle = document.getElementById("lightboxTitle");
  const lightboxCaption = document.getElementById("lightboxCaption");

  const bookingForm = document.getElementById("bookingForm");
  const customerNameInput = document.getElementById("customerName");
  const mobileNumberInput = document.getElementById("mobileNumber");
  const vehicleModelInput = document.getElementById("vehicleModel");
  const registrationInput = document.getElementById("registrationNumber");
  const bookingDateInput = document.getElementById("bookingDate");
  const selectedTimeSlotInput = document.getElementById("selectedTimeSlot");
  const timeSlotsGrid = document.getElementById("timeSlotsGrid");
  const slotHelperText = document.getElementById("slotHelperText");
  const resetDemoSlotsBtn = document.getElementById("resetDemoSlotsBtn");
  const additionalReqInput = document.getElementById("additionalRequirements");

  const bookingConfirmation = document.getElementById("bookingConfirmation");
  const confirmationSummary = document.getElementById("confirmationSummary");
  const whatsappProceedBtn = document.getElementById("whatsappProceedBtn");
  const newEnquiryBtn = document.getElementById("newEnquiryBtn");
  const currentYearEl = document.getElementById("currentYear");

  let lastFocusedElement = null;

  // ==================== HELPERS ====================
  function getTodayLocalISO() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function formatDisplayDate(isoDate) {
    if (!isoDate) return "";
    const [year, month, day] = isoDate.split("-").map(Number);
    const dateObj = new Date(year, month - 1, day);
    return dateObj.toLocaleDateString("en-IN", {
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  }

  function normalizePhone(rawValue) {
    const digits = rawValue.replace(/\D/g, "");
    if (digits.length === 12 && digits.startsWith("91")) {
      return digits.slice(2);
    }
    if (digits.length === 11 && digits.startsWith("0")) {
      return digits.slice(1);
    }
    return digits;
  }

  function loadDemoBookings() {
    try {
      const raw = localStorage.getItem(DEMO_STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function saveDemoBookings(map) {
    try {
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(map));
    } catch {
      // Ignore storage quota or private-mode restrictions cleanly
    }
  }

  // ==================== HEADER SCROLL & ACTIVE SECTION ====================
  function handleScrollHeader() {
    if (!siteHeader) return;
    siteHeader.classList.toggle("is-scrolled", window.scrollY > 28);
  }

  function initActiveNavObserver() {
    const sections = document.querySelectorAll("main section[id]");
    if (!("IntersectionObserver" in window) || !sections.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const activeId = entry.target.getAttribute("id");
          inlineNavLinks.forEach((link) => {
            const matches = link.getAttribute("href") === `#${activeId}`;
            link.classList.toggle("active", matches);
          });
        });
      },
      { rootMargin: "-40% 0px -50% 0px" }
    );

    sections.forEach((section) => observer.observe(section));
  }

  // ==================== OVERLAY SIDE NAVIGATION ====================
  function openSideNav() {
    lastFocusedElement = document.activeElement;
    sideNavBackdrop.hidden = false;
    requestAnimationFrame(() => {
      sideNavBackdrop.classList.add("is-visible");
      sideNavOverlay.classList.add("is-open");
    });
    sideNavOverlay.setAttribute("aria-hidden", "false");
    menuToggleBtn.setAttribute("aria-expanded", "true");
    document.body.classList.add("nav-open");
    sideNavCloseBtn.focus();
  }

  function closeSideNav(restoreFocus = true) {
    sideNavBackdrop.classList.remove("is-visible");
    sideNavOverlay.classList.remove("is-open");
    sideNavOverlay.setAttribute("aria-hidden", "true");
    menuToggleBtn.setAttribute("aria-expanded", "false");
    document.body.classList.remove("nav-open");

    setTimeout(() => {
      if (!sideNavOverlay.classList.contains("is-open")) {
        sideNavBackdrop.hidden = true;
      }
    }, 380);

    if (restoreFocus && lastFocusedElement instanceof HTMLElement) {
      lastFocusedElement.focus();
    }
  }

  function initSideNav() {
    if (!menuToggleBtn || !sideNavOverlay) return;

    menuToggleBtn.addEventListener("click", () => {
      const isOpen = sideNavOverlay.classList.contains("is-open");
      if (isOpen) {
        closeSideNav();
      } else {
        openSideNav();
      }
    });

    sideNavCloseBtn.addEventListener("click", () => closeSideNav());
    sideNavBackdrop.addEventListener("click", () => closeSideNav());

    // Close menu automatically when any navigation link is selected
    sideNavLinks.forEach((link) => {
      link.addEventListener("click", () => closeSideNav(false));
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && sideNavOverlay.classList.contains("is-open")) {
        closeSideNav();
      }
    });
  }

  // ==================== SCROLL REVEAL ANIMATIONS ====================
  function initRevealAnimations() {
    const revealEls = document.querySelectorAll(".reveal");
    if (!revealEls.length) return;

    if (!("IntersectionObserver" in window)) {
      revealEls.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -30px 0px" }
    );

    revealEls.forEach((el) => observer.observe(el));
  }

  // ==================== SERVICE PREFILL FROM CARDS & FOOTER ====================
  function prefillServiceAndScroll(serviceName) {
    if (!serviceSelect) return;
    serviceSelect.value = serviceName;
    clearFieldError(serviceSelect, "serviceSelectError");

    const bookingSection = document.getElementById("booking");
    if (bookingSection) {
      bookingSection.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    const selectGroup = serviceSelect.closest(".form-group");
    if (selectGroup) {
      selectGroup.classList.add("is-highlighted");
      setTimeout(() => selectGroup.classList.remove("is-highlighted"), 1600);
    }

    setTimeout(() => {
      customerNameInput?.focus({ preventScroll: true });
    }, 550);
  }

  function initServicePrefill() {
    serviceBookBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const chosenService = btn.getAttribute("data-service");
        if (chosenService) prefillServiceAndScroll(chosenService);
      });
    });

    footerServiceLinks.forEach((link) => {
      link.addEventListener("click", (event) => {
        const chosenService = link.getAttribute("data-footer-service");
        if (chosenService) {
          event.preventDefault();
          prefillServiceAndScroll(chosenService);
        }
      });
    });
  }

  // ==================== GALLERY FILTERS & LIGHTBOX ====================
  function initGallery() {
    filterChips.forEach((chip) => {
      chip.addEventListener("click", () => {
        const filter = chip.getAttribute("data-filter");

        filterChips.forEach((c) => {
          const isActive = c === chip;
          c.classList.toggle("active", isActive);
          c.setAttribute("aria-selected", String(isActive));
        });

        galleryItems.forEach((item) => {
          const category = item.getAttribute("data-category");
          const shouldShow = filter === "all" || category === filter;
          item.classList.toggle("is-hidden", !shouldShow);
        });
      });
    });

    galleryTriggers.forEach((trigger) => {
      trigger.addEventListener("click", () => {
        const img = trigger.querySelector("img");
        if (!img || !lightbox) return;

        lastFocusedElement = document.activeElement;
        lightboxImg.src = img.currentSrc || img.src;
        lightboxImg.alt = img.alt;
        lightboxTitle.textContent = trigger.getAttribute("data-title") || "";
        lightboxCaption.textContent = trigger.getAttribute("data-caption") || "";

        lightbox.hidden = false;
        document.body.classList.add("modal-open");
        lightboxCloseBtn.focus();
      });
    });

    function closeLightbox() {
      if (!lightbox || lightbox.hidden) return;
      lightbox.hidden = true;
      lightboxImg.src = "";
      document.body.classList.remove("modal-open");
      if (lastFocusedElement instanceof HTMLElement) {
        lastFocusedElement.focus();
      }
    }

    lightboxCloseBtn?.addEventListener("click", closeLightbox);
    lightboxBackdrop?.addEventListener("click", closeLightbox);
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && lightbox && !lightbox.hidden) {
        closeLightbox();
      }
    });
  }

  // ==================== BOOKING FORM & TIME SLOTS ====================
  function setFieldError(inputEl, errorId, message) {
    const errorEl = document.getElementById(errorId);
    if (errorEl) errorEl.textContent = message;
    if (inputEl) inputEl.setAttribute("aria-invalid", "true");
  }

  function clearFieldError(inputEl, errorId) {
    const errorEl = document.getElementById(errorId);
    if (errorEl) errorEl.textContent = "";
    if (inputEl) inputEl.removeAttribute("aria-invalid");
  }

  function isSlotPastToday(selectedDate, slot) {
    const todayISO = getTodayLocalISO();
    if (selectedDate !== todayISO) return false;

    const now = new Date();
    const slotTime = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      slot.hour,
      slot.minute,
      0
    );
    // Require at least 15 minutes lead time for same-day slot enquiries
    return slotTime.getTime() <= now.getTime() + 15 * 60 * 1000;
  }

  function renderTimeSlots() {
    if (!timeSlotsGrid || !bookingDateInput) return;

    const selectedDate = bookingDateInput.value;
    const todayISO = getTodayLocalISO();
    const demoBookings = loadDemoBookings();
    const bookedForDate = demoBookings[selectedDate] || [];

    if (resetDemoSlotsBtn) {
      const hasAnyDemoLocks = Object.keys(demoBookings).length > 0;
      resetDemoSlotsBtn.hidden = !hasAnyDemoLocks;
    }

    timeSlotsGrid.innerHTML = "";

    if (!selectedDate || selectedDate < todayISO) {
      selectedTimeSlotInput.value = "";
      slotHelperText.textContent = "Please choose today or an upcoming date to view available slots.";
      return;
    }

    let availableCount = 0;

    TIME_SLOTS.forEach((slot) => {
      const isPastToday = isSlotPastToday(selectedDate, slot);
      // Demo-only local duplicate check; production backend enforces database-level locking
      const isDemoRequested = bookedForDate.includes(slot.label);
      const isDisabled = isPastToday || isDemoRequested;

      if (!isDisabled) availableCount += 1;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "slot-btn";
      btn.setAttribute("role", "radio");
      btn.setAttribute("aria-checked", String(selectedTimeSlotInput.value === slot.label && !isDisabled));
      btn.disabled = isDisabled;

      if (selectedTimeSlotInput.value === slot.label && !isDisabled) {
        btn.classList.add("is-selected");
      } else if (selectedTimeSlotInput.value === slot.label && isDisabled) {
        selectedTimeSlotInput.value = "";
      }

      const timeLabel = document.createElement("span");
      timeLabel.textContent = slot.label;

      const statusHint = document.createElement("small");
      if (isDemoRequested) {
        statusHint.textContent = "Requested (Demo)";
      } else if (isPastToday) {
        statusHint.textContent = "Time Passed";
      } else {
        statusHint.textContent = "Available";
      }

      btn.appendChild(timeLabel);
      btn.appendChild(statusHint);

      btn.addEventListener("click", () => {
        selectedTimeSlotInput.value = slot.label;
        clearFieldError(null, "timeSlotError");

        const allBtns = timeSlotsGrid.querySelectorAll(".slot-btn");
        allBtns.forEach((item) => {
          const active = item === btn;
          item.classList.toggle("is-selected", active);
          item.setAttribute("aria-checked", String(active));
        });
      });

      timeSlotsGrid.appendChild(btn);
    });

    if (availableCount === 0) {
      slotHelperText.textContent = "No remaining slots for this date. Please select another date.";
    } else {
      slotHelperText.textContent = `${availableCount} slot${availableCount > 1 ? "s" : ""} available for ${formatDisplayDate(selectedDate)} (subject to workshop confirmation).`;
    }
  }

  function validateBookingForm() {
    let isValid = true;
    let firstInvalidEl = null;

    const nameVal = customerNameInput.value.trim();
    if (nameVal.length < 2) {
      setFieldError(customerNameInput, "customerNameError", "Please enter your full name (at least 2 characters).");
      isValid = false;
      firstInvalidEl = firstInvalidEl || customerNameInput;
    } else {
      clearFieldError(customerNameInput, "customerNameError");
    }

    const phoneDigits = normalizePhone(mobileNumberInput.value.trim());
    if (!/^[6-9]\d{9}$/.test(phoneDigits)) {
      setFieldError(mobileNumberInput, "mobileNumberError", "Enter a valid 10-digit Indian mobile number.");
      isValid = false;
      firstInvalidEl = firstInvalidEl || mobileNumberInput;
    } else {
      clearFieldError(mobileNumberInput, "mobileNumberError");
    }

    const vehicleVal = vehicleModelInput.value.trim();
    if (vehicleVal.length < 2) {
      setFieldError(vehicleModelInput, "vehicleModelError", "Please enter your vehicle brand and model.");
      isValid = false;
      firstInvalidEl = firstInvalidEl || vehicleModelInput;
    } else {
      clearFieldError(vehicleModelInput, "vehicleModelError");
    }

    const regVal = registrationInput.value.trim();
    if (regVal && !/^[A-Za-z0-9\s-]{4,15}$/.test(regVal)) {
      setFieldError(registrationInput, "registrationNumberError", "Enter a valid registration number or leave blank.");
      isValid = false;
      firstInvalidEl = firstInvalidEl || registrationInput;
    } else {
      clearFieldError(registrationInput, "registrationNumberError");
    }

    if (!serviceSelect.value) {
      setFieldError(serviceSelect, "serviceSelectError", "Please select a service.");
      isValid = false;
      firstInvalidEl = firstInvalidEl || serviceSelect;
    } else {
      clearFieldError(serviceSelect, "serviceSelectError");
    }

    const todayISO = getTodayLocalISO();
    const dateVal = bookingDateInput.value;
    if (!dateVal) {
      setFieldError(bookingDateInput, "bookingDateError", "Please choose a preferred booking date.");
      isValid = false;
      firstInvalidEl = firstInvalidEl || bookingDateInput;
    } else if (dateVal < todayISO) {
      setFieldError(bookingDateInput, "bookingDateError", "Past dates cannot be selected. Please pick today or a future date.");
      isValid = false;
      firstInvalidEl = firstInvalidEl || bookingDateInput;
    } else {
      clearFieldError(bookingDateInput, "bookingDateError");
    }

    const slotVal = selectedTimeSlotInput.value;
    const demoBookings = loadDemoBookings();
    const alreadyRequested = (demoBookings[dateVal] || []).includes(slotVal);

    if (!slotVal) {
      setFieldError(null, "timeSlotError", "Please select an available time slot.");
      isValid = false;
    } else if (alreadyRequested) {
      setFieldError(null, "timeSlotError", "This slot was already requested in this browser demo. Please choose another slot.");
      isValid = false;
    } else {
      clearFieldError(null, "timeSlotError");
    }

    if (firstInvalidEl) {
      firstInvalidEl.focus();
    }

    return isValid;
  }

  function buildWhatsAppMessage(details) {
    const lines = [
      "*PITSTOP CARE — Service Booking Enquiry*",
      `Enquiry Ref: ${details.referenceId}`,
      "",
      `Customer Name: ${details.name}`,
      `Mobile Number: +91 ${details.phone}`,
      `Vehicle: ${details.vehicle}`,
      `Reg. Number: ${details.registration || "Not provided"}`,
      `Service: ${details.service}`,
      `Preferred Date: ${details.displayDate}`,
      `Preferred Time Slot: ${details.timeSlot}`,
      `Additional Notes: ${details.notes || "None"}`,
      "",
      "Note: Submitted via website enquiry form (awaiting PITSTOP CARE confirmation)."
    ];
    return lines.join("\n");
  }

  function renderConfirmation(details, whatsappUrl) {
    if (!bookingConfirmation || !confirmationSummary) return;

    const summaryEntries = [
      ["Enquiry Ref", details.referenceId],
      ["Customer", details.name],
      ["Mobile", `+91 ${details.phone}`],
      ["Vehicle", details.vehicle],
      ["Reg. Number", details.registration || "Not provided"],
      ["Service", details.service],
      ["Date", details.displayDate],
      ["Time Slot", details.timeSlot]
    ];

    confirmationSummary.innerHTML = "";
    summaryEntries.forEach(([label, val]) => {
      const wrapper = document.createElement("div");
      const dt = document.createElement("dt");
      dt.textContent = label;
      const dd = document.createElement("dd");
      dd.textContent = val;
      wrapper.appendChild(dt);
      wrapper.appendChild(dd);
      confirmationSummary.appendChild(wrapper);
    });

    if (whatsappProceedBtn) {
      whatsappProceedBtn.href = whatsappUrl;
    }

    bookingConfirmation.hidden = false;
    bookingConfirmation.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function initBookingSystem() {
    if (!bookingForm || !bookingDateInput) return;

    const todayISO = getTodayLocalISO();
    bookingDateInput.min = todayISO;
    bookingDateInput.value = todayISO;

    renderTimeSlots();

    bookingDateInput.addEventListener("change", () => {
      selectedTimeSlotInput.value = "";
      if (bookingDateInput.value && bookingDateInput.value < getTodayLocalISO()) {
        setFieldError(bookingDateInput, "bookingDateError", "Past dates cannot be selected. Resetting to today.");
        bookingDateInput.value = getTodayLocalISO();
      } else {
        clearFieldError(bookingDateInput, "bookingDateError");
      }
      renderTimeSlots();
    });

    // Clear field errors interactively as the user types
    customerNameInput.addEventListener("input", () => clearFieldError(customerNameInput, "customerNameError"));
    mobileNumberInput.addEventListener("input", () => clearFieldError(mobileNumberInput, "mobileNumberError"));
    vehicleModelInput.addEventListener("input", () => clearFieldError(vehicleModelInput, "vehicleModelError"));
    registrationInput.addEventListener("input", () => clearFieldError(registrationInput, "registrationNumberError"));
    serviceSelect.addEventListener("change", () => clearFieldError(serviceSelect, "serviceSelectError"));

    resetDemoSlotsBtn?.addEventListener("click", () => {
      localStorage.removeItem(DEMO_STORAGE_KEY);
      renderTimeSlots();
    });

    newEnquiryBtn?.addEventListener("click", () => {
      bookingConfirmation.hidden = true;
      bookingForm.reset();
      bookingDateInput.value = getTodayLocalISO();
      selectedTimeSlotInput.value = "";
      renderTimeSlots();
      customerNameInput.focus();
    });

    bookingForm.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!validateBookingForm()) return;

      const phoneDigits = normalizePhone(mobileNumberInput.value.trim());
      const dateISO = bookingDateInput.value;
      const slotLabel = selectedTimeSlotInput.value;

      const details = {
        referenceId: `PC-${dateISO.replace(/-/g, "")}-${Math.floor(1000 + Math.random() * 9000)}`,
        name: customerNameInput.value.trim(),
        phone: phoneDigits,
        vehicle: vehicleModelInput.value.trim(),
        registration: registrationInput.value.trim().toUpperCase(),
        service: serviceSelect.value,
        dateISO,
        displayDate: formatDisplayDate(dateISO),
        timeSlot: slotLabel,
        notes: additionalReqInput.value.trim()
      };

      // Save locally to demonstrate duplicate-slot prevention in frontend demo mode
      const demoBookings = loadDemoBookings();
      if (!demoBookings[dateISO]) demoBookings[dateISO] = [];
      if (!demoBookings[dateISO].includes(slotLabel)) {
        demoBookings[dateISO].push(slotLabel);
        saveDemoBookings(demoBookings);
      }

      const message = buildWhatsAppMessage(details);
      const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

      renderConfirmation(details, whatsappUrl);
      selectedTimeSlotInput.value = "";
      renderTimeSlots();

      // Open WhatsApp chat directly from user submit interaction
      window.open(whatsappUrl, "_blank", "noopener,noreferrer");
    });
  }

  // ==================== FOUNDER SLIDING INTERACTION ====================
  function initFounderSlider() {
    const avatarStage = document.getElementById("founderAvatarStage");
    const founderSection = document.getElementById("founder");
    if (!avatarStage || !founderSection) return;

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Subtle scroll-linked horizontal slide as user scrolls through Founder section
    if (!prefersReducedMotion) {
      let ticking = false;

      const updateScrollSlide = () => {
        const rect = founderSection.getBoundingClientRect();
        const vh = window.innerHeight || 800;
        if (rect.bottom > 0 && rect.top < vh) {
          const progress = (vh / 2 - (rect.top + rect.height / 2)) / vh;
          const clamped = Math.max(-1, Math.min(1, progress));
          const offsetX = clamped * 18;
          avatarStage.style.setProperty("--founder-scroll-x", `${offsetX.toFixed(1)}px`);
        }
        ticking = false;
      };

      window.addEventListener(
        "scroll",
        () => {
          if (!ticking) {
            requestAnimationFrame(updateScrollSlide);
            ticking = true;
          }
        },
        { passive: true }
      );
      updateScrollSlide();
    }

    // Interactive horizontal pointer/touch sliding with spring-back
    let isDragging = false;
    let startX = 0;

    avatarStage.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 && event.pointerType === "mouse") return;
      isDragging = true;
      startX = event.clientX;
      avatarStage.classList.add("is-dragging");
      avatarStage.setPointerCapture(event.pointerId);
    });

    avatarStage.addEventListener("pointermove", (event) => {
      if (!isDragging) return;
      const deltaX = event.clientX - startX;
      const dampened = Math.max(-72, Math.min(72, deltaX * 0.65));
      const rotation = dampened * 0.1;
      avatarStage.style.setProperty("--founder-drag-x", `${dampened.toFixed(1)}px`);
      avatarStage.style.setProperty("--founder-drag-rot", `${rotation.toFixed(2)}deg`);
    });

    const endDrag = (event) => {
      if (!isDragging) return;
      isDragging = false;
      avatarStage.classList.remove("is-dragging");
      avatarStage.style.setProperty("--founder-drag-x", "0px");
      avatarStage.style.setProperty("--founder-drag-rot", "0deg");
      if (avatarStage.hasPointerCapture(event.pointerId)) {
        avatarStage.releasePointerCapture(event.pointerId);
      }
    };

    avatarStage.addEventListener("pointerup", endDrag);
    avatarStage.addEventListener("pointercancel", endDrag);
  }

  // ==================== INITIALIZE APP ====================
  function init() {
    if (currentYearEl) {
      currentYearEl.textContent = String(new Date().getFullYear());
    }

    window.addEventListener("scroll", handleScrollHeader, { passive: true });
    handleScrollHeader();

    initActiveNavObserver();
    initSideNav();
    initRevealAnimations();
    initServicePrefill();
    initGallery();
    initBookingSystem();
    initFounderSlider();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
