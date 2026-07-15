document.addEventListener("DOMContentLoaded", function () {

    if (!localStorage.getItem("expenseAuth")) {
        window.location.href = "login.html";
        return;
    }

    const bgAnimation = document.getElementById("bgAnimation");
    const splashScreen = document.getElementById("splashScreen");
    const dashboardShell = document.getElementById("dashboardShell");
    const splashParticles = document.getElementById("splashParticles");
    const storageKey = "expenseDetectorData";
    const budgetInput = document.getElementById("budgetInput");
    const budgetAmountEl = document.getElementById("budgetAmount");
    const spentEl = document.getElementById("spent");
    const remainingEl = document.getElementById("remaining");
    const merchantInput = document.getElementById("merchant");
    const amountInput = document.getElementById("amount");
    const categorySelect = document.getElementById("category");
    const transactionList = document.getElementById("transactionList");
    const addButton = document.getElementById("addTransaction");
    const logoutButton = document.getElementById("logoutBtn");
    const progressRing = document.getElementById("progressRing");
    const progressText = document.getElementById("progressText");
    const monthlySummary = document.getElementById("monthlySummary");

    if (bgAnimation) {
        const symbols = ["₹", "💳", "↗", "✓", "●"];

        for (let i = 0; i < 16; i++) {
            const bubble = document.createElement("span");
            bubble.className = "bubble";
            bubble.innerHTML = symbols[i % symbols.length];
            bubble.style.left = `${Math.random() * 100}%`;
            bubble.style.top = `${Math.random() * 100}%`;
            bubble.style.setProperty("--size", `${36 + Math.random() * 24}px`);
            bubble.style.setProperty("--duration", `${10 + Math.random() * 8}s`);
            bubble.style.setProperty("--delay", `${-Math.random() * 8}s`);
            bubble.style.setProperty("--xMove", `${(Math.random() > 0.5 ? 1 : -1) * (20 + Math.random() * 40)}px`);
            bubble.style.setProperty("--yMove", `${(Math.random() > 0.5 ? 1 : -1) * (15 + Math.random() * 25)}px`);
            bgAnimation.appendChild(bubble);
        }
    }

    function initSplashScreen() {
        if (!splashScreen || !dashboardShell) {
            return;
        }

        const shouldShowSplash = sessionStorage.getItem("budgetpaySplash") === "1";
        if (!shouldShowSplash) {
            splashScreen.classList.add("is-hidden");
            dashboardShell.classList.add("is-ready");
            document.body.classList.remove("splash-active");
            return;
        }

        if (splashParticles) {
            const particleCount = 18;
            for (let i = 0; i < particleCount; i += 1) {
                const particle = document.createElement("span");
                particle.className = "splash-particle";
                particle.style.left = `${Math.random() * 100}%`;
                particle.style.top = `${Math.random() * 100}%`;
                particle.style.setProperty("--delay", `${Math.random() * 5}s`);
                particle.style.setProperty("--size", `${6 + Math.random() * 10}px`);
                splashParticles.appendChild(particle);
            }
        }

        document.body.classList.add("splash-active");
        splashScreen.classList.add("is-visible");
        splashScreen.setAttribute("aria-hidden", "false");

        window.setTimeout(() => {
            splashScreen.classList.add("is-hidden");
            dashboardShell.classList.add("is-ready");
            document.body.classList.remove("splash-active");
            sessionStorage.removeItem("budgetpaySplash");
        }, 3000);
    }

    let budget = 25000;
    let transactions = [];

    function formatCurrency(value) {
        return `₹${Number(value || 0).toLocaleString("en-IN")}`;
    }

    function loadData() {
        try {
            const savedData = JSON.parse(localStorage.getItem(storageKey) || "null");
            if (savedData) {
                if (Number(savedData.budget)) {
                    budget = Number(savedData.budget);
                }
                if (Array.isArray(savedData.transactions)) {
                    transactions = savedData.transactions;
                }
            }
        } catch (error) {
            console.warn("Could not load saved data", error);
        }
    }

    function saveData() {
        localStorage.setItem(storageKey, JSON.stringify({ budget, transactions }));
    }

    function getSpentTotal() {
        return transactions.reduce((sum, item) => sum + Number(item.amount || 0), 0);
    }

    function updateSummary() {
        const spent = getSpentTotal();
        const remaining = Math.max(budget - spent, 0);

        budgetAmountEl.innerText = formatCurrency(budget);
        spentEl.innerText = formatCurrency(spent);
        remainingEl.innerText = formatCurrency(remaining);
        saveData();
        updateMonthlyInsight();
    }

    function updateMonthlyInsight() {
        const now = new Date();
        const monthLabel = now.toLocaleString("en-US", { month: "long", year: "numeric" });
        const monthlyTransactions = transactions.filter((item) => {
            const date = new Date(item.date);
            return !Number.isNaN(date.getTime()) && date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
        });
        const monthlySpent = monthlyTransactions.reduce((sum, item) => sum + Number(item.amount || 0), 0);
        const progressPercent = budget > 0 ? Math.min((monthlySpent / budget) * 100, 100) : 0;
        const remaining = Math.max(budget - monthlySpent, 0);

        if (progressRing && progressText && monthlySummary) {
            progressRing.style.setProperty("--progress", `${progressPercent}%`);
            progressText.innerHTML = `${Math.round(progressPercent)}%<br><span>of monthly budget spent</span>`;
            monthlySummary.innerText = `${monthLabel}: ${formatCurrency(monthlySpent)} spent, ${formatCurrency(remaining)} left.`;
        }
    }

    function renderTransactions() {
        transactionList.innerHTML = "";

        if (transactions.length === 0) {
            transactionList.innerHTML = "<div>No transactions yet.</div>";
            return;
        }

        transactions.slice().reverse().forEach((item) => {
            const row = document.createElement("div");
            row.innerHTML = `
                <strong>${item.merchant}</strong>
                <div>₹${Number(item.amount).toLocaleString("en-IN")}</div>
                <small>${item.category} • ${item.paymentMethod}</small>
            `;
            transactionList.appendChild(row);
        });
    }

    function resetForm() {
        merchantInput.value = "";
        amountInput.value = "";
        categorySelect.value = "Shopping";
    }

    function addTransaction(merchant, amount, category = "Unknown", paymentMethod = "UPI") {
        const validAmount = Number(amount);

        if (!merchant || !validAmount || validAmount <= 0) {
            alert("Please enter a valid merchant and amount.");
            return false;
        }

        transactions.push({
            merchant,
            amount: validAmount,
            category,
            paymentMethod,
            date: new Date().toISOString()
        });

        renderTransactions();
        updateSummary();
        return true;
    }

    function parseQrData(content) {
        const text = String(content || "").trim();
        const lowerText = text.toLowerCase();

        let merchant = "QR Payment";
        let amount = "";
        let category = "Unknown";
        let paymentMethod = "UPI";

        if (lowerText.includes("food")) category = "Food";
        else if (lowerText.includes("travel")) category = "Travel";
        else if (lowerText.includes("education")) category = "Education";
        else if (lowerText.includes("loan")) category = "Loan";
        else if (lowerText.includes("shop") || lowerText.includes("shopping")) category = "Shopping";

        if (lowerText.includes("cash")) paymentMethod = "Cash";
        else if (lowerText.includes("card")) paymentMethod = "Card";
        else if (lowerText.includes("upi")) paymentMethod = "UPI";
        else if (lowerText.includes("qr")) paymentMethod = "QR Payment";

        const amountMatch = text.match(/(\d+(?:\.\d{1,2})?)/);
        if (amountMatch) {
            amount = amountMatch[1];
        }

        const cleanedText = text.replace(amountMatch ? amountMatch[0] : "", "").trim();
        if (cleanedText) {
            merchant = cleanedText.replace(/[|,]/g, " ").trim();
        }

        return { merchant: merchant || "QR Payment", amount, category, paymentMethod };
    }

    if (logoutButton) {
        logoutButton.addEventListener("click", function () {
            localStorage.removeItem("expenseAuth");
            window.location.href = "login.html";
        });
    }

    initSplashScreen();
    loadData();
    budgetInput.value = budget;
    renderTransactions();
    updateSummary();

    document.getElementById("setBudget").addEventListener("click", function () {
        const newBudget = Number(budgetInput.value);
        if (!newBudget || newBudget <= 0) {
            alert("Please enter a valid budget.");
            return;
        }
        budget = newBudget;
        updateSummary();
    });

    addButton.addEventListener("click", function () {
        const merchant = merchantInput.value.trim();
        const amount = Number(amountInput.value);
        const category = categorySelect.value;
        const paymentMethod = "UPI";

        if (addTransaction(merchant, amount, category, paymentMethod)) {
            resetForm();
        }
    });
});