document.addEventListener("DOMContentLoaded", function () {
    // Change this password whenever you want a new fixed login password.
    const FIXED_PASSWORD = "vartika25";

    const loginForm = document.getElementById("loginForm");
    const emailInput = document.getElementById("email");
    const passwordInput = document.getElementById("password");
    const emailError = document.getElementById("emailError");
    const passwordError = document.getElementById("passwordError");
    const authMessage = document.getElementById("authMessage");
    const authCard = document.getElementById("authCard");
    const submitButton = loginForm.querySelector(".auth-btn");
    const togglePassword = document.getElementById("togglePassword");
    const particleField = document.getElementById("particleField");

    function showError(element, message) {
        element.textContent = message;
    }

    function clearErrors() {
        emailError.textContent = "";
        passwordError.textContent = "";
    }

    function setButtonState(isLoading) {
        submitButton.disabled = isLoading;
        submitButton.classList.toggle("loading", isLoading);
    }

    if (togglePassword) {
        togglePassword.addEventListener("click", function () {
            const isHidden = passwordInput.type === "password";
            passwordInput.type = isHidden ? "text" : "password";
            togglePassword.textContent = isHidden ? "🙈" : "👁️";
            togglePassword.setAttribute("aria-label", isHidden ? "Hide password" : "Show password");
        });
    }

    if (particleField) {
        for (let i = 0; i < 18; i += 1) {
            const particle = document.createElement("span");
            particle.className = "particle";
            particle.style.left = `${Math.random() * 100}%`;
            particle.style.top = `${Math.random() * 100}%`;
            particle.style.setProperty("--delay", `${Math.random() * 5}s`);
            particle.style.setProperty("--size", `${8 + Math.random() * 12}px`);
            particleField.appendChild(particle);
        }
    }

    loginForm.addEventListener("submit", function (event) {
        event.preventDefault();
        clearErrors();
        setButtonState(false);
        authCard.classList.remove("loading", "success");
        submitButton.classList.remove("success");

        const email = emailInput.value.trim();
        const password = passwordInput.value;
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        let hasError = false;

        if (!email) {
            showError(emailError, "Please enter your email address.");
            hasError = true;
        } else if (!emailPattern.test(email)) {
            showError(emailError, "Please enter a valid email address.");
            hasError = true;
        }

        if (!password) {
            showError(passwordError, "Please enter your password.");
            hasError = true;
        }

        if (hasError) {
            authMessage.textContent = "Please fix the highlighted fields.";
            authMessage.className = "auth-message error";
            return;
        }

        if (password !== FIXED_PASSWORD) {
            showError(passwordError, "Incorrect password. Please try again.");
            authMessage.textContent = "Authentication failed.";
            authMessage.className = "auth-message error";
            passwordInput.focus();
            return;
        }

        // Smooth success animation before redirecting to the app.
        setButtonState(true);
        authCard.classList.add("loading");
        authMessage.textContent = "Login successful. Redirecting...";
        authMessage.className = "auth-message success";

        sessionStorage.setItem("budgetpaySplash", "1");

        localStorage.setItem("expenseAuth", JSON.stringify({
            provider: "Email",
            name: email,
            email: email,
            loggedInAt: new Date().toISOString()
        }));

        setTimeout(function () {
            authCard.classList.add("success");
            submitButton.classList.add("success");
        }, 300);

        setTimeout(function () {
            window.location.href = "expensedectector.html";
        }, 900);
    });
});
