/**
 * Member Dashboard controller for Athenaeum Digital Library.
 * Integrates user profile, issued books, reservations, fines, and contact history APIs.
 */
(function () {
    "use strict";

    const DL = window.DL;
    const authUser = DL.requireAuth("login.html");
    if (!authUser) {
        return;
    }

    const SECTION_META = {
        overview: {
            title: "Overview",
            subtitle: "Your personal digital library activity summary"
        },
        profile: {
            title: "My Profile",
            subtitle: "Manage your account identity and view submitted inquiries"
        },
        borrowed: {
            title: "My Borrowed Books",
            subtitle: "Track issued titles, due dates, and self-service returns"
        },
        reservations: {
            title: "My Reservations",
            subtitle: "Review reservation status and cancel pending holds"
        },
        fines: {
            title: "My Fines",
            subtitle: "Inspect overdue fine records and payment status"
        }
    };

    const state = {
        userId: authUser.id,
        profile: null,
        borrowedBooks: [],
        borrowedFilter: "ALL",
        reservations: [],
        reservationFilter: "ALL",
        pendingFines: [],
        paidFines: [],
        fineFilter: "ALL",
        messages: [],
        activeSection: "overview"
    };

    const el = {
        sidebar: document.getElementById("dashboardSidebar"),
        sidebarBackdrop: document.getElementById("sidebarBackdrop"),
        openSidebarBtn: document.getElementById("openSidebarBtn"),
        closeSidebarBtn: document.getElementById("closeSidebarBtn"),
        sidebarNavLinks: document.querySelectorAll(".sidebar-link[data-section]"),
        logoutBtn: document.getElementById("logoutBtn"),

        topbarTitle: document.getElementById("topbarTitle"),
        topbarSubtitle: document.getElementById("topbarSubtitle"),
        topbarRefreshBtn: document.getElementById("topbarRefreshBtn"),
        topbarUserAvatar: document.getElementById("topbarUserAvatar"),
        topbarUserName: document.getElementById("topbarUserName"),
        topbarRoleBadgeHost: document.getElementById("topbarRoleBadgeHost"),
        userName: document.getElementById("userName"),
        sidebarAvatar: document.getElementById("sidebarAvatar"),
        sidebarUserName: document.getElementById("sidebarUserName"),
        sidebarUserRole: document.getElementById("sidebarUserRole"),

        navBorrowedBadge: document.getElementById("navBorrowedBadge"),
        navReservationsBadge: document.getElementById("navReservationsBadge"),
        navFinesBadge: document.getElementById("navFinesBadge"),

        kpiActiveBorrowed: document.getElementById("kpiActiveBorrowed"),
        kpiTotalBorrowedHint: document.getElementById("kpiTotalBorrowedHint"),
        kpiOverdueCount: document.getElementById("kpiOverdueCount"),
        kpiPendingReservations: document.getElementById("kpiPendingReservations"),
        kpiTotalReservationsHint: document.getElementById("kpiTotalReservationsHint"),
        kpiPendingFinesAmount: document.getElementById("kpiPendingFinesAmount"),
        kpiPendingFinesCount: document.getElementById("kpiPendingFinesCount"),
        overviewBorrowedList: document.getElementById("overviewBorrowedList"),
        overviewPendingList: document.getElementById("overviewPendingList"),

        profileAvatarLg: document.getElementById("profileAvatarLg"),
        profileNameHeading: document.getElementById("profileNameHeading"),
        profileRoleBadgeHost: document.getElementById("profileRoleBadgeHost"),
        profileName: document.getElementById("profileName"),
        profileEmail: document.getElementById("profileEmail"),
        profileRole: document.getElementById("profileRole"),
        profileCreatedAt: document.getElementById("profileCreatedAt"),
        toggleEditProfileBtn: document.getElementById("toggleEditProfileBtn"),
        editProfileForm: document.getElementById("editProfileForm"),
        editNameInput: document.getElementById("editNameInput"),
        editEmailInput: document.getElementById("editEmailInput"),
        editNameError: document.getElementById("editNameError"),
        editEmailError: document.getElementById("editEmailError"),
        cancelEditProfileBtn: document.getElementById("cancelEditProfileBtn"),
        saveProfileBtn: document.getElementById("saveProfileBtn"),
        userMessagesContainer: document.getElementById("userMessagesContainer"),

        borrowedStatusFilter: document.getElementById("borrowedStatusFilter"),
        borrowedStateHost: document.getElementById("borrowedStateHost"),
        borrowedTableWrap: document.getElementById("borrowedTableWrap"),
        borrowedBooksTableBody: document.getElementById("borrowedBooksTableBody"),

        reservationStatusFilter: document.getElementById("reservationStatusFilter"),
        reservationsStateHost: document.getElementById("reservationsStateHost"),
        reservationsTableWrap: document.getElementById("reservationsTableWrap"),
        reservationsTableBody: document.getElementById("reservationsTableBody"),

        fineStatusFilter: document.getElementById("fineStatusFilter"),
        finesPendingTotal: document.getElementById("finesPendingTotal"),
        finesPaidTotal: document.getElementById("finesPaidTotal"),
        finesStateHost: document.getElementById("finesStateHost"),
        finesTableWrap: document.getElementById("finesTableWrap"),
        finesTableBody: document.getElementById("finesTableBody")
    };

    /* ------------------------------------------------------------------
       Identity Display & Navigation
    ------------------------------------------------------------------ */

    function updateIdentityDisplay(name, role) {
        const displayName = name || "Reader";
        const displayRole = String(role || "USER").toUpperCase();
        const roleLabel = displayRole === "ADMIN" ? "Admin" : "Member";
        const initials = DL.getInitials(displayName);

        if (el.userName) {
            el.userName.textContent = displayName;
        }
        if (el.sidebarUserName) {
            el.sidebarUserName.textContent = displayName;
        }
        if (el.sidebarUserRole) {
            el.sidebarUserRole.textContent = roleLabel;
        }
        if (el.sidebarAvatar) {
            el.sidebarAvatar.textContent = initials;
        }
        if (el.topbarUserAvatar) {
            el.topbarUserAvatar.textContent = initials;
        }
        if (el.topbarUserName) {
            el.topbarUserName.textContent = displayName;
        }
        if (el.topbarRoleBadgeHost) {
            DL.clearElement(el.topbarRoleBadgeHost);
            el.topbarRoleBadgeHost.appendChild(DL.createStatusBadge(displayRole, roleLabel));
        }
        if (el.profileAvatarLg) {
            el.profileAvatarLg.textContent = initials;
        }
    }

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

        if (sectionKey === "profile") {
            loadProfileAndMessages();
        } else if (sectionKey === "borrowed") {
            loadBorrowedBooks(state.borrowedFilter);
        } else if (sectionKey === "reservations") {
            loadReservations();
        } else if (sectionKey === "fines") {
            loadFines(state.fineFilter);
        }
    }

    function initNavigation() {
        el.openSidebarBtn.addEventListener("click", openMobileSidebar);
        el.closeSidebarBtn.addEventListener("click", closeMobileSidebar);
        el.sidebarBackdrop.addEventListener("click", closeMobileSidebar);

        document.addEventListener("keydown", function (e) {
            if (e.key === "Escape" && el.sidebar.classList.contains("is-open")) {
                closeMobileSidebar();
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

        if (el.topbarRefreshBtn) {
            el.topbarRefreshBtn.addEventListener("click", async function () {
                DL.setButtonLoading(el.topbarRefreshBtn, true, "Syncing...");
                await refreshAllCirculationData();
                await loadProfile();
                DL.setButtonLoading(el.topbarRefreshBtn, false);
                DL.showToast("Dashboard data refreshed.", "success", "Synced");
            });
        }

        el.logoutBtn.addEventListener("click", function () {
            DL.clearAuthSession();
            DL.showToast("Signed out successfully.", "info", "Logged Out");
            setTimeout(function () {
                window.location.href = "index.html";
            }, 450);
        });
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
       Overview Summary & KPIs
    ------------------------------------------------------------------ */

    function updateSidebarBadges() {
        const activeCount = state.borrowedBooks.filter(function (b) {
            return b.status === "ISSUED" || b.status === "OVERDUE";
        }).length;
        const pendingResCount = state.reservations.filter(function (r) {
            return r.status === "PENDING";
        }).length;
        const pendingFinesCount = state.pendingFines.length;

        el.navBorrowedBadge.textContent = String(activeCount);
        el.navReservationsBadge.textContent = String(pendingResCount);
        el.navFinesBadge.textContent = String(pendingFinesCount);
    }

    function renderOverview() {
        const activeLoans = state.borrowedBooks.filter(function (b) {
            return b.status === "ISSUED" || b.status === "OVERDUE";
        });
        const overdueLoans = state.borrowedBooks.filter(function (b) {
            return b.status === "OVERDUE";
        });
        const pendingRes = state.reservations.filter(function (r) {
            return r.status === "PENDING";
        });
        const pendingTotal = state.pendingFines.reduce(function (sum, f) {
            return sum + (Number(f.amount) || 0);
        }, 0);

        el.kpiActiveBorrowed.textContent = String(activeLoans.length);
        el.kpiTotalBorrowedHint.textContent = state.borrowedBooks.length + " total borrow records";
        el.kpiOverdueCount.textContent = String(overdueLoans.length);
        el.kpiPendingReservations.textContent = String(pendingRes.length);
        el.kpiTotalReservationsHint.textContent = state.reservations.length + " total reservations";
        el.kpiPendingFinesAmount.textContent = DL.formatCurrency(pendingTotal);
        el.kpiPendingFinesCount.textContent =
            state.pendingFines.length + " unpaid " + (state.pendingFines.length === 1 ? "fine" : "fines");

        updateSidebarBadges();
        renderOverviewBorrowedList(activeLoans);
        renderOverviewPendingList(pendingRes, state.pendingFines);
    }

    function renderOverviewBorrowedList(activeLoans) {
        DL.clearElement(el.overviewBorrowedList);
        if (activeLoans.length === 0) {
            el.overviewBorrowedList.appendChild(
                DL.createEmptyState(
                    "fa-solid fa-book-open",
                    "No active borrowed books",
                    "Explore the library catalog to borrow your next read.",
                    {
                        label: "Explore Catalog",
                        onClick: function () { window.location.href = "index.html#books"; }
                    }
                )
            );
            return;
        }

        const list = document.createElement("div");
        list.className = "mini-list";

        activeLoans.slice(0, 4).forEach(function (loan) {
            const item = document.createElement("div");
            item.className = "mini-list-item";

            const left = document.createElement("div");
            const title = document.createElement("div");
            title.className = "mini-list-item__title";
            title.textContent = loan.bookTitle || "Untitled Book";

            const sub = document.createElement("div");
            sub.className = "mini-list-item__sub";
            sub.textContent = "Due: " + DL.formatDate(loan.dueDate);

            left.append(title, sub);

            const right = document.createElement("div");
            right.style.display = "flex";
            right.style.alignItems = "center";
            right.style.gap = "8px";
            right.appendChild(DL.createStatusBadge(loan.status));

            item.append(left, right);
            list.appendChild(item);
        });

        el.overviewBorrowedList.appendChild(list);
    }

    function renderOverviewPendingList(pendingRes, pendingFines) {
        DL.clearElement(el.overviewPendingList);
        if (pendingRes.length === 0 && pendingFines.length === 0) {
            el.overviewPendingList.appendChild(
                DL.createEmptyState(
                    "fa-solid fa-circle-check",
                    "All clear!",
                    "You have no pending reservations or unpaid fines right now."
                )
            );
            return;
        }

        const list = document.createElement("div");
        list.className = "mini-list";

        pendingRes.slice(0, 3).forEach(function (res) {
            const item = document.createElement("div");
            item.className = "mini-list-item";

            const left = document.createElement("div");
            const title = document.createElement("div");
            title.className = "mini-list-item__title";
            title.textContent = res.bookTitle || "Reserved Book";
            const sub = document.createElement("div");
            sub.className = "mini-list-item__sub";
            sub.textContent = "Reserved on " + DL.formatDate(res.reservationDate);
            left.append(title, sub);

            item.append(left, DL.createStatusBadge(res.status));
            list.appendChild(item);
        });

        pendingFines.slice(0, 3).forEach(function (fine) {
            const item = document.createElement("div");
            item.className = "mini-list-item";

            const left = document.createElement("div");
            const title = document.createElement("div");
            title.className = "mini-list-item__title";
            title.textContent = (fine.bookTitle || "Issue #" + fine.issuedBookId) + " — Fine";
            const sub = document.createElement("div");
            sub.className = "mini-list-item__sub";
            sub.textContent = fine.overdueDays + " overdue days • " + DL.formatCurrency(fine.amount);
            left.append(title, sub);

            item.append(left, DL.createStatusBadge(fine.paymentStatus));
            list.appendChild(item);
        });

        el.overviewPendingList.appendChild(list);
    }

    /* ------------------------------------------------------------------
       Profile & User Contact Messages
    ------------------------------------------------------------------ */

    async function loadProfile() {
        try {
            const user = await DL.apiFetch("/api/users/" + encodeURIComponent(state.userId), {
                auth: true
            });
            state.profile = user;

            localStorage.setItem(DL.AUTH_KEYS.userName, user.name || "");
            localStorage.setItem(DL.AUTH_KEYS.userEmail, user.email || "");
            localStorage.setItem(DL.AUTH_KEYS.userRole, user.role || "USER");

            updateIdentityDisplay(user.name, user.role);

            el.profileNameHeading.textContent = user.name || "Member";
            el.profileName.textContent = user.name || "—";
            el.profileEmail.textContent = user.email || "—";
            el.profileRole.textContent = user.role || "USER";
            el.profileCreatedAt.textContent = DL.formatDate(user.createdAt);

            DL.clearElement(el.profileRoleBadgeHost);
            el.profileRoleBadgeHost.appendChild(DL.createStatusBadge(user.role));

            el.editNameInput.value = user.name || "";
            el.editEmailInput.value = user.email || "";
        } catch (err) {
            DL.showToast(err.message, "error", "Profile Load Error");
        }
    }

    async function loadUserMessages() {
        DL.clearElement(el.userMessagesContainer);
        const loading = document.createElement("div");
        loading.className = "loading-inline";
        const icon = document.createElement("i");
        icon.className = "fa-solid fa-spinner fa-spin";
        const txt = document.createElement("span");
        txt.textContent = "Loading inquiries...";
        loading.append(icon, txt);
        el.userMessagesContainer.appendChild(loading);

        try {
            const messages = await DL.apiFetch(
                "/api/contact-messages/user/" + encodeURIComponent(state.userId),
                { auth: true }
            );
            state.messages = Array.isArray(messages) ? messages : [];
            DL.clearElement(el.userMessagesContainer);

            if (state.messages.length === 0) {
                el.userMessagesContainer.appendChild(
                    DL.createEmptyState(
                        "fa-regular fa-envelope-open",
                        "No inquiries sent while signed in",
                        "Messages submitted from the homepage contact form while logged in appear here."
                    )
                );
                return;
            }

            const list = document.createElement("div");
            list.className = "mini-list";

            state.messages.forEach(function (msg) {
                const card = document.createElement("div");
                card.className = "mini-list-item";
                card.style.flexDirection = "column";
                card.style.alignItems = "stretch";
                card.style.gap = "6px";

                const head = document.createElement("div");
                head.style.display = "flex";
                head.style.justifyContent = "space-between";
                head.style.gap = "10px";
                head.style.flexWrap = "wrap";

                const subj = document.createElement("div");
                subj.className = "mini-list-item__title";
                subj.textContent = msg.subject || "Inquiry";

                const dt = document.createElement("div");
                dt.className = "mini-list-item__sub";
                dt.textContent = DL.formatDateTime(msg.createdAt);

                head.append(subj, dt);

                const body = document.createElement("p");
                body.style.fontSize = "0.87rem";
                body.style.color = "var(--ink-secondary)";
                body.textContent = msg.message || "";

                card.append(head, body);
                list.appendChild(card);
            });

            el.userMessagesContainer.appendChild(list);
        } catch (err) {
            DL.clearElement(el.userMessagesContainer);
            el.userMessagesContainer.appendChild(
                DL.createErrorState(err.message, loadUserMessages)
            );
        }
    }

    function loadProfileAndMessages() {
        loadProfile();
        loadUserMessages();
    }

    function initProfileEditing() {
        el.toggleEditProfileBtn.addEventListener("click", function () {
            const isVisible = el.editProfileForm.style.display !== "none";
            el.editProfileForm.style.display = isVisible ? "none" : "block";
            if (!isVisible && state.profile) {
                el.editNameInput.value = state.profile.name || "";
                el.editEmailInput.value = state.profile.email || "";
                el.editNameInput.focus();
            }
        });

        el.cancelEditProfileBtn.addEventListener("click", function () {
            el.editProfileForm.style.display = "none";
            el.editNameInput.classList.remove("is-invalid");
            el.editEmailInput.classList.remove("is-invalid");
            el.editNameError.classList.remove("is-visible");
            el.editEmailError.classList.remove("is-visible");
        });

        el.editProfileForm.addEventListener("submit", async function (e) {
            e.preventDefault();

            const newName = el.editNameInput.value.trim();
            const newEmail = el.editEmailInput.value.trim();
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            let valid = true;

            if (!newName) {
                el.editNameInput.classList.add("is-invalid");
                el.editNameError.textContent = "Name is required.";
                el.editNameError.classList.add("is-visible");
                valid = false;
            } else {
                el.editNameInput.classList.remove("is-invalid");
                el.editNameError.classList.remove("is-visible");
            }

            if (!newEmail || !emailRegex.test(newEmail)) {
                el.editEmailInput.classList.add("is-invalid");
                el.editEmailError.textContent = "Enter a valid email address.";
                el.editEmailError.classList.add("is-visible");
                valid = false;
            } else {
                el.editEmailInput.classList.remove("is-invalid");
                el.editEmailError.classList.remove("is-visible");
            }

            if (!valid) {
                return;
            }

            const previousEmail = state.profile ? state.profile.email : authUser.email;
            const emailChanged = previousEmail && newEmail.toLowerCase() !== previousEmail.toLowerCase();

            DL.setButtonLoading(el.saveProfileBtn, true, "Saving...");

            try {
                const updated = await DL.apiFetch("/api/users/" + encodeURIComponent(state.userId), {
                    method: "PUT",
                    auth: true,
                    body: {
                        name: newName,
                        email: newEmail
                    }
                });

                el.editProfileForm.style.display = "none";

                if (emailChanged) {
                    DL.showToast(
                        "Email updated! Please sign in again with your new email.",
                        "info",
                        "Re-authentication Required"
                    );
                    DL.clearAuthSession();
                    setTimeout(function () {
                        window.location.replace("login.html");
                    }, 1200);
                    return;
                }

                DL.showToast("Profile updated successfully.", "success", "Saved");
                state.profile = updated;
                await loadProfile();
            } catch (err) {
                DL.showToast(err.message, "error", "Update Failed");
            } finally {
                DL.setButtonLoading(el.saveProfileBtn, false);
            }
        });
    }

    /* ------------------------------------------------------------------
       Borrowed Books (GET /api/issued-books/user/{userId} & Return)
    ------------------------------------------------------------------ */

    async function loadBorrowedBooks(statusFilter) {
        const filter = statusFilter || state.borrowedFilter || "ALL";
        state.borrowedFilter = filter;
        showTableLoading(el.borrowedStateHost, el.borrowedTableWrap, "Loading borrowed books...");

        try {
            const url = filter === "ALL"
                ? "/api/issued-books/user/" + encodeURIComponent(state.userId)
                : "/api/issued-books/user/" + encodeURIComponent(state.userId) + "/status/" + encodeURIComponent(filter);

            const records = await DL.apiFetch(url, { auth: true });
            const list = Array.isArray(records) ? records : [];

            if (filter === "ALL") {
                state.borrowedBooks = list;
                renderOverview();
            }

            renderBorrowedBooksTable(list);
        } catch (err) {
            showTableEmptyOrError(
                el.borrowedStateHost,
                el.borrowedTableWrap,
                DL.createErrorState(err.message, function () { loadBorrowedBooks(filter); })
            );
        }
    }

    function renderBorrowedBooksTable(books) {
        DL.clearElement(el.borrowedBooksTableBody);

        if (books.length === 0) {
            showTableEmptyOrError(
                el.borrowedStateHost,
                el.borrowedTableWrap,
                DL.createEmptyState(
                    "fa-solid fa-book-open",
                    "No borrowed book records",
                    state.borrowedFilter === "ALL"
                        ? "You haven't borrowed any books yet. Visit the catalog to issue your first title."
                        : "No records match the selected \"" + state.borrowedFilter + "\" filter.",
                    state.borrowedFilter === "ALL"
                        ? { label: "Explore Books", onClick: function () { window.location.href = "index.html#books"; } }
                        : null
                )
            );
            return;
        }

        showTableContent(el.borrowedStateHost, el.borrowedTableWrap);

        books.forEach(function (book) {
            const row = document.createElement("tr");

            const titleTd = document.createElement("td");
            titleTd.setAttribute("data-label", "Book Title");
            const titleSpan = document.createElement("span");
            titleSpan.className = "table-book-title";
            titleSpan.textContent = book.bookTitle || "Untitled";
            const refSpan = document.createElement("span");
            refSpan.className = "table-sub-id";
            refSpan.textContent = "Issue #" + book.id;
            titleTd.append(titleSpan, refSpan);

            const issueTd = document.createElement("td");
            issueTd.setAttribute("data-label", "Issue Date");
            issueTd.className = "mono-cell";
            issueTd.textContent = DL.formatDate(book.issueDate);

            const dueTd = document.createElement("td");
            dueTd.setAttribute("data-label", "Due Date");
            dueTd.className = "mono-cell";
            dueTd.textContent = DL.formatDate(book.dueDate);

            const returnTd = document.createElement("td");
            returnTd.setAttribute("data-label", "Return Date");
            returnTd.className = "mono-cell";
            returnTd.textContent = book.returnDate ? DL.formatDate(book.returnDate) : "—";

            const statusTd = document.createElement("td");
            statusTd.setAttribute("data-label", "Status");
            statusTd.appendChild(DL.createStatusBadge(book.status));

            if (book.status === "OVERDUE") {
                const liveFineHint = document.createElement("span");
                liveFineHint.className = "table-sub-id table-sub-danger";
                liveFineHint.textContent = "Checking accrued fine...";
                statusTd.appendChild(liveFineHint);

                DL.apiFetch("/api/fines/current/" + encodeURIComponent(book.id), {
                    auth: true,
                    redirectOn401: false
                })
                    .then(function (amt) {
                        liveFineHint.textContent = "Accrued: " + DL.formatCurrency(amt);
                    })
                    .catch(function () {
                        liveFineHint.textContent = "";
                    });
            }

            const actionTd = document.createElement("td");
            actionTd.setAttribute("data-label", "Action");
            actionTd.className = "col-actions";

            if (book.status === "ISSUED" || book.status === "OVERDUE") {
                const returnBtn = DL.createActionButton({
                    label: "Return Book",
                    iconClass: "fa-solid fa-rotate-left",
                    className: "btn btn--secondary btn--sm",
                    onClick: function () {
                        handleReturnBook(book, returnBtn);
                    }
                });
                actionTd.appendChild(returnBtn);
            } else {
                const doneText = document.createElement("span");
                doneText.className = "table-muted-text";
                doneText.textContent = "Completed";
                actionTd.appendChild(doneText);
            }

            row.append(titleTd, issueTd, dueTd, returnTd, statusTd, actionTd);
            el.borrowedBooksTableBody.appendChild(row);
        });
    }

    async function handleReturnBook(book, triggerBtn) {
        const confirmed = await DL.showConfirmModal({
            title: "Return Borrowed Book",
            message: "Confirm returning \"" + book.bookTitle + "\" now?",
            note: book.status === "OVERDUE"
                ? "Because this loan is overdue, returning it will automatically generate an overdue fine (₹5/day) in My Fines."
                : "Available copies in the catalog will be updated immediately upon return.",
            confirmLabel: "Return Book",
            variant: "primary"
        });

        if (!confirmed) {
            return;
        }

        DL.setButtonLoading(triggerBtn, true, "Returning...");

        try {
            await DL.apiFetch("/api/issued-books/" + encodeURIComponent(book.id) + "/return", {
                method: "PUT",
                auth: true
            });

            DL.showToast("\"" + book.bookTitle + "\" returned successfully.", "success", "Book Returned");
            await refreshAllCirculationData();
        } catch (err) {
            DL.showToast(err.message, "error", "Return Failed");
            DL.setButtonLoading(triggerBtn, false);
        }
    }

    /* ------------------------------------------------------------------
       Reservations (GET /api/reservations/user/{userId} & Cancel)
    ------------------------------------------------------------------ */

    async function loadReservations() {
        showTableLoading(el.reservationsStateHost, el.reservationsTableWrap, "Loading reservations...");

        try {
            const reservations = await DL.apiFetch(
                "/api/reservations/user/" + encodeURIComponent(state.userId),
                { auth: true }
            );
            state.reservations = Array.isArray(reservations) ? reservations : [];
            renderOverview();
            applyReservationFilter();
        } catch (err) {
            showTableEmptyOrError(
                el.reservationsStateHost,
                el.reservationsTableWrap,
                DL.createErrorState(err.message, loadReservations)
            );
        }
    }

    function applyReservationFilter() {
        const filter = state.reservationFilter || "ALL";
        const filtered = filter === "ALL"
            ? state.reservations
            : state.reservations.filter(function (r) { return r.status === filter; });

        renderReservationsTable(filtered);
    }

    function renderReservationsTable(reservations) {
        DL.clearElement(el.reservationsTableBody);

        if (reservations.length === 0) {
            showTableEmptyOrError(
                el.reservationsStateHost,
                el.reservationsTableWrap,
                DL.createEmptyState(
                    "fa-solid fa-bookmark",
                    "No reservations found",
                    state.reservationFilter === "ALL"
                        ? "You currently have no book reservations. Checked-out titles can be reserved from the catalog."
                        : "No reservations match the \"" + state.reservationFilter + "\" filter.",
                    state.reservationFilter === "ALL"
                        ? { label: "Explore Catalog", onClick: function () { window.location.href = "index.html#books"; } }
                        : null
                )
            );
            return;
        }

        showTableContent(el.reservationsStateHost, el.reservationsTableWrap);

        reservations.forEach(function (res) {
            const row = document.createElement("tr");

            const titleTd = document.createElement("td");
            titleTd.setAttribute("data-label", "Book Title");
            const titleSpan = document.createElement("span");
            titleSpan.className = "table-book-title";
            titleSpan.textContent = res.bookTitle || "Untitled";
            const refSpan = document.createElement("span");
            refSpan.className = "table-sub-id";
            refSpan.textContent = "Reservation #" + res.id;
            titleTd.append(titleSpan, refSpan);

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

            row.append(titleTd, dateTd, statusTd, actionTd);
            el.reservationsTableBody.appendChild(row);
        });
    }

    async function handleCancelReservation(res, triggerBtn) {
        const confirmed = await DL.showConfirmModal({
            title: "Cancel Reservation",
            message: "Are you sure you want to cancel your pending reservation for \"" + res.bookTitle + "\"?",
            confirmLabel: "Cancel Reservation",
            cancelLabel: "Keep Reservation",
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

            DL.showToast("Reservation cancelled successfully.", "success", "Cancelled");
            await loadReservations();
        } catch (err) {
            DL.showToast(err.message, "error", "Cancellation Failed");
            DL.setButtonLoading(triggerBtn, false);
        }
    }

    /* ------------------------------------------------------------------
       Fines (GET /api/fines/user/{userId}/status/{status} & Mark Paid)
    ------------------------------------------------------------------ */

    async function loadFines(statusFilter) {
        const filter = statusFilter || state.fineFilter || "ALL";
        state.fineFilter = filter;
        syncFineFilterControls(filter);

        showTableLoading(el.finesStateHost, el.finesTableWrap, "Loading fine records...");

        try {
            let displayedFines = [];

            if (filter === "ALL") {
                const results = await Promise.all([
                    DL.apiFetch("/api/fines/user/" + encodeURIComponent(state.userId) + "/status/PENDING", { auth: true }),
                    DL.apiFetch("/api/fines/user/" + encodeURIComponent(state.userId) + "/status/PAID", { auth: true })
                ]);
                state.pendingFines = Array.isArray(results[0]) ? results[0] : [];
                state.paidFines = Array.isArray(results[1]) ? results[1] : [];
                displayedFines = state.pendingFines.concat(state.paidFines);
            } else {
                const data = await DL.apiFetch(
                    "/api/fines/user/" + encodeURIComponent(state.userId) + "/status/" + encodeURIComponent(filter),
                    { auth: true }
                );
                displayedFines = Array.isArray(data) ? data : [];
                if (filter === "PENDING") {
                    state.pendingFines = displayedFines;
                } else if (filter === "PAID") {
                    state.paidFines = displayedFines;
                }
            }

            updateFineTotals();
            renderOverview();
            renderFinesTable(displayedFines);
        } catch (err) {
            showTableEmptyOrError(
                el.finesStateHost,
                el.finesTableWrap,
                DL.createErrorState(err.message, function () { loadFines(filter); })
            );
        }
    }

    function updateFineTotals() {
        const pendingSum = state.pendingFines.reduce(function (sum, f) {
            return sum + (Number(f.amount) || 0);
        }, 0);
        const paidSum = state.paidFines.reduce(function (sum, f) {
            return sum + (Number(f.amount) || 0);
        }, 0);

        el.finesPendingTotal.textContent = DL.formatCurrency(pendingSum);
        el.finesPaidTotal.textContent = DL.formatCurrency(paidSum);
    }

    function syncFineFilterControls(filter) {
        if (el.fineStatusFilter) {
            el.fineStatusFilter.value = filter;
        }
    }

    function renderFinesTable(fines) {
        DL.clearElement(el.finesTableBody);

        if (fines.length === 0) {
            showTableEmptyOrError(
                el.finesStateHost,
                el.finesTableWrap,
                DL.createEmptyState(
                    "fa-solid fa-receipt",
                    "No fine records found",
                    state.fineFilter === "ALL"
                        ? "You have no overdue fines recorded on your account."
                        : "No fines found under the \"" + state.fineFilter + "\" status filter."
                )
            );
            return;
        }

        showTableContent(el.finesStateHost, el.finesTableWrap);

        fines.forEach(function (fine) {
            const row = document.createElement("tr");

            const bookTd = document.createElement("td");
            bookTd.setAttribute("data-label", "Book & Issue Ref");
            const titleSpan = document.createElement("span");
            titleSpan.className = "table-book-title";
            titleSpan.textContent = fine.bookTitle || ("Issued Book #" + fine.issuedBookId);
            const refSpan = document.createElement("span");
            refSpan.className = "table-sub-id";
            refSpan.textContent = "Issued Book ID: #" + fine.issuedBookId + " • Fine #" + fine.id;
            bookTd.append(titleSpan, refSpan);

            const daysTd = document.createElement("td");
            daysTd.setAttribute("data-label", "Overdue Days");
            daysTd.className = "mono-cell";
            daysTd.textContent = fine.overdueDays + (fine.overdueDays === 1 ? " day" : " days");

            const amountTd = document.createElement("td");
            amountTd.setAttribute("data-label", "Fine Amount");
            amountTd.className = "mono-cell table-amount";
            amountTd.textContent = DL.formatCurrency(fine.amount);

            const statusTd = document.createElement("td");
            statusTd.setAttribute("data-label", "Payment Status");
            statusTd.appendChild(DL.createStatusBadge(fine.paymentStatus));

            const paidAtTd = document.createElement("td");
            paidAtTd.setAttribute("data-label", "Paid Date");
            paidAtTd.className = "mono-cell";
            paidAtTd.textContent = fine.paidAt ? DL.formatDateTime(fine.paidAt) : "—";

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

            row.append(bookTd, daysTd, amountTd, statusTd, paidAtTd, actionTd);
            el.finesTableBody.appendChild(row);
        });
    }

    async function handleMarkFinePaid(fine, triggerBtn) {
        const confirmed = await DL.showConfirmModal({
            title: "Mark Fine as Paid",
            message: "Mark fine #" + fine.id + " (" + DL.formatCurrency(fine.amount) + " for \"" + (fine.bookTitle || "Issue #" + fine.issuedBookId) + "\") as PAID?",
            note: "This records the fine as settled directly in the library system ledger (no online payment gateway is integrated).",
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

            DL.showToast("Fine record marked as PAID.", "success", "Ledger Updated");
            await loadFines("ALL");
            if (state.fineFilter !== "ALL") {
                await loadFines(state.fineFilter);
            }
        } catch (err) {
            DL.showToast(err.message, "error", "Update Failed");
            DL.setButtonLoading(triggerBtn, false);
        }
    }

    /* ------------------------------------------------------------------
       Filter Tabs & Initial Data Load
    ------------------------------------------------------------------ */

    function initFilterControls() {
        if (el.borrowedStatusFilter) {
            el.borrowedStatusFilter.addEventListener("change", function () {
                loadBorrowedBooks(this.value);
            });
        }

        if (el.reservationStatusFilter) {
            el.reservationStatusFilter.addEventListener("change", function () {
                state.reservationFilter = this.value;
                applyReservationFilter();
            });
        }

        if (el.fineStatusFilter) {
            el.fineStatusFilter.addEventListener("change", function () {
                loadFines(this.value);
            });
        }
    }

    async function refreshAllCirculationData() {
        const tasks = [
            loadBorrowedBooks("ALL"),
            loadReservations(),
            loadFines("ALL")
        ];
        await Promise.allSettled(tasks);
        if (state.borrowedFilter !== "ALL") {
            await loadBorrowedBooks(state.borrowedFilter);
        }
        if (state.fineFilter !== "ALL") {
            await loadFines(state.fineFilter);
        }
    }

    async function bootstrap() {
        updateIdentityDisplay(authUser.name, authUser.role);

        if (String(authUser.role || "").toUpperCase() === "ADMIN") {
            const topActions = document.querySelector(".dashboard-topbar__actions");
            if (topActions) {
                const adminLink = document.createElement("a");
                adminLink.href = "admin-dashboard.html";
                adminLink.className = "btn btn--gold btn--sm";
                const icon = document.createElement("i");
                icon.className = "fa-solid fa-shield-halved";
                icon.setAttribute("aria-hidden", "true");
                const txt = document.createElement("span");
                txt.textContent = "Admin Dashboard";
                adminLink.append(icon, txt);
                topActions.prepend(adminLink);
            }
        }

        initNavigation();
        initProfileEditing();
        initFilterControls();

        const hashSection = (window.location.hash || "").replace("#", "");
        if (SECTION_META[hashSection]) {
            switchSection(hashSection);
        }

        await Promise.allSettled([
            loadProfile(),
            loadBorrowedBooks("ALL"),
            loadReservations(),
            loadFines("ALL")
        ]);
    }

    bootstrap();
})();
