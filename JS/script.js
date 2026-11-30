/* ============================================================
   GoVibez — UI Enhancements
   ============================================================ */

document.addEventListener("DOMContentLoaded", () => {

    const signupForm = document.getElementById("signupForm");
    if (signupForm) {
        signupForm.addEventListener("submit", (event) => {
            event.preventDefault();
            window.location.href = "signin.html";
        });
    }

    const signinForm = document.getElementById("signinForm");
    if (signinForm) {
        signinForm.addEventListener("submit", (event) => {
            event.preventDefault();
            window.location.href = "signup.html";
        });
    }

    /* ---------- Scroll reveal animations ---------- */
    const revealEls = document.querySelectorAll(".gv-reveal");
    if ("IntersectionObserver" in window && revealEls.length) {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add("is-visible");
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12 });
        revealEls.forEach((el) => observer.observe(el));
    } else {
        revealEls.forEach((el) => el.classList.add("is-visible"));
    }

    /* ---------- Animated stat counters ---------- */
    const counters = document.querySelectorAll("[data-count]");
    if (counters.length) {
        const animateCount = (el) => {
            const target = parseInt(el.dataset.count, 10);
            const duration = 1400;
            const start = performance.now();
            const tick = (now) => {
                const p = Math.min((now - start) / duration, 1);
                const eased = 1 - Math.pow(1 - p, 3);
                el.textContent = Math.round(target * eased).toLocaleString("en-IN");
                if (p < 1) requestAnimationFrame(tick);
            };
            requestAnimationFrame(tick);
        };

        if ("IntersectionObserver" in window) {
            const countObserver = new IntersectionObserver((entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        animateCount(entry.target);
                        countObserver.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.4 });
            counters.forEach((el) => countObserver.observe(el));
        } else {
            counters.forEach(animateCount);
        }
    }

    /* ---------- Destination search & category filter ---------- */
    const searchInput = document.getElementById("destSearch");
    const filterButtons = document.querySelectorAll("#destFilters .gv-filter-pill");
    const destCards = document.querySelectorAll("#destGrid > .col");
    const noResults = document.getElementById("noResults");

    if (searchInput && destCards.length) {
        let activeFilter = "all";

        const applyFilters = () => {
            const query = searchInput.value.trim().toLowerCase();
            let visible = 0;

            destCards.forEach((card) => {
                const matchesCategory = activeFilter === "all" || card.dataset.category === activeFilter;
                const matchesSearch = !query || (card.dataset.name || "").includes(query);
                const show = matchesCategory && matchesSearch;
                card.classList.toggle("d-none", !show);
                if (show) visible++;
            });

            if (noResults) noResults.classList.toggle("d-none", visible !== 0);
        };

        searchInput.addEventListener("input", applyFilters);

        filterButtons.forEach((btn) => {
            btn.addEventListener("click", () => {
                filterButtons.forEach((b) => b.classList.remove("active"));
                btn.classList.add("active");
                activeFilter = btn.dataset.filter;
                applyFilters();
            });
        });
    }

    /* ---------- Form validation & feedback ---------- */
    document.querySelectorAll("form[novalidate]").forEach((form) => {
        form.addEventListener("submit", (e) => {
            e.preventDefault();
            if (!form.checkValidity()) {
                form.reportValidity();
                return;
            }

            const btn = form.querySelector('button[type="submit"]');
            const originalText = btn ? btn.textContent : "";
            if (btn) {
                btn.disabled = true;
                btn.textContent = "Sending…";
            }

            setTimeout(() => {
                form.reset();
                if (btn) {
                    btn.disabled = false;
                    btn.textContent = "✓ Sent!";
                    setTimeout(() => (btn.textContent = originalText), 2500);
                }
                // Close booking dialog if this form lives inside one
                const dialog = form.closest("dialog");
                if (dialog && typeof dialog.close === "function") {
                    setTimeout(() => dialog.close(), 1200);
                }
            }, 900);
        });
    });

    /* ---------- Pause carousel on hover ---------- */
    const carousel = document.getElementById("heroCarousel");
    if (carousel) {
        carousel.addEventListener("mouseenter", () => {
            const instance = window.bootstrap?.Carousel?.getInstance(carousel);
            instance?.pause();
        });
        carousel.addEventListener("mouseleave", () => {
            const instance = window.bootstrap?.Carousel?.getInstance(carousel);
            instance?.cycle();
        });
    }

    /* ---------- Navbar shadow on scroll ---------- */
    const navbar = document.querySelector(".gv-navbar");
    if (navbar) {
        const onScroll = () => {
            navbar.style.boxShadow = window.scrollY > 8
                ? "0 8px 24px rgba(15, 23, 42, .15)"
                : "";
        };
        window.addEventListener("scroll", onScroll, { passive: true });
        onScroll();
    }
});

