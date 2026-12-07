/**
 * Member Registration page controller.
 * Integrates POST /api/users/register (RegisterUserRequest: { name, email, password }).
 */
(function () {
    "use strict";

    const DL = window.DL;

    const registerForm = document.getElementById("registerForm");
    const nameInput = document.getElementById("name");
    const emailInput = document.getElementById("email");
    const passwordInput = document.getElementById("password");
    const confirmPasswordInput = document.getElementById("confirmPassword");

    const nameError = document.getElementById("nameError");
    const emailError = document.getElementById("emailError");
    const passwordError = document.getElementById("passwordError");
    const confirmPasswordError = document.getElementById("confirmPasswordError");
    const passwordHint = document.getElementById("passwordHint");

    const registerSubmitBtn = document.getElementById("registerSubmitBtn");
    const registerFeedback = document.getElementById("registerFeedback");

    DL.setupPasswordToggles();

    function setFieldError(input, errEl, msg) {
        input.classList.toggle("is-invalid", Boolean(msg));
        errEl.textContent = msg || "";
        errEl.classList.toggle("is-visible", Boolean(msg));
    }

    function showFeedback(message, type) {
        DL.clearElement(registerFeedback);
        registerFeedback.className = "inline-feedback is-visible inline-feedback--" + type;
        const icon = document.createElement("i");
        icon.className = type === "success"
            ? "fa-solid fa-circle-check"
            : "fa-solid fa-circle-exclamation";
        const span = document.createElement("span");
        span.textContent = message;
        registerFeedback.append(icon, span);
    }

    function updatePasswordHint() {
        const len = passwordInput.value.length;
        if (len >= 8) {
            passwordHint.textContent = "Password length requirement met (8+ characters).";
            passwordHint.classList.add("is-valid");
        } else {
            passwordHint.textContent = "Must contain at least 8 characters (" + len + "/8).";
            passwordHint.classList.remove("is-valid");
        }
    }

    function validateForm() {
        let valid = true;
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        const nameVal = nameInput.value.trim();
        const emailVal = emailInput.value.trim();
        const passwordVal = passwordInput.value;
        const confirmVal = confirmPasswordInput.value;

        if (!nameVal) {
            setFieldError(nameInput, nameError, "Full name is required.");
            valid = false;
        } else if (nameVal.length > 100) {
            setFieldError(nameInput, nameError, "Name must be 100 characters or fewer.");
            valid = false;
        } else {
            setFieldError(nameInput, nameError, "");
        }

        if (!emailVal || !emailRegex.test(emailVal)) {
            setFieldError(emailInput, emailError, "Please enter a valid email address.");
            valid = false;
        } else if (emailVal.length > 150) {
            setFieldError(emailInput, emailError, "Email must be 150 characters or fewer.");
            valid = false;
        } else {
            setFieldError(emailInput, emailError, "");
        }

        if (!passwordVal || passwordVal.length < 8) {
            setFieldError(passwordInput, passwordError, "Password must contain at least 8 characters.");
            valid = false;
        } else {
            setFieldError(passwordInput, passwordError, "");
        }

        if (!confirmVal) {
            setFieldError(confirmPasswordInput, confirmPasswordError, "Please confirm your password.");
            valid = false;
        } else if (confirmVal !== passwordVal) {
            setFieldError(confirmPasswordInput, confirmPasswordError, "Passwords do not match.");
            valid = false;
        } else {
            setFieldError(confirmPasswordInput, confirmPasswordError, "");
        }

        return valid;
    }

    nameInput.addEventListener("input", function () {
        setFieldError(nameInput, nameError, "");
    });

    emailInput.addEventListener("input", function () {
        setFieldError(emailInput, emailError, "");
    });

    passwordInput.addEventListener("input", function () {
        updatePasswordHint();
        setFieldError(passwordInput, passwordError, "");
        if (confirmPasswordInput.value && confirmPasswordInput.value === passwordInput.value) {
            setFieldError(confirmPasswordInput, confirmPasswordError, "");
        }
    });

    confirmPasswordInput.addEventListener("input", function () {
        if (confirmPasswordInput.value === passwordInput.value) {
            setFieldError(confirmPasswordInput, confirmPasswordError, "");
        }
    });

    registerForm.addEventListener("submit", async function (event) {
        event.preventDefault();
        registerFeedback.className = "inline-feedback";

        if (!validateForm()) {
            return;
        }

        DL.setButtonLoading(registerSubmitBtn, true, "Creating Account...");

        try {
            // Send exact RegisterUserRequest fields only (name, email, password)
            await DL.apiFetch("/api/users/register", {
                method: "POST",
                auth: false,
                redirectOn401: false,
                body: {
                    name: nameInput.value.trim(),
                    email: emailInput.value.trim(),
                    password: passwordInput.value
                }
            });

            DL.showToast("Account created! Redirecting to login...", "success", "Registration Successful");
            showFeedback("Account registered successfully! Taking you to the login page...", "success");

            setTimeout(function () {
                window.location.href = "login.html?registered=true";
            }, 1100);
        } catch (err) {
            DL.showToast(err.message, "error", "Registration Failed");
            showFeedback(err.message, "error");
            DL.setButtonLoading(registerSubmitBtn, false);
        }
    });
})();
