/**
 * Admin Dashboard controller for Athenaeum Digital Library.
 * Enforces ADMIN role access on the frontend and integrates all administrative REST APIs.
 */
(function () {
    "use strict";

    const DL = window.DL;
    const authUser = DL.requireRole("ADMIN", "login.html", "dashboard.html");
    if (!authUser) {
        return;
    }

    const SECTION_META = {
        overview: {
            title: "Overview",
            subtitle: "System-wide library catalog, user, circulation, and fine metrics"
        },
        books: {
            title: "Manage Books",
            subtitle: "Create, edit, search, and remove books in the library catalog"
        },
        users: {
            title: "Manage Users",
            subtitle: "Inspect registered library members and administrator accounts"
        },
        issued: {
            title: "Issued Books",
            subtitle: "Monitor all active, overdue, and returned borrowing records"
        },
        reservations: {
            title: "Reservations",
            subtitle: "Track all book reservations and manage pending holds"
        },
        fines: {
            title: "Fine Management",
            subtitle: "Filter overdue fines by payment status and settle pending balances"
        },
        messages: {
            title: "Contact Messages",
            subtitle: "Read visitor and member inquiries submitted through the contact desk"
        }
    };

    const state = {
        userId: authUser.id,
        profile: null,
        books: [],
        users: [],
        usersRoleFilter: "ALL",
        issuedBooks: [],
        currentIssuedList: [],
        issuedStatusFilter: "ALL",
        reservations: [],
        currentReservationsList: [],
        reservationStatusFilter: "ALL",
        fines: [],
        allFinesCache: [],
        fineStatusFilter: "ALL",
        messages: [],
        activeSection: "overview",
        editingBookMinCopies: 1
    };

    const el = {
        sidebar: document.getElementById("adminSidebar"),
        sidebarBackdrop: document.getElementById("sidebarBackdrop"),
        openSidebarBtn: document.getElementById("openSidebarBtn"),
        closeSidebarBtn: document.getElementById("closeSidebarBtn"),
        sidebarNavLinks: document.querySelectorAll(".sidebar-link[data-section]"),
        logoutBtn: document.getElementById("logoutBtn"),

        topbarTitle: document.getElementById("topbarTitle"),
        topbarSubtitle: document.getElementById("topbarSubtitle"),
        topbarRefreshBtn: document.getElementById("topbarRefreshBtn"),
        sidebarAvatar: document.getElementById("sidebarAvatar"),
        sidebarAdminName: document.getElementById("sidebarAdminName"),
        sidebarAdminRole: document.getElementById("sidebarAdminRole"),
        adminTopAvatar: document.getElementById("adminTopAvatar"),
        adminTopName: document.getElementById("adminTopName"),
        adminNameHeading: document.getElementById("adminNameHeading"),
        overviewAddBookBtn: document.getElementById("overviewAddBookBtn"),

        navBooksBadge: document.getElementById("navBooksBadge"),
        navUsersBadge: document.getElementById("navUsersBadge"),
        navIssuedBadge: document.getElementById("navIssuedBadge"),
        navReservationsBadge: document.getElementById("navReservationsBadge"),
        navFinesBadge: document.getElementById("navFinesBadge"),
        navMessagesBadge: document.getElementById("navMessagesBadge"),

        kpiTotalBooks: document.getElementById("kpiTotalBooks"),
        kpiBooksHint: document.getElementById("kpiBooksHint"),
        kpiTotalUsers: document.getElementById("kpiTotalUsers"),
        kpiUsersHint: document.getElementById("kpiUsersHint"),
        kpiIssuedBooks: document.getElementById("kpiIssuedBooks"),
        kpiIssuedHint: document.getElementById("kpiIssuedHint"),
        kpiReservations: document.getElementById("kpiReservations"),
        kpiReservationsHint: document.getElementById("kpiReservationsHint"),
        kpiPendingFines: document.getElementById("kpiPendingFines"),
        kpiPendingFinesHint: document.getElementById("kpiPendingFinesHint"),
        overviewIssuedList: document.getElementById("overviewIssuedList"),
        overviewMessagesList: document.getElementById("overviewMessagesList"),

        adminProfileName: document.getElementById("adminProfileName"),
        adminProfileEmail: document.getElementById("adminProfileEmail"),
        adminProfileRole: document.getElementById("adminProfileRole"),
        adminProfileCreatedAt: document.getElementById("adminProfileCreatedAt"),

        booksSearchInput: document.getElementById("booksSearchInput"),
        clearBooksSearchBtn: document.getElementById("clearBooksSearchBtn"),
        booksCategoryFilter: document.getElementById("booksCategoryFilter"),
        openAddBookBtn: document.getElementById("openAddBookBtn"),
        booksStateHost: document.getElementById("booksStateHost"),
        booksTableWrap: document.getElementById("booksTableWrap"),
        booksTableBody: document.getElementById("booksTableBody"),

        usersSearchInput: document.getElementById("usersSearchInput"),
        clearUsersSearchBtn: document.getElementById("clearUsersSearchBtn"),
        usersRoleFilter: document.getElementById("usersRoleFilter"),
        usersStateHost: document.getElementById("usersStateHost"),
        usersTableWrap: document.getElementById("usersTableWrap"),
        usersTableBody: document.getElementById("usersTableBody"),

        issuedSearchInput: document.getElementById("issuedSearchInput"),
        clearIssuedSearchBtn: document.getElementById("clearIssuedSearchBtn"),
        issuedStatusFilter: document.getElementById("issuedStatusFilter"),
        issuedStateHost: document.getElementById("issuedStateHost"),
        issuedTableWrap: document.getElementById("issuedTableWrap"),
        issuedTableBody: document.getElementById("issuedTableBody"),

        reservationsSearchInput: document.getElementById("reservationsSearchInput"),
        clearReservationsSearchBtn: document.getElementById("clearReservationsSearchBtn"),
        reservationsStatusFilter: document.getElementById("reservationsStatusFilter"),
        reservationsStateHost: document.getElementById("reservationsStateHost"),
        reservationsTableWrap: document.getElementById("reservationsTableWrap"),
        reservationsTableBody: document.getElementById("reservationsTableBody"),

        finesSearchInput: document.getElementById("finesSearchInput"),
        clearFinesSearchBtn: document.getElementById("clearFinesSearchBtn"),
        adminFineStatusSelect: document.getElementById("adminFineStatusSelect"),
        adminFinesPendingTotal: document.getElementById("adminFinesPendingTotal"),
        adminFinesPaidTotal: document.getElementById("adminFinesPaidTotal"),
        finesStateHost: document.getElementById("finesStateHost"),
        finesTableWrap: document.getElementById("finesTableWrap"),
        finesTableBody: document.getElementById("finesTableBody"),

        messagesSearchInput: document.getElementById("messagesSearchInput"),
        clearMessagesSearchBtn: document.getElementById("clearMessagesSearchBtn"),
        messagesStateHost: document.getElementById("messagesStateHost"),
        messagesTableWrap: document.getElementById("messagesTableWrap"),
        messagesTableBody: document.getElementById("messagesTableBody"),

        bookFormModal: document.getElementById("bookFormModal"),
        bookFormModalTitle: document.getElementById("bookFormModalTitle"),
        closeBookFormModalBtn: document.getElementById("closeBookFormModalBtn"),
        cancelBookFormBtn: document.getElementById("cancelBookFormBtn"),
        bookForm: document.getElementById("bookForm"),
        bookIdInput: document.getElementById("bookIdInput"),
        bookTitleInput: document.getElementById("bookTitleInput"),
        bookAuthorInput: document.getElementById("bookAuthorInput"),
        bookIsbnInput: document.getElementById("bookIsbnInput"),
        bookCategoryInput: document.getElementById("bookCategoryInput"),
        bookCopiesInput: document.getElementById("bookCopiesInput"),
        bookCopiesHint: document.getElementById("bookCopiesHint"),
        bookDescriptionInput: document.getElementById("bookDescriptionInput"),
        saveBookBtn: document.getElementById("saveBookBtn"),

        messageReaderModal: document.getElementById("messageReaderModal"),
        closeMessageModalBtn: document.getElementById("closeMessageModalBtn"),
        closeMessageModalFooterBtn: document.getElementById("closeMessageModalFooterBtn"),
        msgModalName: document.getElementById("msgModalName"),
        msgModalEmail: document.getElementById("msgModalEmail"),
        msgModalId: document.getElementById("msgModalId"),
        msgModalDate: document.getElementById("msgModalDate"),
        msgModalSubject: document.getElementById("msgModalSubject"),
        msgModalBody: document.getElementById("msgModalBody")
    };

    /* ------------------------------------------------------------------
       Shared Table State & Identity Helpers
    ------------------------------------------------------------------ */

    function updateIdentityDisplay(name, role) {
        const displayName = name || "Administrator";
        const normalizedRole = String(role || "ADMIN").toUpperCase();
        const roleLabel = normalizedRole === "ADMIN" ? "Admin" : "Member";
        const initials = DL.getInitials(displayName);

        el.sidebarAvatar.textContent = initials;
        el.adminTopAvatar.textContent = initials;
        el.sidebarAdminName.textContent = displayName;
        el.sidebarAdminRole.textContent = roleLabel;
        el.adminTopName.textContent = displayName;
        el.adminNameHeading.textContent = displayName;
    }

    function handleForbiddenError(err) {
        if (err && err.status === 403) {
            DL.showToast(
                "Administrator privileges are required to access this section.",
                "error",
                "Access Denied (403)"
            );
            setTimeout(function () {
                window.location.replace("dashboard.html");
            }, 900);
            return true;
        }
        return false;
    }

    function showTableLoading(stateHost, tableWrap, message) {
        tableWrap.style.display = "none";
        DL.clearElement(stateHost);

        const wrap = document.createElement("div");
        wrap.className = "loading-inline";
        const icon = document.createElement("i");
        icon.className = "fa-solid fa-spinner fa-spin";
        const span = document.createElement("span");
        span.textContent = message || "Loading records...";
        wrap.append(icon, span);
        stateHost.appendChild(wrap);
    }

    function showTableEmptyOrError(stateHost, tableWrap, node) {
        tableWrap.style.display = "none";
        DL.clearElement(stateHost);
        stateHost.appendChild(node);
    }

    function showTableContent(stateHost, tableWrap) {
        DL.clearElement(stateHost);
        tableWrap.style.display = "block";
    }

    /* ------------------------------------------------------------------
       Navigation & Sidebar Drawer
    ------------------------------------------------------------------ */

    function openMobileSidebar() {
        el.sidebar.classList.add("is-open");
        el.sidebarBackdrop.classList.add("is-open");
        el.openSidebarBtn.setAttribute("aria-expanded", "true");
    }

    function closeMobileSidebar() {
        el.sidebar.classList.remove("is-open");
        el.sidebarBackdrop.classList.remove("is-open");
        el.openSidebarBtn.setAttribute("aria-expanded", "false");
    }

    function switchSection(sectionKey) {
        if (!SECTION_META[sectionKey]) {
            sectionKey = "overview";
        }
        state.activeSection = sectionKey;

        el.sidebarNavLinks.forEach(function (btn) {
            btn.classList.toggle("is-active", btn.getAttribute("data-section") === sectionKey);
        });

        Object.keys(SECTION_META).forEach(function (key) {
            const panel = document.getElementById(key + "Section");
            if (panel) {
                panel.classList.toggle("is-active", key === sectionKey);
            }
        });

        el.topbarTitle.textContent = SECTION_META[sectionKey].title;
        el.topbarSubtitle.textContent = SECTION_META[sectionKey].subtitle;

        if (window.location.hash !== "#" + sectionKey) {
            history.replaceState(null, "", "#" + sectionKey);
        }

        closeMobileSidebar();

        if (sectionKey === "books") {
            loadBooks();
        } else if (sectionKey === "users") {
            loadUsers();
        } else if (sectionKey === "issued") {
            loadIssuedBooks(state.issuedStatusFilter);
        } else if (sectionKey === "reservations") {
            loadReservations(state.reservationStatusFilter);
        } else if (sectionKey === "fines") {
            loadFines(state.fineStatusFilter);
        } else if (sectionKey === "messages") {
            loadContactMessages();
        }
    }

    function initNavigation() {
        el.openSidebarBtn.addEventListener("click", openMobileSidebar);
        el.closeSidebarBtn.addEventListener("click", closeMobileSidebar);
        el.sidebarBackdrop.addEventListener("click", closeMobileSidebar);

        document.addEventListener("keydown", function (e) {
            if (e.key === "Escape") {
                if (el.bookFormModal.classList.contains("is-open")) {
                    closeBookFormModal();
                } else if (el.messageReaderModal.classList.contains("is-open")) {
                    closeMessageModal();
                } else if (el.sidebar.classList.contains("is-open")) {
                    closeMobileSidebar();
                }
            }
        });

        el.sidebarNavLinks.forEach(function (btn) {
            btn.addEventListener("click", function () {
                switchSection(btn.getAttribute("data-section"));
            });
        });

        document.querySelectorAll("[data-jump-section]").forEach(function (btn) {
            btn.addEventListener("click", function () {
                switchSection(btn.getAttribute("data-jump-section"));
            });
        });

        el.topbarRefreshBtn.addEventListener("click", async function () {
            DL.setButtonLoading(el.topbarRefreshBtn, true, "Syncing...");
            await refreshAllAdminData(true);
            DL.setButtonLoading(el.topbarRefreshBtn, false);
        });

        el.logoutBtn.addEventListener("click", function () {
            DL.clearAuthSession();
            DL.showToast("Signed out of Admin Console.", "info", "Logged Out");
            setTimeout(function () {
                window.location.href = "index.html";
            }, 450);
        });
    }

    /* ------------------------------------------------------------------
       Admin Profile & Overview Statistics
    ------------------------------------------------------------------ */

    async function loadAdminProfile() {
        try {
            const user = await DL.apiFetch("/api/users/" + encodeURIComponent(state.userId), {
                auth: true
            });
            if (!user || String(user.role).toUpperCase() !== "ADMIN") {
                window.location.replace("dashboard.html");
                return;
            }
            state.profile = user;
            localStorage.setItem(DL.AUTH_KEYS.userName, user.name || "");
            localStorage.setItem(DL.AUTH_KEYS.userEmail, user.email || "");
            localStorage.setItem(DL.AUTH_KEYS.userRole, user.role || "ADMIN");

            updateIdentityDisplay(user.name, user.role);
            el.adminProfileName.textContent = user.name || "—";
            el.adminProfileEmail.textContent = user.email || "—";
            el.adminProfileRole.textContent = user.role || "ADMIN";
            el.adminProfileCreatedAt.textContent = DL.formatDate(user.createdAt);
        } catch (err) {
            if (!handleForbiddenError(err)) {
                DL.showToast(err.message, "error", "Profile Load Failed");
            }
        }
    }

    function updateOverviewStats() {
        const totalCopies = state.books.reduce(function (s, b) { return s + (Number(b.totalCopies) || 0); }, 0);
        const availCopies = state.books.reduce(function (s, b) { return s + (Number(b.availableCopies) || 0); }, 0);
        el.kpiTotalBooks.textContent = String(state.books.length);
        el.kpiBooksHint.textContent = availCopies + " / " + totalCopies + " copies available";
        el.navBooksBadge.textContent = String(state.books.length);

        const adminCount = state.users.filter(function (u) { return u.role === "ADMIN"; }).length;
        const memberCount = state.users.length - adminCount;
        el.kpiTotalUsers.textContent = String(state.users.length);
        el.kpiUsersHint.textContent = memberCount + " members • " + adminCount + " admins";
        el.navUsersBadge.textContent = String(state.users.length);

        const activeIssued = state.issuedBooks.filter(function (i) {
            return i.status === "ISSUED" || i.status === "OVERDUE";
        });
        const overdueCount = state.issuedBooks.filter(function (i) { return i.status === "OVERDUE"; }).length;
        el.kpiIssuedBooks.textContent = String(state.issuedBooks.length);
        el.kpiIssuedHint.textContent = activeIssued.length + " active • " + overdueCount + " overdue";
        el.navIssuedBadge.textContent = String(activeIssued.length);

        const pendingResCount = state.reservations.filter(function (r) { return r.status === "PENDING"; }).length;
        el.kpiReservations.textContent = String(state.reservations.length);
        el.kpiReservationsHint.textContent = pendingResCount + " pending holds";
        el.navReservationsBadge.textContent = String(pendingResCount);

        const pendingFines = state.allFinesCache.filter(function (f) { return f.paymentStatus === "PENDING"; });
        const pendingSum = pendingFines.reduce(function (s, f) { return s + (Number(f.amount) || 0); }, 0);
        el.kpiPendingFines.textContent = String(pendingFines.length);
        el.kpiPendingFinesHint.textContent = DL.formatCurrency(pendingSum) + " unpaid total";
        el.navFinesBadge.textContent = String(pendingFines.length);

        el.navMessagesBadge.textContent = String(state.messages.length);

        renderOverviewActivityLists();
    }

    function renderOverviewActivityLists() {
        DL.clearElement(el.overviewIssuedList);
        if (state.issuedBooks.length === 0) {
            el.overviewIssuedList.appendChild(
                DL.createEmptyState("fa-solid fa-book-open", "No issued records", "Borrowing activity will appear here once members issue books.")
            );
        } else {
            const list = document.createElement("div");
            list.className = "mini-list";
            state.issuedBooks.slice(0, 5).forEach(function (item) {
                const row = document.createElement("div");
                row.className = "mini-list-item";

                const left = document.createElement("div");
                const title = document.createElement("div");
                title.className = "mini-list-item__title";
                title.textContent = item.bookTitle || "Untitled Book";
                const sub = document.createElement("div");
                sub.className = "mini-list-item__sub";
                sub.textContent = (item.userName || "Member") + " • Due " + DL.formatDate(item.dueDate);
                left.append(title, sub);

                row.append(left, DL.createStatusBadge(item.status));
                list.appendChild(row);
            });
            el.overviewIssuedList.appendChild(list);
        }

        DL.clearElement(el.overviewMessagesList);
        if (state.messages.length === 0) {
            el.overviewMessagesList.appendChild(
                DL.createEmptyState("fa-regular fa-envelope-open", "No contact inquiries", "Submitted contact messages will appear here.")
            );
        } else {
            const msgList = document.createElement("div");
            msgList.className = "mini-list";
            state.messages.slice(0, 3).forEach(function (m) {
                const row = document.createElement("div");
                row.className = "mini-list-item";

                const left = document.createElement("div");
                const subj = document.createElement("div");
                subj.className = "mini-list-item__title";
                subj.textContent = m.subject || "Inquiry";
                const sub = document.createElement("div");
                sub.className = "mini-list-item__sub";
                sub.textContent = (m.name || "Visitor") + " • " + DL.formatDateTime(m.createdAt);
                left.append(subj, sub);

                const readBtn = DL.createActionButton({
                    label: "Read",
                    iconClass: "fa-regular fa-envelope-open",
                    className: "btn btn--ghost btn--sm",
                    onClick: function () {
                        openMessageModal(m.id);
                    }
                });

                row.append(left, readBtn);
                msgList.appendChild(row);
            });
            el.overviewMessagesList.appendChild(msgList);
        }
    }

    /* ------------------------------------------------------------------
       Manage Books (GET /api/books, GET /{id}, POST, PUT, DELETE)
    ------------------------------------------------------------------ */

    async function loadBooks() {
        showTableLoading(el.booksStateHost, el.booksTableWrap, "Loading catalog books...");
        try {
            const data = await DL.apiFetch("/api/books", { auth: true });
            state.books = Array.isArray(data) ? data : [];
            populateBookCategoryOptions();
            applyBooksFilter();
            updateOverviewStats();
        } catch (err) {
            if (!handleForbiddenError(err)) {
                showTableEmptyOrError(
                    el.booksStateHost,
                    el.booksTableWrap,
                    DL.createErrorState(err.message, loadBooks)
                );
            }
        }
    }

    function populateBookCategoryOptions() {
        const previous = el.booksCategoryFilter.value;
        const cats = Array.from(
            new Set(state.books.map(function (b) { return (b.category || "").trim(); }).filter(Boolean))
        ).sort(function (a, b) { return a.localeCompare(b); });

        DL.clearElement(el.booksCategoryFilter);
        const allOpt = document.createElement("option");
        allOpt.value = "";
        allOpt.textContent = "All Categories";
        el.booksCategoryFilter.appendChild(allOpt);

        cats.forEach(function (cat) {
            const opt = document.createElement("option");
            opt.value = cat;
            opt.textContent = cat;
            el.booksCategoryFilter.appendChild(opt);
        });

        if (cats.includes(previous)) {
            el.booksCategoryFilter.value = previous;
        }
    }

    function applyBooksFilter() {
        const query = el.booksSearchInput.value.trim().toLowerCase();
        const cat = el.booksCategoryFilter.value;

        const filtered = state.books.filter(function (b) {
            const matchesCat = !cat || b.category === cat;
            const haystack = [b.id, b.title, b.author, b.isbn, b.category]
                .map(function (v) { return String(v || "").toLowerCase(); })
                .join(" ");
            return matchesCat && (!query || haystack.includes(query));
        });

        renderBooksTable(filtered);
    }

    function renderBooksTable(books) {
        DL.clearElement(el.booksTableBody);

        if (books.length === 0) {
            showTableEmptyOrError(
                el.booksStateHost,
                el.booksTableWrap,
                DL.createEmptyState(
                    "fa-solid fa-swatchbook",
                    "No books match your view",
                    state.books.length === 0
                        ? "Add your first book to populate the digital library catalog."
                        : "Try clearing the search query or choosing another category.",
                    state.books.length === 0
                        ? { label: "Add Book", onClick: openAddBookModal }
                        : null
                )
            );
            return;
        }

        showTableContent(el.booksStateHost, el.booksTableWrap);

        books.forEach(function (book) {
            const row = document.createElement("tr");

            const idTd = document.createElement("td");
            idTd.setAttribute("data-label", "ID");
            idTd.className = "mono-cell";
            idTd.textContent = "#" + book.id;

            const titleTd = document.createElement("td");
            titleTd.setAttribute("data-label", "Title");
            const titleSpan = document.createElement("span");
            titleSpan.className = "table-book-title";
            titleSpan.textContent = book.title || "Untitled";
            titleTd.appendChild(titleSpan);

            const authorTd = document.createElement("td");
            authorTd.setAttribute("data-label", "Author");
            authorTd.textContent = book.author || "—";

            const isbnTd = document.createElement("td");
            isbnTd.setAttribute("data-label", "ISBN");
            isbnTd.className = "mono-cell";
            isbnTd.textContent = book.isbn || "—";

            const catTd = document.createElement("td");
            catTd.setAttribute("data-label", "Category");
            catTd.textContent = book.category || "—";

            const totalTd = document.createElement("td");
            totalTd.setAttribute("data-label", "Total Copies");
            totalTd.className = "mono-cell";
            totalTd.textContent = String(book.totalCopies ?? 0);

            const availTd = document.createElement("td");
            availTd.setAttribute("data-label", "Available Copies");
            const avail = Number(book.availableCopies) || 0;
            const badge = DL.createStatusBadge(
                avail > 0 ? "AVAILABLE" : "UNAVAILABLE",
                avail + " available"
            );
            availTd.appendChild(badge);

            const actionTd = document.createElement("td");
            actionTd.setAttribute("data-label", "Actions");
            actionTd.className = "col-actions";
            const actionsWrap = document.createElement("div");
            actionsWrap.className = "table-actions";

            const editBtn = DL.createActionButton({
                label: "Edit",
                iconClass: "fa-solid fa-pen-to-square",
                className: "btn btn--secondary btn--sm",
                onClick: function () {
                    openEditBookModal(book.id);
                }
            });

            const deleteBtn = DL.createActionButton({
                label: "Delete",
                iconClass: "fa-regular fa-trash-can",
                className: "btn btn--outline-danger btn--sm",
                onClick: function () {
                    handleDeleteBook(book, deleteBtn);
                }
            });

            actionsWrap.append(editBtn, deleteBtn);
            actionTd.appendChild(actionsWrap);

            row.append(idTd, titleTd, authorTd, isbnTd, catTd, totalTd, availTd, actionTd);
            el.booksTableBody.appendChild(row);
        });
    }

    function clearBookFormErrors() {
        [
            [el.bookTitleInput, "bookTitleError"],
            [el.bookAuthorInput, "bookAuthorError"],
            [el.bookIsbnInput, "bookIsbnError"],
            [el.bookCategoryInput, "bookCategoryError"],
            [el.bookCopiesInput, "bookCopiesError"]
        ].forEach(function (pair) {
            pair[0].classList.remove("is-invalid");
            const err = document.getElementById(pair[1]);
            if (err) {
                err.textContent = "";
                err.classList.remove("is-visible");
            }
        });
    }

    function setBookFieldError(input, errId, msg) {
        input.classList.toggle("is-invalid", Boolean(msg));
        const errEl = document.getElementById(errId);
        if (errEl) {
            errEl.textContent = msg || "";
            errEl.classList.toggle("is-visible", Boolean(msg));
        }
    }

    function openAddBookModal() {
        clearBookFormErrors();
        el.bookForm.reset();
        el.bookIdInput.value = "";
        state.editingBookMinCopies = 1;
        el.bookCopiesInput.min = "1";
        el.bookCopiesHint.textContent = "Minimum 1 copy required.";
        el.bookFormModalTitle.textContent = "Add New Book";
        el.saveBookBtn.textContent = "Add Book";
        el.bookFormModal.classList.add("is-open");
        el.bookFormModal.setAttribute("aria-hidden", "false");
        el.bookTitleInput.focus();
    }

    async function openEditBookModal(bookId) {
        clearBookFormErrors();
        el.bookFormModalTitle.textContent = "Edit Book";
        el.saveBookBtn.textContent = "Update Book";

        try {
            const book = await DL.apiFetch("/api/books/" + encodeURIComponent(bookId), { auth: true });
            const issuedCount = Math.max(0, (Number(book.totalCopies) || 0) - (Number(book.availableCopies) || 0));
            const minValid = Math.max(1, issuedCount);

            state.editingBookMinCopies = minValid;
            el.bookIdInput.value = String(book.id);
            el.bookTitleInput.value = book.title || "";
            el.bookAuthorInput.value = book.author || "";
            el.bookIsbnInput.value = book.isbn || "";
            el.bookCategoryInput.value = book.category || "";
            el.bookCopiesInput.value = String(book.totalCopies ?? 1);
            el.bookCopiesInput.min = String(minValid);
            el.bookCopiesHint.textContent = issuedCount > 0
                ? issuedCount + " " + (issuedCount === 1 ? "copy is" : "copies are") + " currently issued (minimum total: " + minValid + ")."
                : "Minimum 1 copy required.";
            el.bookDescriptionInput.value = book.description || "";

            el.bookFormModal.classList.add("is-open");
            el.bookFormModal.setAttribute("aria-hidden", "false");
            el.bookTitleInput.focus();
        } catch (err) {
            if (!handleForbiddenError(err)) {
                DL.showToast(err.message, "error", "Unable to Load Book");
            }
        }
    }

    function closeBookFormModal() {
        el.bookFormModal.classList.remove("is-open");
        el.bookFormModal.setAttribute("aria-hidden", "true");
    }

    function validateBookForm() {
        let valid = true;

        const title = el.bookTitleInput.value.trim();
        const author = el.bookAuthorInput.value.trim();
        const isbn = el.bookIsbnInput.value.trim();
        const category = el.bookCategoryInput.value.trim();
        const totalCopiesRaw = el.bookCopiesInput.value.trim();
        const totalCopies = Number(totalCopiesRaw);

        if (!title) {
            setBookFieldError(el.bookTitleInput, "bookTitleError", "Book title is required.");
            valid = false;
        } else {
            setBookFieldError(el.bookTitleInput, "bookTitleError", "");
        }

        if (!author) {
            setBookFieldError(el.bookAuthorInput, "bookAuthorError", "Author name is required.");
            valid = false;
        } else {
            setBookFieldError(el.bookAuthorInput, "bookAuthorError", "");
        }

        if (!isbn) {
            setBookFieldError(el.bookIsbnInput, "bookIsbnError", "ISBN is required.");
            valid = false;
        } else {
            setBookFieldError(el.bookIsbnInput, "bookIsbnError", "");
        }

        if (!category) {
            setBookFieldError(el.bookCategoryInput, "bookCategoryError", "Category is required.");
            valid = false;
        } else {
            setBookFieldError(el.bookCategoryInput, "bookCategoryError", "");
        }

        if (!totalCopiesRaw || !Number.isInteger(totalCopies) || totalCopies < 1) {
            setBookFieldError(el.bookCopiesInput, "bookCopiesError", "Total copies must be an integer of at least 1.");
            valid = false;
        } else if (totalCopies < state.editingBookMinCopies) {
            setBookFieldError(
                el.bookCopiesInput,
                "bookCopiesError",
                "Total copies cannot be less than currently issued copies (" + state.editingBookMinCopies + ")."
            );
            valid = false;
        } else {
            setBookFieldError(el.bookCopiesInput, "bookCopiesError", "");
        }

        return valid;
    }

    async function handleBookFormSubmit(e) {
        e.preventDefault();
        if (!validateBookForm()) {
            return;
        }

        const editingId = el.bookIdInput.value.trim();
        const isEdit = Boolean(editingId);

        // Exact BookRequest DTO fields
        const payload = {
            title: el.bookTitleInput.value.trim(),
            author: el.bookAuthorInput.value.trim(),
            isbn: el.bookIsbnInput.value.trim(),
            category: el.bookCategoryInput.value.trim(),
            description: el.bookDescriptionInput.value.trim(),
            totalCopies: Number(el.bookCopiesInput.value.trim())
        };

        DL.setButtonLoading(el.saveBookBtn, true, isEdit ? "Updating..." : "Adding...");

        try {
            if (isEdit) {
                await DL.apiFetch("/api/books/" + encodeURIComponent(editingId), {
                    method: "PUT",
                    auth: true,
                    body: payload
                });
                DL.showToast("\"" + payload.title + "\" updated successfully.", "success", "Book Updated");
            } else {
                await DL.apiFetch("/api/books", {
                    method: "POST",
                    auth: true,
                    body: payload
                });
                DL.showToast("\"" + payload.title + "\" added to catalog.", "success", "Book Added");
            }

            closeBookFormModal();
            await loadBooks();
        } catch (err) {
            if (!handleForbiddenError(err)) {
                DL.showToast(err.message, "error", isEdit ? "Update Failed" : "Create Failed");
            }
        } finally {
            DL.setButtonLoading(el.saveBookBtn, false);
        }
    }

    async function handleDeleteBook(book, triggerBtn) {
        const confirmed = await DL.showConfirmModal({
            title: "Delete Book",
            message: "Delete \"" + book.title + "\" (ISBN: " + book.isbn + ") from the library catalog?",
            note: "Books with existing issue history or reservation history cannot be deleted by library policy.",
            confirmLabel: "Delete Book",
            variant: "danger"
        });

        if (!confirmed) {
            return;
        }

        DL.setButtonLoading(triggerBtn, true, "Deleting...");

        try {
            await DL.apiFetch("/api/books/" + encodeURIComponent(book.id), {
                method: "DELETE",
                auth: true
            });
            DL.showToast("\"" + book.title + "\" deleted from catalog.", "success", "Book Deleted");
            await loadBooks();
        } catch (err) {
            if (!handleForbiddenError(err)) {
                DL.showToast(err.message, "error", "Delete Blocked");
            }
            DL.setButtonLoading(triggerBtn, false);
        }
    }

    /* ------------------------------------------------------------------
       Manage Users (GET /api/users)
    ------------------------------------------------------------------ */

    async function loadUsers() {
        showTableLoading(el.usersStateHost, el.usersTableWrap, "Loading users...");
        try {
            const data = await DL.apiFetch("/api/users", { auth: true });
            state.users = Array.isArray(data) ? data : [];
            applyUsersFilter();
            updateOverviewStats();
        } catch (err) {
            if (!handleForbiddenError(err)) {
                showTableEmptyOrError(
                    el.usersStateHost,
                    el.usersTableWrap,
                    DL.createErrorState(err.message, loadUsers)
                );
            }
        }
    }

    function applyUsersFilter() {
        const query = el.usersSearchInput.value.trim().toLowerCase();
        const roleFilter = state.usersRoleFilter;

        const filtered = state.users.filter(function (u) {
            const matchesRole = roleFilter === "ALL" || u.role === roleFilter;
            const haystack = [u.id, u.name, u.email, u.role]
                .map(function (v) { return String(v || "").toLowerCase(); })
                .join(" ");
            return matchesRole && (!query || haystack.includes(query));
        });

        renderUsersTable(filtered);
    }

    function renderUsersTable(users) {
        DL.clearElement(el.usersTableBody);

        if (users.length === 0) {
            showTableEmptyOrError(
                el.usersStateHost,
                el.usersTableWrap,
                DL.createEmptyState("fa-solid fa-users", "No matching users found", "Adjust your role filter or search terms to view accounts.")
            );
            return;
        }

        showTableContent(el.usersStateHost, el.usersTableWrap);

        users.forEach(function (user) {
            const row = document.createElement("tr");

            const idTd = document.createElement("td");
            idTd.setAttribute("data-label", "User ID");
            idTd.className = "mono-cell";
            idTd.textContent = "#" + user.id;

            const nameTd = document.createElement("td");
            nameTd.setAttribute("data-label", "Name");
            const nameSpan = document.createElement("span");
            nameSpan.className = "table-book-title";
            nameSpan.textContent = user.name || "—";
            nameTd.appendChild(nameSpan);

            const emailTd = document.createElement("td");
            emailTd.setAttribute("data-label", "Email");
            emailTd.textContent = user.email || "—";

            const roleTd = document.createElement("td");
            roleTd.setAttribute("data-label", "Role");
            roleTd.appendChild(DL.createStatusBadge(user.role));

            const joinedTd = document.createElement("td");
            joinedTd.setAttribute("data-label", "Joined");
            joinedTd.className = "mono-cell";
            joinedTd.textContent = DL.formatDate(user.createdAt);

            row.append(idTd, nameTd, emailTd, roleTd, joinedTd);
            el.usersTableBody.appendChild(row);
        });
    }

    /* ------------------------------------------------------------------
       Issued Books (GET /api/issued-books & /status/{status})
    ------------------------------------------------------------------ */

    async function loadIssuedBooks(statusFilter) {
        const filter = statusFilter || state.issuedStatusFilter || "ALL";
        state.issuedStatusFilter = filter;
        if (el.issuedStatusFilter) {
            el.issuedStatusFilter.value = filter;
        }
        showTableLoading(el.issuedStateHost, el.issuedTableWrap, "Loading issued books...");

        try {
            const url = filter === "ALL"
                ? "/api/issued-books"
                : "/api/issued-books/status/" + encodeURIComponent(filter);
            const data = await DL.apiFetch(url, { auth: true });
            const list = Array.isArray(data) ? data : [];
            state.currentIssuedList = list;

            if (filter === "ALL") {
                state.issuedBooks = list;
                updateOverviewStats();
            }

            applyIssuedFilter();
        } catch (err) {
            if (!handleForbiddenError(err)) {
                showTableEmptyOrError(
                    el.issuedStateHost,
                    el.issuedTableWrap,
                    DL.createErrorState(err.message, function () { loadIssuedBooks(filter); })
                );
            }
        }
    }

    function applyIssuedFilter() {
        const base = state.currentIssuedList;
        const query = el.issuedSearchInput.value.trim().toLowerCase();

        const filtered = base.filter(function (item) {
            const haystack = [item.id, item.userName, item.bookTitle, item.status]
                .map(function (v) { return String(v || "").toLowerCase(); })
                .join(" ");
            return !query || haystack.includes(query);
        });

        renderIssuedTable(filtered);
    }

    function renderIssuedTable(records) {
        DL.clearElement(el.issuedTableBody);

        if (records.length === 0) {
            showTableEmptyOrError(
                el.issuedStateHost,
                el.issuedTableWrap,
                DL.createEmptyState("fa-solid fa-book-open", "No issued book records found", "No borrowing records match the current status or search filter.")
            );
            return;
        }

        showTableContent(el.issuedStateHost, el.issuedTableWrap);

        records.forEach(function (item) {
            const row = document.createElement("tr");

            const idTd = document.createElement("td");
            idTd.setAttribute("data-label", "Issue ID");
            idTd.className = "mono-cell";
            idTd.textContent = "#" + item.id;

            const userTd = document.createElement("td");
            userTd.setAttribute("data-label", "User Name");
            userTd.textContent = item.userName || ("User #" + item.userId);

            const bookTd = document.createElement("td");
            bookTd.setAttribute("data-label", "Book Title");
            const titleSpan = document.createElement("span");
            titleSpan.className = "table-book-title";
            titleSpan.textContent = item.bookTitle || ("Book #" + item.bookId);
            bookTd.appendChild(titleSpan);

            const issueTd = document.createElement("td");
            issueTd.setAttribute("data-label", "Issue Date");
            issueTd.className = "mono-cell";
            issueTd.textContent = DL.formatDate(item.issueDate);

            const dueTd = document.createElement("td");
            dueTd.setAttribute("data-label", "Due Date");
            dueTd.className = "mono-cell";
            dueTd.textContent = DL.formatDate(item.dueDate);

            const returnTd = document.createElement("td");
            returnTd.setAttribute("data-label", "Return Date");
            returnTd.className = "mono-cell";
            returnTd.textContent = item.returnDate ? DL.formatDate(item.returnDate) : "—";

            const statusTd = document.createElement("td");
            statusTd.setAttribute("data-label", "Status");
            statusTd.appendChild(DL.createStatusBadge(item.status));

            row.append(idTd, userTd, bookTd, issueTd, dueTd, returnTd, statusTd);
            el.issuedTableBody.appendChild(row);
        });
    }

    /* ------------------------------------------------------------------
       Reservations (GET /api/reservations, /status/{status}, PUT /{id}/cancel)
    ------------------------------------------------------------------ */

    async function loadReservations(statusFilter) {
        const filter = statusFilter || state.reservationStatusFilter || "ALL";
        state.reservationStatusFilter = filter;
        if (el.reservationsStatusFilter) {
            el.reservationsStatusFilter.value = filter;
        }
        showTableLoading(el.reservationsStateHost, el.reservationsTableWrap, "Loading reservations...");

        try {
            const url = filter === "ALL"
                ? "/api/reservations"
                : "/api/reservations/status/" + encodeURIComponent(filter);
            const data = await DL.apiFetch(url, { auth: true });
            const list = Array.isArray(data) ? data : [];
            state.currentReservationsList = list;

            if (filter === "ALL") {
                state.reservations = list;
                updateOverviewStats();
            }

            applyReservationsFilter();
        } catch (err) {
            if (!handleForbiddenError(err)) {
                showTableEmptyOrError(
                    el.reservationsStateHost,
                    el.reservationsTableWrap,
                    DL.createErrorState(err.message, function () { loadReservations(filter); })
                );
            }
        }
    }

    function applyReservationsFilter() {
        const base = state.currentReservationsList;
        const query = el.reservationsSearchInput.value.trim().toLowerCase();

        const filtered = base.filter(function (res) {
            const haystack = [res.id, res.userName, res.bookTitle, res.status]
                .map(function (v) { return String(v || "").toLowerCase(); })
                .join(" ");
            return !query || haystack.includes(query);
        });

        renderReservationsTable(filtered);
    }

    function renderReservationsTable(reservations) {
        DL.clearElement(el.reservationsTableBody);

        if (reservations.length === 0) {
            showTableEmptyOrError(
                el.reservationsStateHost,
                el.reservationsTableWrap,
                DL.createEmptyState("fa-solid fa-bookmark", "No reservations found", "No reservations match the current status or search filter.")
            );
            return;
        }

        showTableContent(el.reservationsStateHost, el.reservationsTableWrap);

        reservations.forEach(function (res) {
            const row = document.createElement("tr");

            const idTd = document.createElement("td");
            idTd.setAttribute("data-label", "Reservation ID");
            idTd.className = "mono-cell";
            idTd.textContent = "#" + res.id;

            const userTd = document.createElement("td");
            userTd.setAttribute("data-label", "User Name");
            userTd.textContent = res.userName || ("User #" + res.userId);

            const bookTd = document.createElement("td");
            bookTd.setAttribute("data-label", "Book Title");
            const titleSpan = document.createElement("span");
            titleSpan.className = "table-book-title";
            titleSpan.textContent = res.bookTitle || ("Book #" + res.bookId);
            bookTd.appendChild(titleSpan);

            const dateTd = document.createElement("td");
            dateTd.setAttribute("data-label", "Reservation Date");
            dateTd.className = "mono-cell";
            dateTd.textContent = DL.formatDateTime(res.reservationDate);

            const statusTd = document.createElement("td");
            statusTd.setAttribute("data-label", "Status");
            statusTd.appendChild(DL.createStatusBadge(res.status));

            const actionTd = document.createElement("td");
            actionTd.setAttribute("data-label", "Action");
            actionTd.className = "col-actions";

            if (res.status === "PENDING") {
                const cancelBtn = DL.createActionButton({
                    label: "Cancel",
                    iconClass: "fa-solid fa-xmark",
                    className: "btn btn--outline-danger btn--sm",
                    onClick: function () {
                        handleCancelReservation(res, cancelBtn);
                    }
                });
                actionTd.appendChild(cancelBtn);
            } else {
                const dash = document.createElement("span");
                dash.className = "table-muted-text";
                dash.textContent = "—";
                actionTd.appendChild(dash);
            }

            row.append(idTd, userTd, bookTd, dateTd, statusTd, actionTd);
            el.reservationsTableBody.appendChild(row);
        });
    }

    async function handleCancelReservation(res, triggerBtn) {
        const confirmed = await DL.showConfirmModal({
            title: "Cancel Member Reservation",
            message: "Cancel pending reservation #" + res.id + " for \"" + res.bookTitle + "\" by " + (res.userName || "member") + "?",
            confirmLabel: "Cancel Reservation",
            cancelLabel: "Keep",
            variant: "danger"
        });

        if (!confirmed) {
            return;
        }

        DL.setButtonLoading(triggerBtn, true, "Cancelling...");

        try {
            await DL.apiFetch("/api/reservations/" + encodeURIComponent(res.id) + "/cancel", {
                method: "PUT",
                auth: true
            });
            DL.showToast("Reservation #" + res.id + " cancelled.", "success", "Reservation Updated");
            await loadReservations("ALL");
            if (state.reservationStatusFilter !== "ALL") {
                await loadReservations(state.reservationStatusFilter);
            }
        } catch (err) {
            if (!handleForbiddenError(err)) {
                DL.showToast(err.message, "error", "Cancellation Failed");
            }
            DL.setButtonLoading(triggerBtn, false);
        }
    }

    /* ------------------------------------------------------------------
       Fine Management (GET /api/fines, /status/{status}, PUT /{id}/pay)
    ------------------------------------------------------------------ */

    async function loadFines(statusFilter, forceCacheRefresh) {
        const filter = statusFilter || state.fineStatusFilter || "ALL";
        state.fineStatusFilter = filter;
        if (el.adminFineStatusSelect) {
            el.adminFineStatusSelect.value = filter;
        }

        showTableLoading(el.finesStateHost, el.finesTableWrap, "Loading fine records...");

        try {
            const url = filter === "ALL"
                ? "/api/fines"
                : "/api/fines/status/" + encodeURIComponent(filter);
            const data = await DL.apiFetch(url, { auth: true });
            const list = Array.isArray(data) ? data : [];
            state.fines = list;

            if (filter === "ALL") {
                state.allFinesCache = list;
                updateFineTotals(list);
                updateOverviewStats();
            } else if (forceCacheRefresh || state.allFinesCache.length === 0) {
                const allData = await DL.apiFetch("/api/fines", { auth: true });
                state.allFinesCache = Array.isArray(allData) ? allData : list;
                updateFineTotals(state.allFinesCache);
                updateOverviewStats();
            }

            applyFinesSearchFilter();
        } catch (err) {
            if (!handleForbiddenError(err)) {
                showTableEmptyOrError(
                    el.finesStateHost,
                    el.finesTableWrap,
                    DL.createErrorState(err.message, function () { loadFines(filter, forceCacheRefresh); })
                );
            }
        }
    }

    function updateFineTotals(finesList) {
        const pendingSum = finesList
            .filter(function (f) { return f.paymentStatus === "PENDING"; })
            .reduce(function (s, f) { return s + (Number(f.amount) || 0); }, 0);
        const paidSum = finesList
            .filter(function (f) { return f.paymentStatus === "PAID"; })
            .reduce(function (s, f) { return s + (Number(f.amount) || 0); }, 0);

        el.adminFinesPendingTotal.textContent = DL.formatCurrency(pendingSum);
        el.adminFinesPaidTotal.textContent = DL.formatCurrency(paidSum);
    }

    function applyFinesSearchFilter() {
        const query = el.finesSearchInput.value.trim().toLowerCase();
        const filtered = state.fines.filter(function (f) {
            const haystack = [f.id, f.issuedBookId, f.userName, f.bookTitle, f.paymentStatus]
                .map(function (v) { return String(v || "").toLowerCase(); })
                .join(" ");
            return !query || haystack.includes(query);
        });
        renderFinesTable(filtered);
    }

    function renderFinesTable(fines) {
        DL.clearElement(el.finesTableBody);

        if (fines.length === 0) {
            showTableEmptyOrError(
                el.finesStateHost,
                el.finesTableWrap,
                DL.createEmptyState("fa-solid fa-receipt", "No fine records found", "No fine entries match the selected payment status or search query.")
            );
            return;
        }

        showTableContent(el.finesStateHost, el.finesTableWrap);

        fines.forEach(function (fine) {
            const row = document.createElement("tr");

            const idTd = document.createElement("td");
            idTd.setAttribute("data-label", "Fine ID");
            idTd.className = "mono-cell";
            idTd.textContent = "#" + fine.id;

            const userTd = document.createElement("td");
            userTd.setAttribute("data-label", "User Name");
            userTd.textContent = fine.userName || ("User #" + fine.userId);

            const bookTd = document.createElement("td");
            bookTd.setAttribute("data-label", "Book & Issue Ref");
            const titleSpan = document.createElement("span");
            titleSpan.className = "table-book-title";
            titleSpan.textContent = fine.bookTitle || ("Issued #" + fine.issuedBookId);
            const issueSub = document.createElement("span");
            issueSub.className = "table-sub-id";
            issueSub.textContent = "Issue #" + fine.issuedBookId;
            bookTd.append(titleSpan, issueSub);

            const daysTd = document.createElement("td");
            daysTd.setAttribute("data-label", "Overdue Days");
            daysTd.className = "mono-cell";
            daysTd.textContent = fine.overdueDays + (fine.overdueDays === 1 ? " day" : " days");

            const amtTd = document.createElement("td");
            amtTd.setAttribute("data-label", "Fine Amount");
            amtTd.className = "mono-cell table-amount";
            amtTd.textContent = DL.formatCurrency(fine.amount);

            const statusTd = document.createElement("td");
            statusTd.setAttribute("data-label", "Payment Status");
            statusTd.appendChild(DL.createStatusBadge(fine.paymentStatus));

            const paidDateTd = document.createElement("td");
            paidDateTd.setAttribute("data-label", "Paid Date");
            paidDateTd.className = "mono-cell";
            paidDateTd.textContent = fine.paidAt ? DL.formatDateTime(fine.paidAt) : "—";

            const actionTd = document.createElement("td");
            actionTd.setAttribute("data-label", "Action");
            actionTd.className = "col-actions";

            if (fine.paymentStatus === "PENDING") {
                const payBtn = DL.createActionButton({
                    label: "Mark as Paid",
                    iconClass: "fa-solid fa-check",
                    className: "btn btn--gold btn--sm",
                    onClick: function () {
                        handleMarkFinePaid(fine, payBtn);
                    }
                });
                actionTd.appendChild(payBtn);
            } else {
                const settled = document.createElement("span");
                settled.className = "table-muted-text";
                settled.textContent = "Settled";
                actionTd.appendChild(settled);
            }

            row.append(idTd, userTd, bookTd, daysTd, amtTd, statusTd, paidDateTd, actionTd);
            el.finesTableBody.appendChild(row);
        });
    }

    async function handleMarkFinePaid(fine, triggerBtn) {
        const confirmed = await DL.showConfirmModal({
            title: "Mark Fine as Paid",
            message: "Mark fine #" + fine.id + " (" + DL.formatCurrency(fine.amount) + " for " + (fine.userName || "member") + ") as PAID?",
            note: "This updates the fine payment status to PAID in the library database ledger (no external online payment gateway is used).",
            confirmLabel: "Mark as Paid",
            variant: "gold"
        });

        if (!confirmed) {
            return;
        }

        DL.setButtonLoading(triggerBtn, true, "Updating...");

        try {
            await DL.apiFetch("/api/fines/" + encodeURIComponent(fine.id) + "/pay", {
                method: "PUT",
                auth: true
            });
            DL.showToast("Fine #" + fine.id + " marked as PAID.", "success", "Ledger Updated");
            await loadFines(state.fineStatusFilter, true);
        } catch (err) {
            if (!handleForbiddenError(err)) {
                DL.showToast(err.message, "error", "Update Failed");
            }
            DL.setButtonLoading(triggerBtn, false);
        }
    }

    /* ------------------------------------------------------------------
       Contact Messages (GET /api/contact-messages & GET /{id})
    ------------------------------------------------------------------ */

    async function loadContactMessages() {
        showTableLoading(el.messagesStateHost, el.messagesTableWrap, "Loading contact messages...");
        try {
            const data = await DL.apiFetch("/api/contact-messages", { auth: true });
            state.messages = Array.isArray(data) ? data : [];
            applyMessagesFilter();
            updateOverviewStats();
        } catch (err) {
            if (!handleForbiddenError(err)) {
                showTableEmptyOrError(
                    el.messagesStateHost,
                    el.messagesTableWrap,
                    DL.createErrorState(err.message, loadContactMessages)
                );
            }
        }
    }

    function applyMessagesFilter() {
        const query = el.messagesSearchInput.value.trim().toLowerCase();
        const filtered = state.messages.filter(function (m) {
            const haystack = [m.id, m.name, m.email, m.subject, m.message]
                .map(function (v) { return String(v || "").toLowerCase(); })
                .join(" ");
            return !query || haystack.includes(query);
        });
        renderMessagesTable(filtered);
    }

    function renderMessagesTable(messages) {
        DL.clearElement(el.messagesTableBody);

        if (messages.length === 0) {
            showTableEmptyOrError(
                el.messagesStateHost,
                el.messagesTableWrap,
                DL.createEmptyState("fa-regular fa-envelope-open", "No contact messages found", "Inquiries submitted through the homepage contact form will appear here.")
            );
            return;
        }

        showTableContent(el.messagesStateHost, el.messagesTableWrap);

        messages.forEach(function (msg) {
            const row = document.createElement("tr");

            const idTd = document.createElement("td");
            idTd.setAttribute("data-label", "ID");
            idTd.className = "mono-cell";
            idTd.textContent = "#" + msg.id;

            const nameTd = document.createElement("td");
            nameTd.setAttribute("data-label", "Name");
            const nameSpan = document.createElement("span");
            nameSpan.className = "table-book-title";
            nameSpan.textContent = msg.name || "—";
            nameTd.appendChild(nameSpan);

            const emailTd = document.createElement("td");
            emailTd.setAttribute("data-label", "Email");
            emailTd.textContent = msg.email || "—";

            const subjTd = document.createElement("td");
            subjTd.setAttribute("data-label", "Subject");
            subjTd.textContent = msg.subject || "—";

            const msgTd = document.createElement("td");
            msgTd.setAttribute("data-label", "Message");
            const excerpt = document.createElement("div");
            excerpt.className = "message-excerpt";
            excerpt.textContent = msg.message || "—";
            msgTd.appendChild(excerpt);

            const dateTd = document.createElement("td");
            dateTd.setAttribute("data-label", "Submitted");
            dateTd.className = "mono-cell";
            dateTd.textContent = DL.formatDateTime(msg.createdAt);

            const actionTd = document.createElement("td");
            actionTd.setAttribute("data-label", "Action");
            actionTd.className = "col-actions";
            const viewBtn = DL.createActionButton({
                label: "Read Message",
                iconClass: "fa-regular fa-envelope-open",
                className: "btn btn--secondary btn--sm",
                onClick: function () {
                    openMessageModal(msg.id);
                }
            });
            actionTd.appendChild(viewBtn);

            row.append(idTd, nameTd, emailTd, subjTd, msgTd, dateTd, actionTd);
            el.messagesTableBody.appendChild(row);
        });
    }

    async function openMessageModal(messageId) {
        try {
            const msg = await DL.apiFetch("/api/contact-messages/" + encodeURIComponent(messageId), {
                auth: true
            });

            el.msgModalName.textContent = msg.name || "—";
            el.msgModalEmail.textContent = msg.email || "—";
            el.msgModalId.textContent = "#" + msg.id;
            el.msgModalDate.textContent = DL.formatDateTime(msg.createdAt);
            el.msgModalSubject.textContent = msg.subject || "—";
            el.msgModalBody.textContent = msg.message || "";

            el.messageReaderModal.classList.add("is-open");
            el.messageReaderModal.setAttribute("aria-hidden", "false");
            el.closeMessageModalBtn.focus();
        } catch (err) {
            if (!handleForbiddenError(err)) {
                DL.showToast(err.message, "error", "Unable to Load Message");
            }
        }
    }

    function closeMessageModal() {
        el.messageReaderModal.classList.remove("is-open");
        el.messageReaderModal.setAttribute("aria-hidden", "true");
    }

    /* ------------------------------------------------------------------
       Event Bindings & Bootstrap
    ------------------------------------------------------------------ */

    function initEvents() {
        el.overviewAddBookBtn.addEventListener("click", openAddBookModal);
        el.openAddBookBtn.addEventListener("click", openAddBookModal);
        el.closeBookFormModalBtn.addEventListener("click", closeBookFormModal);
        el.cancelBookFormBtn.addEventListener("click", closeBookFormModal);
        el.bookFormModal.addEventListener("click", function (e) {
            if (e.target === el.bookFormModal) {
                closeBookFormModal();
            }
        });
        el.bookForm.addEventListener("submit", handleBookFormSubmit);

        el.closeMessageModalBtn.addEventListener("click", closeMessageModal);
        el.closeMessageModalFooterBtn.addEventListener("click", closeMessageModal);
        el.messageReaderModal.addEventListener("click", function (e) {
            if (e.target === el.messageReaderModal) {
                closeMessageModal();
            }
        });

        DL.wireSearchClear(el.booksSearchInput, el.clearBooksSearchBtn, applyBooksFilter);
        el.booksCategoryFilter.addEventListener("change", applyBooksFilter);

        DL.wireSearchClear(el.usersSearchInput, el.clearUsersSearchBtn, applyUsersFilter);
        el.usersRoleFilter.addEventListener("change", function () {
            state.usersRoleFilter = this.value;
            applyUsersFilter();
        });

        DL.wireSearchClear(el.issuedSearchInput, el.clearIssuedSearchBtn, applyIssuedFilter);
        el.issuedStatusFilter.addEventListener("change", function () {
            loadIssuedBooks(this.value);
        });

        DL.wireSearchClear(el.reservationsSearchInput, el.clearReservationsSearchBtn, applyReservationsFilter);
        el.reservationsStatusFilter.addEventListener("change", function () {
            loadReservations(this.value);
        });

        DL.wireSearchClear(el.finesSearchInput, el.clearFinesSearchBtn, applyFinesSearchFilter);
        el.adminFineStatusSelect.addEventListener("change", function () {
            loadFines(this.value);
        });

        DL.wireSearchClear(el.messagesSearchInput, el.clearMessagesSearchBtn, applyMessagesFilter);
    }

    async function refreshAllAdminData(showFeedback) {
        await Promise.allSettled([
            loadAdminProfile(),
            loadBooks(),
            loadUsers(),
            loadIssuedBooks(state.issuedStatusFilter),
            loadReservations(state.reservationStatusFilter),
            loadFines(state.fineStatusFilter, true),
            loadContactMessages()
        ]);
        if (showFeedback) {
            DL.showToast("Dashboard data refreshed.", "success", "Synced");
        }
    }

    async function bootstrap() {
        updateIdentityDisplay(authUser.name, authUser.role);
        initNavigation();
        initEvents();

        const hashSection = (window.location.hash || "").replace("#", "");
        if (SECTION_META[hashSection]) {
            switchSection(hashSection);
        }

        await refreshAllAdminData(false);
    }

    bootstrap();
})();
