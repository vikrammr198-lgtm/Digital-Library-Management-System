/**
 * Member Login page controller.
 * Integrates POST /api/users/login (LoginRequest -> LoginResponse).
 */
(function () {
    "use strict";

    const DL = window.DL;

    const loginForm = document.getElementById("loginForm");
    const emailInput = document.getElementById("email");
    const passwordInput = document.getElementById("password");
    const emailError = document.getElementById("emailError");
    const passwordError = document.getElementById("passwordError");
    const loginSubmitBtn = document.getElementById("loginSubmitBtn");
    const loginFeedback = document.getElementById("loginFeedback");
    const alreadySignedInBanner = document.getElementById("alreadySignedInBanner");
    const signedInUserName = document.getElementById("signedInUserName");

    DL.setupPasswordToggles();

    // Handle redirect notices or existing active sessions
    const params = new URLSearchParams(window.location.search);
    if (params.get("reason") === "expired") {
        DL.showToast("Your session expired. Please sign in again.", "warning", "Session Expired");
    } else if (params.get("registered") === "true") {
        DL.showToast("Account created! Sign in with your new credentials.", "success", "Registration Complete");
    }

    if (DL.hasValidSession()) {
        const currentUser = DL.getUser();
        if (currentUser && alreadySignedInBanner && signedInUserName) {
            signedInUserName.textContent = currentUser.name;
            const dashLink = alreadySignedInBanner.querySelector("a");
            if (dashLink) {
                dashLink.href = DL.getDashboardUrl(localStorage.getItem("userRole"));
            }
            alreadySignedInBanner.classList.add("is-visible");
        }
    }

    function setFieldError(input, errEl, msg) {
        input.classList.toggle("is-invalid", Boolean(msg));
        errEl.textContent = msg || "";
        errEl.classList.toggle("is-visible", Boolean(msg));
    }

    function showFeedback(message, type) {
        DL.clearElement(loginFeedback);
        loginFeedback.className = "inline-feedback is-visible inline-feedback--" + type;
        const icon = document.createElement("i");
        icon.className = type === "success"
            ? "fa-solid fa-circle-check"
            : "fa-solid fa-circle-exclamation";
        const span = document.createElement("span");
        span.textContent = message;
        loginFeedback.append(icon, span);
    }

    function validateForm() {
        let valid = true;
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const emailVal = emailInput.value.trim();
        const passwordVal = passwordInput.value;

        if (!emailVal || !emailRegex.test(emailVal)) {
            setFieldError(emailInput, emailError, "Please enter a valid email address.");
            valid = false;
        } else {
            setFieldError(emailInput, emailError, "");
        }

        if (!passwordVal) {
            setFieldError(passwordInput, passwordError, "Please enter your password.");
            valid = false;
        } else {
            setFieldError(passwordInput, passwordError, "");
        }

        return valid;
    }

    emailInput.addEventListener("input", function () {
        setFieldError(emailInput, emailError, "");
        loginFeedback.className = "inline-feedback";
    });

    passwordInput.addEventListener("input", function () {
        setFieldError(passwordInput, passwordError, "");
        loginFeedback.className = "inline-feedback";
    });

    loginForm.addEventListener("submit", async function (event) {
        event.preventDefault();
        loginFeedback.className = "inline-feedback";

        if (!validateForm()) {
            return;
        }

        DL.setButtonLoading(loginSubmitBtn, true, "Signing In...");

        try {
            const data = await DL.apiFetch("/api/users/login", {
                method: "POST",
                auth: false,
                redirectOn401: false,
                body: {
                    email: emailInput.value.trim(),
                    password: passwordInput.value
                }
            });

            if (!data || !data.token) {
                throw new Error("Invalid authentication response from server.");
            }

            // Persist exact response fields in localStorage
            DL.saveAuthSession(data);

            const storedRole = String(localStorage.getItem("userRole") || "").toUpperCase();
            const roleDestination = storedRole === "ADMIN" ? "admin-dashboard.html" : "dashboard.html";
            const requestedRedirect = params.get("redirect");
            const destination = storedRole !== "ADMIN" && DL.isSafeRedirectPath(requestedRedirect)
                ? requestedRedirect
                : roleDestination;

            DL.showToast("Welcome back, " + (data.name || "Reader") + "!", "success", "Signed In");
            showFeedback(
                storedRole === "ADMIN"
                    ? "Admin login successful! Redirecting to Admin Dashboard..."
                    : "Login successful! Redirecting to your workspace...",
                "success"
            );

            setTimeout(function () {
                window.location.href = destination;
            }, 850);
        } catch (err) {
            DL.showToast(err.message, "error", "Sign In Failed");
            showFeedback(err.message, "error");
            DL.setButtonLoading(loginSubmitBtn, false);
        }
    });
})();
