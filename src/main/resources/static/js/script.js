/**
 * Homepage & Catalog script for Athenaeum Digital Library.
 * Integrates GET /api/books, GET /api/books/search, POST /api/issued-books,
 * POST /api/reservations, and POST /api/contact-messages.
 */
(function () {
    "use strict";

    const DL = window.DL;

    const elements = {
        siteHeader: document.getElementById("siteHeader"),
        hamburgerBtn: document.getElementById("hamburgerBtn"),
        mobileDrawer: document.getElementById("mobileDrawer"),
        navActions: document.getElementById("navActions"),
        mobileAuthActions: document.getElementById("mobileAuthActions"),
        heroSecondaryCta: document.getElementById("heroSecondaryCta"),
        heroFrame: document.getElementById("heroFrame"),
        heroIllustration: document.getElementById("heroIllustration"),
        heroLiveSummary: document.getElementById("heroLiveSummary"),

        statTotalTitles: document.getElementById("statTotalTitles"),
        statTotalCopies: document.getElementById("statTotalCopies"),
        statAvailableCopies: document.getElementById("statAvailableCopies"),
        statCategories: document.getElementById("statCategories"),
        statsSourceBadge: document.getElementById("statsSourceBadge"),

        searchInput: document.getElementById("searchInput"),
        clearSearchBtn: document.getElementById("clearSearchBtn"),
        categoryFilter: document.getElementById("categoryFilter"),
        availableOnlyToggle: document.getElementById("availableOnlyToggle"),
        resetFiltersBtn: document.getElementById("resetFiltersBtn"),
        catalogCount: document.getElementById("catalogCount"),
        booksContainer: document.getElementById("booksContainer"),

        bookModal: document.getElementById("bookModal"),
        closeBookModalBtn: document.getElementById("closeBookModalBtn"),
        cancelBookModalBtn: document.getElementById("cancelBookModalBtn"),
        bookModalTitle: document.getElementById("bookModalTitle"),
        modalBookAuthor: document.getElementById("modalBookAuthor"),
        modalBookBadgeHost: document.getElementById("modalBookBadgeHost"),
        modalBookCategory: document.getElementById("modalBookCategory"),
        modalBookIsbn: document.getElementById("modalBookIsbn"),
        modalBookAvailable: document.getElementById("modalBookAvailable"),
        modalBookTotal: document.getElementById("modalBookTotal"),
        modalBookDescription: document.getElementById("modalBookDescription"),
        modalPrimaryActionBtn: document.getElementById("modalPrimaryActionBtn"),

        contactForm: document.getElementById("contactForm"),
        contactName: document.getElementById("contactName"),
        contactEmail: document.getElementById("contactEmail"),
        contactSubject: document.getElementById("contactSubject"),
        contactMessage: document.getElementById("contactMessage"),
        contactSubmitBtn: document.getElementById("contactSubmitBtn"),
        contactFeedback: document.getElementById("contactFeedback"),
        footerYear: document.getElementById("footerYear")
    };

    let allBooks = [];
    let currentModalBook = null;
    let searchDebounceTimer = null;
    let activeSearchController = null;
    let searchSequence = 0;

    /* ------------------------------------------------------------------
       Navigation, Auth Header & Hero Visual Fallback
    ------------------------------------------------------------------ */

    function initNavigation() {
        if (elements.footerYear) {
            elements.footerYear.textContent = String(new Date().getFullYear());
        }

        if (elements.heroIllustration && elements.heroFrame) {
            elements.heroIllustration.addEventListener("error", function () {
                elements.heroFrame.classList.add("is-fallback");
            });
            if (elements.heroIllustration.complete && elements.heroIllustration.naturalWidth === 0) {
                elements.heroFrame.classList.add("is-fallback");
            }
        }

        window.addEventListener("scroll", function () {
            if (!elements.siteHeader) {
                return;
            }
            elements.siteHeader.classList.toggle("is-scrolled", window.scrollY > 14);
        }, { passive: true });

        if (elements.hamburgerBtn && elements.mobileDrawer) {
            elements.hamburgerBtn.addEventListener("click", function () {
                const isOpen = elements.mobileDrawer.classList.toggle("is-open");
                elements.hamburgerBtn.setAttribute("aria-expanded", String(isOpen));
                elements.mobileDrawer.setAttribute("aria-hidden", String(!isOpen));
                const icon = elements.hamburgerBtn.querySelector("i");
                if (icon) {
                    icon.className = isOpen ? "fa-solid fa-xmark" : "fa-solid fa-bars";
                }
            });

            elements.mobileDrawer.querySelectorAll("a").forEach(function (link) {
                link.addEventListener("click", closeMobileDrawer);
            });

            document.addEventListener("keydown", function (e) {
                if (e.key === "Escape" && elements.mobileDrawer.classList.contains("is-open")) {
                    closeMobileDrawer();
                }
            });
        }
    }

    function closeMobileDrawer() {
        if (!elements.mobileDrawer || !elements.hamburgerBtn) {
            return;
        }
        elements.mobileDrawer.classList.remove("is-open");
        elements.hamburgerBtn.setAttribute("aria-expanded", "false");
        elements.mobileDrawer.setAttribute("aria-hidden", "true");
        const icon = elements.hamburgerBtn.querySelector("i");
        if (icon) {
            icon.className = "fa-solid fa-bars";
        }
    }

    function renderAuthNavState() {
        const isLoggedIn = DL.hasValidSession();
        const user = isLoggedIn ? DL.getUser() : null;

        if (!user) {
            return;
        }

        const dashboardHref = DL.getDashboardUrl(user.role);
        const dashboardLabel = String(user.role).toUpperCase() === "ADMIN" ? "Admin Dashboard" : "Dashboard";

        if (elements.navActions) {
            DL.clearElement(elements.navActions);

            const chip = document.createElement("a");
            chip.href = dashboardHref;
            chip.className = "nav-user-chip";
            chip.title = "Open your library dashboard";

            const avatar = document.createElement("span");
            avatar.className = "nav-user-chip__avatar";
            avatar.textContent = DL.getInitials(user.name);

            const nameSpan = document.createElement("span");
            nameSpan.textContent = user.name;

            chip.append(avatar, nameSpan);

            const dashBtn = document.createElement("a");
            dashBtn.href = dashboardHref;
            dashBtn.className = "btn btn--primary btn--sm";
            dashBtn.textContent = dashboardLabel;

            const logoutBtn = document.createElement("button");
            logoutBtn.type = "button";
            logoutBtn.className = "btn btn--ghost btn--sm";
            logoutBtn.textContent = "Logout";
            logoutBtn.addEventListener("click", handleLogout);

            elements.navActions.append(chip, dashBtn, logoutBtn);
        }

        if (elements.mobileAuthActions) {
            DL.clearElement(elements.mobileAuthActions);

            const dashMobile = document.createElement("a");
            dashMobile.href = dashboardHref;
            dashMobile.className = "btn btn--primary btn--sm";
            dashMobile.textContent = dashboardLabel;

            const logoutMobile = document.createElement("button");
            logoutMobile.type = "button";
            logoutMobile.className = "btn btn--secondary btn--sm";
            logoutMobile.textContent = "Logout";
            logoutMobile.addEventListener("click", handleLogout);

            elements.mobileAuthActions.append(dashMobile, logoutMobile);
        }

        if (elements.heroSecondaryCta) {
            elements.heroSecondaryCta.href = dashboardHref;
            const label = elements.heroSecondaryCta.querySelector("span");
            if (label) {
                label.textContent = String(user.role).toUpperCase() === "ADMIN"
                    ? "Open Admin Dashboard"
                    : "Go to Dashboard";
            }
        }

        if (elements.contactName && !elements.contactName.value && user.name) {
            elements.contactName.value = user.name;
        }
        if (elements.contactEmail && !elements.contactEmail.value && user.email) {
            elements.contactEmail.value = user.email;
        }
    }

    function handleLogout() {
        DL.clearAuthSession();
        DL.showToast("You have been signed out.", "info", "Signed Out");
        setTimeout(function () {
            window.location.reload();
        }, 550);
    }

    /* ------------------------------------------------------------------
       Statistics (Strictly Computed From GET /api/books)
    ------------------------------------------------------------------ */

    function updateLibraryStats(books) {
        if (!Array.isArray(books)) {
            return;
        }

        const totalTitles = books.length;
        const totalCopies = books.reduce(function (sum, b) {
            return sum + (Number(b.totalCopies) || 0);
        }, 0);
        const availableCopies = books.reduce(function (sum, b) {
            return sum + (Number(b.availableCopies) || 0);
        }, 0);
        const categorySet = new Set(
            books
                .map(function (b) { return (b.category || "").trim(); })
                .filter(Boolean)
        );

        elements.statTotalTitles.textContent = String(totalTitles);
        elements.statTotalCopies.textContent = String(totalCopies);
        elements.statAvailableCopies.textContent = String(availableCopies);
        elements.statCategories.textContent = String(categorySet.size);

        if (elements.heroLiveSummary) {
            elements.heroLiveSummary.textContent =
                availableCopies + " of " + totalCopies + " copies ready to borrow";
        }
    }

    function setStatsUnavailable() {
        elements.statTotalTitles.textContent = "—";
        elements.statTotalCopies.textContent = "—";
        elements.statAvailableCopies.textContent = "—";
        elements.statCategories.textContent = "—";
        if (elements.heroLiveSummary) {
            elements.heroLiveSummary.textContent = "Catalog temporarily offline";
        }
        if (elements.statsSourceBadge) {
            const span = elements.statsSourceBadge.querySelector("span");
            if (span) {
                span.textContent = "Catalog Sync Unavailable";
            }
        }
    }

    /* ------------------------------------------------------------------
       Catalog Loading, Search & Category Filtering
    ------------------------------------------------------------------ */

    function renderLoadingSkeletons() {
        DL.clearElement(elements.booksContainer);
        if (elements.catalogCount) {
            elements.catalogCount.textContent = "Loading catalog...";
        }

        for (let i = 0; i < 6; i++) {
            const card = document.createElement("div");
            card.className = "skeleton-card";
            card.setAttribute("aria-hidden", "true");

            const cover = document.createElement("div");
            cover.className = "skeleton-line skeleton-line--cover";
            const title = document.createElement("div");
            title.className = "skeleton-line skeleton-line--title";
            const text = document.createElement("div");
            text.className = "skeleton-line skeleton-line--text";
            const btn = document.createElement("div");
            btn.className = "skeleton-line skeleton-line--btn";

            card.append(cover, title, text, btn);
            elements.booksContainer.appendChild(card);
        }
    }

    async function fetchAllBooks() {
        renderLoadingSkeletons();
        try {
            const books = await DL.apiFetch("/api/books", { auth: false });
            allBooks = Array.isArray(books) ? books : [];
            updateLibraryStats(allBooks);
            populateCategoryControls(allBooks);
            applyClientFilters(allBooks);
        } catch (err) {
            setStatsUnavailable();
            if (elements.catalogCount) {
                elements.catalogCount.textContent = "Unable to load catalog";
            }
            DL.clearElement(elements.booksContainer);
            elements.booksContainer.appendChild(
                DL.createErrorState(err.message || "Unable to fetch books from server.", fetchAllBooks)
            );
        }
    }

    function populateCategoryControls(books) {
        const previousSelection = elements.categoryFilter.value;
        const categories = Array.from(
            new Set(
                books
                    .map(function (b) { return (b.category || "").trim(); })
                    .filter(Boolean)
            )
        ).sort(function (a, b) {
            return a.localeCompare(b);
        });

        DL.clearElement(elements.categoryFilter);
        const allOpt = document.createElement("option");
        allOpt.value = "";
        allOpt.textContent = "All Categories";
        elements.categoryFilter.appendChild(allOpt);

        categories.forEach(function (cat) {
            const opt = document.createElement("option");
            opt.value = cat;
            opt.textContent = cat;
            elements.categoryFilter.appendChild(opt);
        });

        if (categories.includes(previousSelection)) {
            elements.categoryFilter.value = previousSelection;
        }
    }

    async function triggerCatalogFilter() {
        const keyword = elements.searchInput.value.trim();
        elements.clearSearchBtn.classList.toggle("is-visible", keyword.length > 0);

        if (!keyword) {
            if (activeSearchController) {
                activeSearchController.abort();
                activeSearchController = null;
            }
            applyClientFilters(allBooks);
            return;
        }

        const seq = ++searchSequence;
        if (activeSearchController) {
            activeSearchController.abort();
        }
        activeSearchController = new AbortController();

        try {
            const results = await DL.apiFetch(
                "/api/books/search?keyword=" + encodeURIComponent(keyword),
                {
                    auth: false,
                    signal: activeSearchController.signal
                }
            );

            if (seq !== searchSequence) {
                return;
            }

            applyClientFilters(Array.isArray(results) ? results : []);
        } catch (err) {
            if (err.name === "AbortError") {
                return;
            }
            DL.clearElement(elements.booksContainer);
            elements.booksContainer.appendChild(
                DL.createErrorState(err.message || "Search failed.", triggerCatalogFilter)
            );
        }
    }

    function applyClientFilters(sourceBooks) {
        const selectedCategory = elements.categoryFilter.value;
        const availableOnly = elements.availableOnlyToggle.checked;

        const filtered = sourceBooks.filter(function (book) {
            const matchesCat = !selectedCategory || book.category === selectedCategory;
            const matchesAvail = !availableOnly || Number(book.availableCopies) > 0;
            return matchesCat && matchesAvail;
        });

        renderBooks(filtered);
    }

    function resetFilters() {
        elements.searchInput.value = "";
        elements.categoryFilter.value = "";
        elements.availableOnlyToggle.checked = false;
        elements.clearSearchBtn.classList.remove("is-visible");
        applyClientFilters(allBooks);
    }

    /* ------------------------------------------------------------------
       Render Book Cards Safely (No untrusted innerHTML)
    ------------------------------------------------------------------ */

    function renderBooks(books) {
        DL.clearElement(elements.booksContainer);

        if (elements.catalogCount) {
            elements.catalogCount.textContent =
                "Showing " + books.length + (books.length === 1 ? " title" : " titles");
        }

        if (books.length === 0) {
            elements.booksContainer.appendChild(
                DL.createEmptyState(
                    "fa-solid fa-magnifying-glass",
                    "No matching books found",
                    "Try adjusting your title search, choosing another category, or clearing filters.",
                    { label: "Reset Filters", onClick: resetFilters }
                )
            );
            return;
        }

        const fragment = document.createDocumentFragment();

        books.forEach(function (book) {
            const available = Number(book.availableCopies) || 0;
            const total = Number(book.totalCopies) || 0;
            const isAvailable = available > 0;
            const theme = DL.getBookTheme(book.category, book.title);

            const card = document.createElement("article");
            card.className = "book-card";

            const cover = document.createElement("div");
            cover.className = "book-card__cover";
            cover.style.setProperty("--book-bg", theme.bg);
            cover.style.setProperty("--book-accent", theme.accent);

            const coverTop = document.createElement("div");
            coverTop.className = "book-card__cover-top";

            const categorySpan = document.createElement("span");
            categorySpan.className = "book-card__category";
            categorySpan.textContent = book.category || "General";

            const isbnSpan = document.createElement("span");
            isbnSpan.className = "book-card__isbn";
            isbnSpan.textContent = book.isbn || "";

            coverTop.append(categorySpan, isbnSpan);

            const titleEl = document.createElement("h3");
            titleEl.className = "book-card__cover-title";
            titleEl.textContent = book.title || "Untitled";

            cover.append(coverTop, titleEl);

            const body = document.createElement("div");
            body.className = "book-card__body";

            const authorEl = document.createElement("p");
            authorEl.className = "book-card__author";
            const authorIcon = document.createElement("i");
            authorIcon.className = "fa-solid fa-feather-pointed";
            authorIcon.setAttribute("aria-hidden", "true");
            const authorText = document.createElement("span");
            authorText.textContent = book.author || "Unknown Author";
            authorEl.append(authorIcon, authorText);

            const descEl = document.createElement("p");
            descEl.className = "book-card__desc";
            descEl.textContent = book.description || "Explore full catalog details and availability for this edition.";

            const availRow = document.createElement("div");
            availRow.className = "book-card__availability";

            const badge = DL.createStatusBadge(
                isAvailable ? "AVAILABLE" : "UNAVAILABLE",
                isAvailable ? "Available" : "Checked Out"
            );

            const copiesEl = document.createElement("span");
            copiesEl.className = "book-card__copies";
            copiesEl.textContent = available + " / " + total + " copies";

            availRow.append(badge, copiesEl);
            body.append(authorEl, descEl, availRow);

            const actions = document.createElement("div");
            actions.className = "book-card__actions";

            const detailsBtn = document.createElement("button");
            detailsBtn.type = "button";
            detailsBtn.className = "btn btn--ghost btn--sm";
            detailsBtn.textContent = "Details";
            detailsBtn.addEventListener("click", function () {
                openBookModal(book);
            });

            const primaryBtn = document.createElement("button");
            primaryBtn.type = "button";
            primaryBtn.className = isAvailable ? "btn btn--primary btn--sm" : "btn btn--gold btn--sm";
            const primaryIcon = document.createElement("i");
            primaryIcon.className = isAvailable ? "fa-solid fa-book-medical" : "fa-solid fa-bookmark";
            primaryIcon.setAttribute("aria-hidden", "true");
            const primaryLabel = document.createElement("span");
            primaryLabel.textContent = isAvailable ? "Borrow Book" : "Reserve Book";
            primaryBtn.append(primaryIcon, primaryLabel);
            primaryBtn.addEventListener("click", function () {
                handleBookAction(book, primaryBtn);
            });

            actions.append(detailsBtn, primaryBtn);
            card.append(cover, body, actions);
            fragment.appendChild(card);
        });

        elements.booksContainer.appendChild(fragment);
    }

    /* ------------------------------------------------------------------
       Book Details Modal & Borrow / Reserve Workflows
    ------------------------------------------------------------------ */

    function openBookModal(book) {
        currentModalBook = book;
        const available = Number(book.availableCopies) || 0;
        const total = Number(book.totalCopies) || 0;
        const isAvailable = available > 0;

        elements.bookModalTitle.textContent = book.title || "Book Details";
        elements.modalBookAuthor.textContent = "by " + (book.author || "Unknown Author");
        elements.modalBookCategory.textContent = book.category || "General";
        elements.modalBookIsbn.textContent = book.isbn || "—";
        elements.modalBookAvailable.textContent = available + " copies";
        elements.modalBookTotal.textContent = total + " copies";
        elements.modalBookDescription.textContent =
            book.description || "No detailed synopsis is stored for this catalog entry.";

        DL.clearElement(elements.modalBookBadgeHost);
        elements.modalBookBadgeHost.appendChild(
            DL.createStatusBadge(
                isAvailable ? "AVAILABLE" : "UNAVAILABLE",
                isAvailable ? "Ready to Borrow" : "All Copies Issued"
            )
        );

        elements.modalPrimaryActionBtn.className = isAvailable ? "btn btn--primary" : "btn btn--gold";
        elements.modalPrimaryActionBtn.textContent = isAvailable ? "Borrow This Book" : "Reserve This Book";

        elements.bookModal.classList.add("is-open");
        elements.bookModal.setAttribute("aria-hidden", "false");
        elements.closeBookModalBtn.focus();
    }

    function closeBookModal() {
        currentModalBook = null;
        elements.bookModal.classList.remove("is-open");
        elements.bookModal.setAttribute("aria-hidden", "true");
    }

    async function handleBookAction(book, triggerButton) {
        if (!DL.hasValidSession()) {
            DL.showToast("Please sign in to borrow or reserve books.", "info", "Sign In Required");
            setTimeout(function () {
                window.location.href = "login.html?redirect=" + encodeURIComponent("index.html#books");
            }, 750);
            return;
        }

        const user = DL.getUser();
        const isAvailable = Number(book.availableCopies) > 0;

        const confirmed = await DL.showConfirmModal({
            title: isAvailable ? "Borrow Book" : "Reserve Book",
            message: isAvailable
                ? "Issue \"" + book.title + "\" to your account (" + user.name + ") for a 14-day loan period?"
                : "All copies of \"" + book.title + "\" are currently out. Place a pending reservation under your account?",
            note: isAvailable
                ? "Standard borrowing period is 14 days. Late returns incur ₹5 per overdue day."
                : "You can view or cancel pending reservations anytime from your Dashboard.",
            confirmLabel: isAvailable ? "Confirm Borrow" : "Place Reservation",
            variant: isAvailable ? "primary" : "gold"
        });

        if (!confirmed) {
            return;
        }

        DL.setButtonLoading(triggerButton, true, isAvailable ? "Issuing..." : "Reserving...");

        try {
            const endpoint = isAvailable ? "/api/issued-books" : "/api/reservations";
            await DL.apiFetch(endpoint, {
                method: "POST",
                auth: true,
                body: {
                    userId: Number(user.id),
                    bookId: Number(book.id)
                }
            });

            DL.showToast(
                isAvailable
                    ? "\"" + book.title + "\" has been issued! View due dates in your Dashboard."
                    : "Reservation placed for \"" + book.title + "\".",
                "success",
                isAvailable ? "Book Borrowed" : "Reservation Confirmed"
            );

            closeBookModal();
            await fetchAllBooks();
        } catch (err) {
            DL.showToast(err.message, "error", isAvailable ? "Unable to Borrow" : "Unable to Reserve");
        } finally {
            DL.setButtonLoading(triggerButton, false);
        }
    }

    function initModalEvents() {
        elements.closeBookModalBtn.addEventListener("click", closeBookModal);
        elements.cancelBookModalBtn.addEventListener("click", closeBookModal);
        elements.bookModal.addEventListener("click", function (e) {
            if (e.target === elements.bookModal) {
                closeBookModal();
            }
        });
        document.addEventListener("keydown", function (e) {
            if (e.key === "Escape" && elements.bookModal.classList.contains("is-open")) {
                closeBookModal();
            }
        });
        elements.modalPrimaryActionBtn.addEventListener("click", function () {
            if (currentModalBook) {
                handleBookAction(currentModalBook, elements.modalPrimaryActionBtn);
            }
        });
    }

    /* ------------------------------------------------------------------
       Contact Form Integration (POST /api/contact-messages)
    ------------------------------------------------------------------ */

    function setFieldError(inputEl, errorId, message) {
        const errorEl = document.getElementById(errorId);
        if (inputEl) {
            inputEl.classList.toggle("is-invalid", Boolean(message));
        }
        if (errorEl) {
            errorEl.textContent = message || "";
            errorEl.classList.toggle("is-visible", Boolean(message));
        }
    }

    function validateContactForm() {
        let valid = true;
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        const nameVal = elements.contactName.value.trim();
        const emailVal = elements.contactEmail.value.trim();
        const subjectVal = elements.contactSubject.value.trim();
        const messageVal = elements.contactMessage.value.trim();

        if (!nameVal) {
            setFieldError(elements.contactName, "contactNameError", "Please enter your name.");
            valid = false;
        } else if (nameVal.length > 100) {
            setFieldError(elements.contactName, "contactNameError", "Name must be 100 characters or fewer.");
            valid = false;
        } else {
            setFieldError(elements.contactName, "contactNameError", "");
        }

        if (!emailVal || !emailRegex.test(emailVal)) {
            setFieldError(elements.contactEmail, "contactEmailError", "Please enter a valid email address.");
            valid = false;
        } else if (emailVal.length > 150) {
            setFieldError(elements.contactEmail, "contactEmailError", "Email must be 150 characters or fewer.");
            valid = false;
        } else {
            setFieldError(elements.contactEmail, "contactEmailError", "");
        }

        if (!subjectVal) {
            setFieldError(elements.contactSubject, "contactSubjectError", "Please provide a subject.");
            valid = false;
        } else if (subjectVal.length > 200) {
            setFieldError(elements.contactSubject, "contactSubjectError", "Subject must be 200 characters or fewer.");
            valid = false;
        } else {
            setFieldError(elements.contactSubject, "contactSubjectError", "");
        }

        if (!messageVal) {
            setFieldError(elements.contactMessage, "contactMessageError", "Please enter your message.");
            valid = false;
        } else {
            setFieldError(elements.contactMessage, "contactMessageError", "");
        }

        return valid;
    }

    function showContactFeedback(message, type) {
        DL.clearElement(elements.contactFeedback);
        elements.contactFeedback.className = "inline-feedback is-visible inline-feedback--" + type;

        const icon = document.createElement("i");
        icon.className = type === "success"
            ? "fa-solid fa-circle-check"
            : "fa-solid fa-circle-exclamation";
        const span = document.createElement("span");
        span.textContent = message;

        elements.contactFeedback.append(icon, span);
    }

    function initContactForm() {
        if (!elements.contactForm) {
            return;
        }

        [
            [elements.contactName, "contactNameError"],
            [elements.contactEmail, "contactEmailError"],
            [elements.contactSubject, "contactSubjectError"],
            [elements.contactMessage, "contactMessageError"]
        ].forEach(function (pair) {
            pair[0].addEventListener("input", function () {
                setFieldError(pair[0], pair[1], "");
            });
        });

        elements.contactForm.addEventListener("submit", async function (e) {
            e.preventDefault();
            elements.contactFeedback.className = "inline-feedback";

            if (!validateContactForm()) {
                return;
            }

            DL.setButtonLoading(elements.contactSubmitBtn, true, "Sending Message...");

            try {
                await DL.apiFetch("/api/contact-messages", {
                    method: "POST",
                    auth: false,
                    optionalAuth: true,
                    redirectOn401: false,
                    body: {
                        name: elements.contactName.value.trim(),
                        email: elements.contactEmail.value.trim(),
                        subject: elements.contactSubject.value.trim(),
                        message: elements.contactMessage.value.trim()
                    }
                });

                DL.showToast("Your message has been delivered to our library desk.", "success", "Message Sent");
                showContactFeedback("Thank you! Your inquiry has been received.", "success");
                elements.contactSubject.value = "";
                elements.contactMessage.value = "";
            } catch (err) {
                DL.showToast(err.message, "error", "Delivery Failed");
                showContactFeedback(err.message, "error");
            } finally {
                DL.setButtonLoading(elements.contactSubmitBtn, false);
            }
        });
    }

    /* ------------------------------------------------------------------
       Bootstrap Catalog Events & Initialize Page
    ------------------------------------------------------------------ */

    function initCatalogEvents() {
        DL.wireSearchClear(elements.searchInput, elements.clearSearchBtn, function () {
            clearTimeout(searchDebounceTimer);
            searchDebounceTimer = setTimeout(triggerCatalogFilter, 250);
        });

        elements.categoryFilter.addEventListener("change", triggerCatalogFilter);
        elements.availableOnlyToggle.addEventListener("change", triggerCatalogFilter);
        elements.resetFiltersBtn.addEventListener("click", resetFilters);
    }

    initNavigation();
    renderAuthNavState();
    initCatalogEvents();
    initModalEvents();
    initContactForm();
    fetchAllBooks();
})();