/* ============================================================
   Booking wizard (booking.html)
   ============================================================ */
document.addEventListener("DOMContentLoaded", () => {
    const wizard = document.getElementById("bookingWizard");
    if (!wizard) return;

    const steps = Array.from(wizard.querySelectorAll(".gv-wizard-step"));
    const stepperItems = Array.from(document.querySelectorAll("#stepper .gv-step"));
    const stepLines = Array.from(document.querySelectorAll("#stepper .gv-step-line"));
    const btnBack = document.getElementById("btnBack");
    const btnNext = document.getElementById("btnNext");
    const btnConfirm = document.getElementById("btnConfirm");
    const btnDone = document.getElementById("btnDone");
    const pkgError = document.getElementById("pkgError");
    const reviewBox = document.getElementById("reviewBox");
    const successBox = document.getElementById("bookingSuccess");

    let currentStep = 1;
    const state = { package: null, price: 0, days: "", pax: 0 };

    const fmt = (n) => "₹" + n.toLocaleString("en-IN");

    /* ----- helpers ----- */
    const getCheckedPkg = () =>
        wizard.querySelector('input[name="package"]:checked');

    function updateStepper() {
        stepperItems.forEach((el) => {
            const n = parseInt(el.dataset.step, 10);
            el.classList.toggle("active", n === currentStep);
            el.classList.toggle("done", n < currentStep);
        });
        stepLines.forEach((line, i) => line.classList.toggle("done", i < currentStep - 1));
    }

    function updateSummary() {
        const empty = document.getElementById("summaryEmpty");
        const content = document.getElementById("summaryContent");
        const pkg = getCheckedPkg();
        const date = document.getElementById("bkDate").value;
        const paxSel = document.getElementById("bkPax");
        const pax = paxSel.value ? parseInt(paxSel.value, 10) : 0;

        if (!pkg) {
            empty.classList.remove("d-none");
            content.classList.add("d-none");
            return;
        }

        const price = parseInt(pkg.dataset.price, 10);
        state.package = pkg.value;
        state.price = price;
        state.days = pkg.dataset.days;
        state.pax = pax;

        document.getElementById("sumPackage").textContent = pkg.value;
        document.getElementById("sumDuration").textContent = pkg.dataset.days;
        document.getElementById("sumDate").textContent = date
            ? new Date(date + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
            : "Not selected";
        document.getElementById("sumPax").textContent = pax ? pax + (pax === 1 ? " Traveller" : " Travellers") : "Not selected";
        document.getElementById("sumPriceEach").textContent = fmt(price);
        document.getElementById("sumPaxCount").textContent = pax || "—";
        document.getElementById("sumTotal").textContent = pax ? fmt(price * pax) : "—";

        empty.classList.add("d-none");
        content.classList.remove("d-none");
    }

    function validateStep(n) {
        if (n === 1) {
            const ok = !!getCheckedPkg();
            pkgError.classList.toggle("d-none", ok);
            return ok;
        }
        if (n === 2) {
            const fields = ["bkFullName", "bkEmail", "bkPhone", "bkDate", "bkPax", "bkTerms"];
            let ok = true;
            fields.forEach((id) => {
                const el = document.getElementById(id);
                const valid = el.type === "checkbox" ? el.checked : el.checkValidity();
                el.classList.toggle("is-invalid", !valid);
                if (!valid) ok = false;
            });
            return ok;
        }
        return true;
    }

    function renderReview() {
        const pkg = getCheckedPkg();
        if (!pkg) return;
        const pax = parseInt(document.getElementById("bkPax").value, 10) || 0;
        const price = parseInt(pkg.dataset.price, 10);
        const dateStr = document.getElementById("bkDate").value
            ? new Date(document.getElementById("bkDate").value + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })
            : "—";
        const name = document.getElementById("bkFullName").value || "—";
        const email = document.getElementById("bkEmail").value || "—";
        const phone = document.getElementById("bkPhone").value || "—";
        const notes = document.getElementById("bkNotes").value || "None";

        reviewBox.innerHTML = `
            <div class="gv-review-row"><span>Lead Traveller</span><strong>${name}</strong></div>
            <div class="gv-review-row"><span>Email</span><strong>${email}</strong></div>
            <div class="gv-review-row"><span>Phone</span><strong>${phone}</strong></div>
            <div class="gv-review-row"><span>Package</span><strong>${pkg.value}</strong></div>
            <div class="gv-review-row"><span>Duration</span><strong>${pkg.dataset.days}</strong></div>
            <div class="gv-review-row"><span>Travel Date</span><strong>${dateStr}</strong></div>
            <div class="gv-review-row"><span>Travellers</span><strong>${pax}</strong></div>
            <div class="gv-review-row"><span>Special Requests</span><strong>${notes}</strong></div>
            <div class="gv-review-row"><span>Payable Amount</span><strong>${fmt(price * pax)}</strong></div>
        `;
    }

    function showStep(n) {
        currentStep = n;
        steps.forEach((el) => el.classList.toggle("d-none", parseInt(el.dataset.step, 10) !== n));

        btnBack.classList.toggle("d-none", n === 1 || n === 3);
        btnNext.classList.toggle("d-none", n !== 1);
        btnConfirm.classList.toggle("d-none", n !== 3);
        btnDone.classList.toggle("d-none", n !== 3);

        if (n === 3) renderReview();
        updateStepper();
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    /* ----- events ----- */
    wizard.querySelectorAll('input[name="package"]').forEach((radio) => {
        radio.addEventListener("change", () => {
            pkgError.classList.add("d-none");
            updateSummary();
        });
    });

    ["bkDate", "bkPax"].forEach((id) =>
        document.getElementById(id).addEventListener("change", updateSummary)
    );

    btnNext.addEventListener("click", () => {
        if (validateStep(currentStep)) showStep(currentStep + 1);
    });

    btnBack.addEventListener("click", () => {
        if (currentStep > 1) showStep(currentStep - 1);
    });

    btnConfirm.addEventListener("click", () => {
        if (!validateStep(2)) { showStep(2); return; }
        const ref = "GV-" + Math.floor(100000 + Math.random() * 900000);
        document.getElementById("bookingRef").textContent = ref;
        successBox.classList.remove("d-none");
        btnConfirm.classList.add("d-none");
        btnDone.classList.remove("d-none");
        successBox.scrollIntoView({ behavior: "smooth", block: "center" });
    });

    /* ----- deep-link preselect: booking.html?pkg=goa ----- */
    const params = new URLSearchParams(window.location.search);
    const wanted = (params.get("pkg") || "").toLowerCase();
    if (wanted) {
        const map = { goa: 0, manali: 1, kerala: 2, jaipur: 3, kashmir: 4, andaman: 5 };
        const radios = wizard.querySelectorAll('input[name="package"]');
        const idx = map[wanted];
        if (idx !== undefined && radios[idx]) {
            radios[idx].checked = true;
            radios[idx].dispatchEvent(new Event("change"));
        }
    }

    updateStepper();
});

/* ============================================================
   Package category filter (packages.html)
   ============================================================ */
document.addEventListener("DOMContentLoaded", () => {
    const filters = document.querySelectorAll("#pkgFilters .gv-filter-pill");
    const cards = document.querySelectorAll("#pkgGrid > .col");
    const noResults = document.getElementById("pkgNoResults");
    if (!filters.length || !cards.length) return;

    filters.forEach((btn) => {
        btn.addEventListener("click", () => {
            filters.forEach((b) => b.classList.remove("active"));
            btn.classList.add("active");
            const f = btn.dataset.filter;
            let visible = 0;
            cards.forEach((card) => {
                const show = f === "all" || card.dataset.category === f;
                card.classList.toggle("d-none", !show);
                if (show) visible++;
            });
            if (noResults) noResults.classList.toggle("d-none", visible !== 0);
        });
    });
});
