/**
 * Shared frontend utilities for Athenaeum Digital Library.
 * Handles authentication storage, safe API calls, formatting, toasts, and accessible modals.
 */
(function (window) {
    "use strict";

    const AUTH_KEYS = {
        token: "token",
        userId: "userId",
        userName: "userName",
        userEmail: "userEmail",
        userRole: "userRole"
    };

    const STATUS_LABELS = {
        ISSUED: "Issued",
        RETURNED: "Returned",
        OVERDUE: "Overdue",
        PENDING: "Pending",
        FULFILLED: "Fulfilled",
        CANCELLED: "Cancelled",
        EXPIRED: "Expired",
        PAID: "Paid",
        ADMIN: "Admin",
        USER: "Member"
    };

    const BOOK_THEMES = [
        { bg: "#17253B", accent: "#D4A359", tint: "#F3E7D3" },
        { bg: "#1B3A36", accent: "#74B89B", tint: "#E2F2EC" },
        { bg: "#3B222C", accent: "#D98A9C", tint: "#F7E5E9" },
        { bg: "#2B2C4A", accent: "#9BA3EB", tint: "#EAEBFD" },
        { bg: "#3E2F21", accent: "#E09F5A", tint: "#F9EBDC" },
        { bg: "#1D3549", accent: "#6AB3D8", tint: "#E4F2F8" }
    ];

    function getToken() {
        return localStorage.getItem(AUTH_KEYS.token);
    }

    function getUser() {
        const token = getToken();
        const id = localStorage.getItem(AUTH_KEYS.userId);
        if (!token || !id) {
            return null;
        }
        return {
            token: token,
            id: id,
            name: localStorage.getItem(AUTH_KEYS.userName) || "Reader",
            email: localStorage.getItem(AUTH_KEYS.userEmail) || "",
            role: localStorage.getItem(AUTH_KEYS.userRole) || "USER"
        };
    }

    function saveAuthSession(data) {
        if (!data || !data.token) {
            return;
        }
        localStorage.setItem(AUTH_KEYS.token, data.token);
        if (data.id !== undefined && data.id !== null) {
            localStorage.setItem(AUTH_KEYS.userId, String(data.id));
        }
        if (data.name !== undefined && data.name !== null) {
            localStorage.setItem(AUTH_KEYS.userName, String(data.name));
        }
        if (data.email !== undefined && data.email !== null) {
            localStorage.setItem(AUTH_KEYS.userEmail, String(data.email));
        }
        if (data.role !== undefined && data.role !== null) {
            localStorage.setItem(AUTH_KEYS.userRole, String(data.role));
        }
    }

    function clearAuthSession() {
        Object.values(AUTH_KEYS).forEach(function (key) {
            localStorage.removeItem(key);
        });
    }

    function decodeJwtPayload(token) {
        try {
            const parts = String(token).split(".");
            if (parts.length !== 3) {
                return null;
            }
            const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
            const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
            const json = decodeURIComponent(
                atob(padded)
                    .split("")
                    .map(function (c) {
                        return "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2);
                    })
                    .join("")
            );
            return JSON.parse(json);
        } catch (err) {
            return null;
        }
    }

    function isTokenExpired(token) {
        if (!token) {
            return true;
        }
        const payload = decodeJwtPayload(token);
        if (!payload || typeof payload.exp !== "number") {
            return true;
        }
        return Date.now() >= payload.exp * 1000;
    }

    function hasValidSession() {
        const token = getToken();
        const userId = localStorage.getItem(AUTH_KEYS.userId);
        if (!token || !userId || isTokenExpired(token)) {
            if (token || userId) {
                clearAuthSession();
            }
            return false;
        }
        return true;
    }

    function getDashboardUrl(role) {
        const resolvedRole = String(role || localStorage.getItem(AUTH_KEYS.userRole) || "").toUpperCase();
        return resolvedRole === "ADMIN" ? "admin-dashboard.html" : "dashboard.html";
    }

    function requireAuth(redirectTo) {
        const target = redirectTo || "login.html";
        if (!hasValidSession()) {
            clearAuthSession();
            window.location.replace(target);
            return null;
        }
        return getUser();
    }

    function requireRole(requiredRole, loginUrl, wrongRoleUrl) {
        const user = requireAuth(loginUrl || "login.html");
        if (!user) {
            return null;
        }
        const currentRole = String(localStorage.getItem(AUTH_KEYS.userRole) || user.role || "").toUpperCase();
        if (currentRole !== String(requiredRole).toUpperCase()) {
            window.location.replace(wrongRoleUrl || getDashboardUrl(currentRole));
            return null;
        }
        return user;
    }

    function extractErrorMessage(payload, status) {
        if (typeof payload === "string" && payload.trim()) {
            return payload.trim();
        }
        if (payload && typeof payload === "object") {
            if (typeof payload.error === "string" && payload.error.trim() && !payload.status) {
                return payload.error.trim();
            }
            if (typeof payload.message === "string" && payload.message.trim() && payload.message !== "No message available") {
                return payload.message.trim();
            }
            if (!payload.status && !payload.timestamp) {
                const fieldErrors = Object.values(payload).filter(function (v) {
                    return typeof v === "string" && v.trim();
                });
                if (fieldErrors.length > 0) {
                    return fieldErrors.join(" • ");
                }
            }
            if (typeof payload.error === "string" && payload.error.trim()) {
                return payload.error.trim();
            }
        }
        switch (status) {
            case 400:
                return "Please verify the submitted information and try again.";
            case 401:
                return "Your session has expired or your credentials are invalid. Please sign in again.";
            case 403:
                return "You do not have permission to perform this action.";
            case 404:
                return "The requested resource could not be found.";
            case 409:
                return "This action conflicts with existing library records.";
            default:
                return status >= 500
                    ? "A server error occurred. Please try again shortly."
                    : "Request failed. Please try again.";
        }
    }

    let isRedirecting401 = false;

    async function apiFetch(url, options) {
        const opts = options || {};
        const method = opts.method || "GET";
        const useAuth = opts.auth === true;
        const optionalAuth = opts.optionalAuth === true;
        const redirectOn401 = opts.redirectOn401 !== false;

        const headers = Object.assign({ Accept: "application/json" }, opts.headers || {});
        if (opts.body !== undefined) {
            headers["Content-Type"] = "application/json";
        }

        if (useAuth) {
            const token = getToken();
            if (!token || isTokenExpired(token)) {
                clearAuthSession();
                if (redirectOn401 && !isRedirecting401) {
                    isRedirecting401 = true;
                    window.location.replace("login.html?reason=expired");
                }
                const authErr = new Error("Your session has expired. Please sign in again.");
                authErr.status = 401;
                throw authErr;
            }
            headers["Authorization"] = "Bearer " + token;
        } else if (optionalAuth && hasValidSession()) {
            headers["Authorization"] = "Bearer " + getToken();
        }

        const fetchConfig = {
            method: method,
            headers: headers,
            signal: opts.signal
        };

        if (opts.body !== undefined) {
            fetchConfig.body = typeof opts.body === "string" ? opts.body : JSON.stringify(opts.body);
        }

        const response = await fetch(url, fetchConfig);
        const rawText = await response.text();
        let data = null;

        if (rawText) {
            try {
                data = JSON.parse(rawText);
            } catch (err) {
                data = rawText;
            }
        }

        if (response.status === 401 && useAuth && redirectOn401) {
            clearAuthSession();
            if (!isRedirecting401) {
                isRedirecting401 = true;
                showToast("Session expired. Redirecting to sign in...", "error", "Authentication Required");
                setTimeout(function () {
                    window.location.replace("login.html?reason=expired");
                }, 900);
            }
        }

        if (!response.ok) {
            const err = new Error(extractErrorMessage(data, response.status));
            err.status = response.status;
            err.data = data;
            throw err;
        }

        return data;
    }

    function ensureToastContainer() {
        let container = document.getElementById("toastContainer");
        if (!container) {
            container = document.createElement("div");
            container.id = "toastContainer";
            container.className = "toast-container";
            container.setAttribute("aria-live", "polite");
            container.setAttribute("aria-atomic", "true");
            document.body.appendChild(container);
        }
        return container;
    }

    function showToast(message, type, title) {
        const toastType = type || "info";
        const container = ensureToastContainer();

        const toast = document.createElement("div");
        toast.className = "toast toast--" + toastType;
        toast.setAttribute("role", toastType === "error" ? "alert" : "status");

        const iconWrap = document.createElement("span");
        iconWrap.className = "toast__icon";
        const icon = document.createElement("i");
        if (toastType === "success") {
            icon.className = "fa-solid fa-circle-check";
        } else if (toastType === "error") {
            icon.className = "fa-solid fa-circle-exclamation";
        } else if (toastType === "warning") {
            icon.className = "fa-solid fa-triangle-exclamation";
        } else {
            icon.className = "fa-solid fa-circle-info";
        }
        iconWrap.appendChild(icon);

        const content = document.createElement("div");
        content.className = "toast__content";

        if (title) {
            const heading = document.createElement("strong");
            heading.className = "toast__title";
            heading.textContent = title;
            content.appendChild(heading);
        }

        const msg = document.createElement("p");
        msg.className = "toast__message";
        msg.textContent = message;
        content.appendChild(msg);

        const closeBtn = document.createElement("button");
        closeBtn.type = "button";
        closeBtn.className = "toast__close";
        closeBtn.setAttribute("aria-label", "Dismiss notification");
        const closeIcon = document.createElement("i");
        closeIcon.className = "fa-solid fa-xmark";
        closeBtn.appendChild(closeIcon);

        let timer = null;
        function removeToast() {
            clearTimeout(timer);
            toast.classList.remove("is-visible");
            setTimeout(function () {
                if (toast.parentNode) {
                    toast.parentNode.removeChild(toast);
                }
            }, 260);
        }

        closeBtn.addEventListener("click", removeToast);
        toast.addEventListener("mouseenter", function () {
            clearTimeout(timer);
        });
        toast.addEventListener("mouseleave", function () {
            timer = setTimeout(removeToast, 2600);
        });

        toast.append(iconWrap, content, closeBtn);
        container.appendChild(toast);

        requestAnimationFrame(function () {
            toast.classList.add("is-visible");
        });

        timer = setTimeout(removeToast, 4200);
    }

    function clearElement(el) {
        if (!el) {
            return;
        }
        while (el.firstChild) {
            el.removeChild(el.firstChild);
        }
    }

    function formatDate(value) {
        if (!value) {
            return "—";
        }
        const parsed = new Date(value);
        if (Number.isNaN(parsed.getTime())) {
            return String(value);
        }
        return parsed.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    }

    function formatDateTime(value) {
        if (!value) {
            return "—";
        }
        const parsed = new Date(value);
        if (Number.isNaN(parsed.getTime())) {
            return String(value);
        }
        return parsed.toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    }

    function formatCurrency(amount) {
        const numeric = Number(amount);
        if (Number.isNaN(numeric)) {
            return "₹0.00";
        }
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(numeric);
    }

    function createStatusBadge(status, customLabel) {
        const normalized = String(status || "UNKNOWN").toUpperCase();
        const span = document.createElement("span");
        span.className = "status-badge status-badge--" + normalized.toLowerCase();
        span.textContent = customLabel || STATUS_LABELS[normalized] || normalized;
        return span;
    }

    function getBookTheme(category, title) {
        const seedStr = String(category || "") + "|" + String(title || "");
        let hash = 0;
        for (let i = 0; i < seedStr.length; i++) {
            hash = (hash * 31 + seedStr.charCodeAt(i)) >>> 0;
        }
        return BOOK_THEMES[hash % BOOK_THEMES.length];
    }

    function getInitials(name) {
        const clean = String(name || "").trim();
        if (!clean) {
            return "DL";
        }
        const parts = clean.split(/\s+/);
        if (parts.length === 1) {
            return parts[0].slice(0, 2).toUpperCase();
        }
        return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }

    function createEmptyState(iconClass, title, description, actionConfig) {
        const box = document.createElement("div");
        box.className = "state-box state-box--empty";

        const iconCircle = document.createElement("div");
        iconCircle.className = "state-box__icon";
        const icon = document.createElement("i");
        icon.className = iconClass || "fa-solid fa-book-open";
        iconCircle.appendChild(icon);

        const heading = document.createElement("h3");
        heading.className = "state-box__title";
        heading.textContent = title;

        const desc = document.createElement("p");
        desc.className = "state-box__text";
        desc.textContent = description;

        box.append(iconCircle, heading, desc);

        if (actionConfig && actionConfig.label && typeof actionConfig.onClick === "function") {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "btn btn--secondary btn--sm";
            btn.textContent = actionConfig.label;
            btn.addEventListener("click", actionConfig.onClick);
            box.appendChild(btn);
        }

        return box;
    }

    function createErrorState(message, onRetry) {
        const box = document.createElement("div");
        box.className = "state-box state-box--error";

        const iconCircle = document.createElement("div");
        iconCircle.className = "state-box__icon";
        const icon = document.createElement("i");
        icon.className = "fa-solid fa-triangle-exclamation";
        iconCircle.appendChild(icon);

        const heading = document.createElement("h3");
        heading.className = "state-box__title";
        heading.textContent = "Unable to load data";

        const desc = document.createElement("p");
        desc.className = "state-box__text";
        desc.textContent = message || "Something went wrong while communicating with the library server.";

        box.append(iconCircle, heading, desc);

        if (typeof onRetry === "function") {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "btn btn--primary btn--sm";
            const retryIcon = document.createElement("i");
            retryIcon.className = "fa-solid fa-rotate-right";
            const label = document.createElement("span");
            label.textContent = "Try Again";
            btn.append(retryIcon, label);
            btn.addEventListener("click", onRetry);
            box.appendChild(btn);
        }

        return box;
    }

    function showConfirmModal(options) {
        const opts = options || {};
        return new Promise(function (resolve) {
            const previouslyFocused = document.activeElement;

            const backdrop = document.createElement("div");
            backdrop.className = "modal-backdrop is-open";
            backdrop.setAttribute("role", "dialog");
            backdrop.setAttribute("aria-modal", "true");
            backdrop.setAttribute("aria-labelledby", "confirmModalTitle");

            const dialog = document.createElement("div");
            dialog.className = "modal-card modal-card--sm";

            const header = document.createElement("div");
            header.className = "modal-card__header";

            const title = document.createElement("h3");
            title.id = "confirmModalTitle";
            title.className = "modal-card__title";
            title.textContent = opts.title || "Confirm Action";

            const closeBtn = document.createElement("button");
            closeBtn.type = "button";
            closeBtn.className = "modal-card__close";
            closeBtn.setAttribute("aria-label", "Close dialog");
            const closeIcon = document.createElement("i");
            closeIcon.className = "fa-solid fa-xmark";
            closeBtn.appendChild(closeIcon);

            header.append(title, closeBtn);

            const body = document.createElement("div");
            body.className = "modal-card__body";

            const message = document.createElement("p");
            message.className = "modal-card__message";
            message.textContent = opts.message || "Are you sure you want to proceed?";
            body.appendChild(message);

            if (opts.note) {
                const note = document.createElement("div");
                note.className = "modal-card__note";
                const noteIcon = document.createElement("i");
                noteIcon.className = "fa-solid fa-circle-info";
                const noteText = document.createElement("span");
                noteText.textContent = opts.note;
                note.append(noteIcon, noteText);
                body.appendChild(note);
            }

            const footer = document.createElement("div");
            footer.className = "modal-card__footer";

            const cancelBtn = document.createElement("button");
            cancelBtn.type = "button";
            cancelBtn.className = "btn btn--ghost";
            cancelBtn.textContent = opts.cancelLabel || "Cancel";

            const confirmBtn = document.createElement("button");
            confirmBtn.type = "button";
            const variant = opts.variant || "primary";
            confirmBtn.className = "btn btn--" + variant;
            confirmBtn.textContent = opts.confirmLabel || "Confirm";

            footer.append(cancelBtn, confirmBtn);
            dialog.append(header, body, footer);
            backdrop.appendChild(dialog);
            document.body.appendChild(backdrop);

            function cleanup(result) {
                document.removeEventListener("keydown", onKeyDown);
                if (backdrop.parentNode) {
                    backdrop.parentNode.removeChild(backdrop);
                }
                if (previouslyFocused && typeof previouslyFocused.focus === "function") {
                    previouslyFocused.focus();
                }
                resolve(result);
            }

            function onKeyDown(e) {
                if (e.key === "Escape") {
                    cleanup(false);
                }
            }

            document.addEventListener("keydown", onKeyDown);
            closeBtn.addEventListener("click", function () { cleanup(false); });
            cancelBtn.addEventListener("click", function () { cleanup(false); });
            confirmBtn.addEventListener("click", function () { cleanup(true); });
            backdrop.addEventListener("click", function (e) {
                if (e.target === backdrop) {
                    cleanup(false);
                }
            });

            confirmBtn.focus();
        });
    }

    function setButtonLoading(button, isLoading, loadingText) {
        if (!button) {
            return;
        }
        if (isLoading) {
            if (!button.dataset.originalHtml) {
                button.dataset.originalHtml = button.innerHTML;
            }
            button.disabled = true;
            button.classList.add("is-loading");
            clearElement(button);
            const spinner = document.createElement("i");
            spinner.className = "fa-solid fa-spinner fa-spin";
            const text = document.createElement("span");
            text.textContent = loadingText || "Processing...";
            button.append(spinner, text);
        } else {
            button.disabled = false;
            button.classList.remove("is-loading");
            if (button.dataset.originalHtml) {
                button.innerHTML = button.dataset.originalHtml;
                delete button.dataset.originalHtml;
            }
        }
    }

    function setupPasswordToggles() {
        const toggles = document.querySelectorAll("[data-toggle-password]");
        toggles.forEach(function (btn) {
            btn.addEventListener("click", function () {
                const targetId = btn.getAttribute("data-toggle-password");
                const input = document.getElementById(targetId);
                if (!input) {
                    return;
                }
                const isHidden = input.type === "password";
                input.type = isHidden ? "text" : "password";
                btn.setAttribute("aria-pressed", String(isHidden));
                btn.setAttribute("aria-label", isHidden ? "Hide password" : "Show password");
                const icon = btn.querySelector("i");
                if (icon) {
                    icon.className = isHidden ? "fa-regular fa-eye-slash" : "fa-regular fa-eye";
                }
            });
        });
    }

    function wireSearchClear(inputEl, clearBtnEl, onUpdate) {
        if (!inputEl) {
            return;
        }
        function syncVisibility() {
            if (clearBtnEl) {
                clearBtnEl.classList.toggle("is-visible", inputEl.value.trim().length > 0);
            }
        }
        inputEl.addEventListener("input", function () {
            syncVisibility();
            if (typeof onUpdate === "function") {
                onUpdate();
            }
        });
        if (clearBtnEl) {
            clearBtnEl.addEventListener("click", function () {
                inputEl.value = "";
                syncVisibility();
                if (typeof onUpdate === "function") {
                    onUpdate();
                }
                inputEl.focus();
            });
        }
        syncVisibility();
    }

    function createActionButton(options) {
        const opts = options || {};
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = opts.className || "btn btn--secondary btn--sm";
        if (opts.iconClass) {
            const icon = document.createElement("i");
            icon.className = opts.iconClass;
            icon.setAttribute("aria-hidden", "true");
            btn.appendChild(icon);
        }
        const label = document.createElement("span");
        label.textContent = opts.label || "Action";
        btn.appendChild(label);
        if (typeof opts.onClick === "function") {
            btn.addEventListener("click", opts.onClick);
        }
        return btn;
    }

    function isSafeRedirectPath(candidate) {
        if (!candidate || typeof candidate !== "string") {
            return false;
        }
        const trimmed = candidate.trim();
        if (!trimmed || trimmed.startsWith("http://") || trimmed.startsWith("https://") || trimmed.startsWith("//") || trimmed.startsWith("javascript:")) {
            return false;
        }
        return /^[a-zA-Z0-9._\-\/#?=&%]+$/.test(trimmed);
    }

    window.DL = {
        AUTH_KEYS: AUTH_KEYS,
        getToken: getToken,
        getUser: getUser,
        saveAuthSession: saveAuthSession,
        clearAuthSession: clearAuthSession,
        isTokenExpired: isTokenExpired,
        hasValidSession: hasValidSession,
        getDashboardUrl: getDashboardUrl,
        requireAuth: requireAuth,
        requireRole: requireRole,
        extractErrorMessage: extractErrorMessage,
        apiFetch: apiFetch,
        showToast: showToast,
        clearElement: clearElement,
        formatDate: formatDate,
        formatDateTime: formatDateTime,
        formatCurrency: formatCurrency,
        createStatusBadge: createStatusBadge,
        getBookTheme: getBookTheme,
        getInitials: getInitials,
        createEmptyState: createEmptyState,
        createErrorState: createErrorState,
        showConfirmModal: showConfirmModal,
        setButtonLoading: setButtonLoading,
        setupPasswordToggles: setupPasswordToggles,
        wireSearchClear: wireSearchClear,
        createActionButton: createActionButton,
        isSafeRedirectPath: isSafeRedirectPath
    };
})(window);
