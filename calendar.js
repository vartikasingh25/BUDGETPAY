document.addEventListener("DOMContentLoaded", function () {
    if (!localStorage.getItem("expenseAuth")) {
        window.location.href = "login.html";
        return;
    }

    const storageKey = "expenseDetectorData";
    const notesStorageKey = "expenseDetectorNotes";
    const calendarBudget = document.getElementById("calendarBudget");
    const calendarSpent = document.getElementById("calendarSpent");
    const calendarRemaining = document.getElementById("calendarRemaining");
    const calendarProgressRing = document.getElementById("calendarProgressRing");
    const calendarProgressText = document.getElementById("calendarProgressText");
    const calendarOverview = document.getElementById("calendarOverview");
    const calendarGrid = document.getElementById("calendarGrid");
    const calendarShell = document.querySelector(".calendar-shell");
    const calendarFloatLayer = document.getElementById("calendarFloatLayer");
    const monthTitle = document.getElementById("monthTitle");
    const selectedDateLabel = document.getElementById("selectedDateLabel");
    const logoutButton = document.getElementById("logoutBtn");
    const dayTransactions = document.getElementById("dayTransactions");
    const prevMonthButton = document.getElementById("prevMonth");
    const nextMonthButton = document.getElementById("nextMonth");
    const insightStats = document.getElementById("insightStats");
    const upcomingNotes = document.getElementById("upcomingNotes");
    const notesModal = document.getElementById("notesModal");
    const notesModalBackdrop = document.getElementById("notesModalBackdrop");
    const notesModalClose = document.getElementById("notesModalClose");
    const notesModalTitle = document.getElementById("notesModalTitle");
    const notesModalSubtitle = document.getElementById("notesModalSubtitle");
    const notesExpensesList = document.getElementById("notesExpensesList");
    const notesList = document.getElementById("notesList");
    const noteInput = document.getElementById("noteInput");
    const saveNoteButton = document.getElementById("saveNoteBtn");
    const cancelNoteEditButton = document.getElementById("cancelNoteEditBtn");

    let budget = 25000;
    let transactions = [];
    let currentDate = new Date();
    let selectedDate = new Date();
    let notesByMonth = {};
    let activeNoteId = null;

    function formatCurrency(value) {
        return `₹${Number(value || 0).toLocaleString("en-IN")}`;
    }

    function escapeHtml(value) {
        return String(value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/\"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function sameDay(first, second) {
        return first.getFullYear() === second.getFullYear() && first.getMonth() === second.getMonth() && first.getDate() === second.getDate();
    }

    function formatNoteDateKey(date) {
        const normalized = new Date(date);
        normalized.setHours(0, 0, 0, 0);
        return `${normalized.getFullYear()}-${String(normalized.getMonth() + 1).padStart(2, "0")}-${String(normalized.getDate()).padStart(2, "0")}`;
    }

    function getMonthKey(date) {
        const normalized = new Date(date);
        return `${normalized.getFullYear()}-${String(normalized.getMonth() + 1).padStart(2, "0")}`;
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
            console.warn("Could not load calendar data", error);
        }
    }

    function loadNotes() {
        try {
            const savedNotes = JSON.parse(localStorage.getItem(notesStorageKey) || "null");
            if (savedNotes && typeof savedNotes === "object") {
                notesByMonth = savedNotes;
            }
        } catch (error) {
            console.warn("Could not load notes", error);
        }
    }

    function saveNotes() {
        localStorage.setItem(notesStorageKey, JSON.stringify(notesByMonth));
    }

    function getMonthTransactions(year, month) {
        return transactions.filter((item) => {
            const date = new Date(item.date);
            return !Number.isNaN(date.getTime()) && date.getFullYear() === year && date.getMonth() === month;
        });
    }

    function getDayTransactions(date) {
        const target = new Date(date);
        target.setHours(0, 0, 0, 0);

        return transactions.filter((item) => {
            const txDate = new Date(item.date);
            return !Number.isNaN(txDate.getTime()) && txDate.toDateString() === target.toDateString();
        });
    }

    function getMonthNotes(year, month) {
        const monthKey = getMonthKey(new Date(year, month, 1));
        const monthNotes = notesByMonth[monthKey];
        return Array.isArray(monthNotes) ? monthNotes : [];
    }

    function getDayNotes(date) {
        const monthKey = getMonthKey(date);
        const monthNotes = Array.isArray(notesByMonth[monthKey]) ? notesByMonth[monthKey] : [];
        const noteDateKey = formatNoteDateKey(date);
        return monthNotes.filter((item) => item.date === noteDateKey);
    }

    function getUpcomingNotes() {
        const entries = [];
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        Object.entries(notesByMonth).forEach(([monthKey, monthNotes]) => {
            if (!Array.isArray(monthNotes)) {
                return;
            }

            monthNotes.forEach((note) => {
                const noteDate = new Date(`${note.date}T00:00:00`);
                if (!Number.isNaN(noteDate.getTime()) && noteDate >= today) {
                    entries.push({ ...note, monthKey, dateObj: noteDate });
                }
            });
        });

        entries.sort((first, second) => first.dateObj - second.dateObj);
        return entries;
    }

    function renderInsights(year, month) {
        const monthTransactions = getMonthTransactions(year, month);
        const monthSpent = monthTransactions.reduce((sum, item) => sum + Number(item.amount || 0), 0);
        const remaining = Math.max(budget - monthSpent, 0);
        const progressPercent = budget > 0 ? Math.min((monthSpent / budget) * 100, 100) : 0;
        const monthLabel = new Date(year, month).toLocaleString("en-US", { month: "long", year: "numeric" });
        const monthNotes = getMonthNotes(year, month);
        const upcoming = getUpcomingNotes();

        calendarBudget.innerText = formatCurrency(budget);
        calendarSpent.innerText = formatCurrency(monthSpent);
        calendarRemaining.innerText = formatCurrency(remaining);
        calendarProgressRing.style.setProperty("--progress", `${progressPercent}%`);
        calendarProgressText.innerHTML = `${Math.round(progressPercent)}%<br><span>spent</span>`;
        calendarOverview.innerText = `${monthLabel}: ${formatCurrency(monthSpent)} spent, ${monthTransactions.length} transactions, ${monthNotes.length} notes.`;

        if (insightStats) {
            insightStats.innerHTML = `
                <div class="insight-metric">
                    <span>Total Expenses</span>
                    <strong>${formatCurrency(monthSpent)}</strong>
                </div>
                <div class="insight-metric">
                    <span>Transactions</span>
                    <strong>${monthTransactions.length}</strong>
                </div>
                <div class="insight-metric">
                    <span>Notes</span>
                    <strong>${monthNotes.length}</strong>
                </div>
                <div class="insight-metric">
                    <span>Upcoming</span>
                    <strong>${upcoming.length}</strong>
                </div>
            `;
        }

        if (upcomingNotes) {
            if (upcoming.length === 0) {
                upcomingNotes.innerHTML = "<div class='notes-empty'>No upcoming reminders yet.</div>";
                return;
            }

            upcomingNotes.innerHTML = upcoming.slice(0, 5).map((note) => `
                <div class="upcoming-note-item">
                    <span>📝</span>
                    <div>
                        <strong>${escapeHtml(note.text)}</strong>
                        <small>${note.dateObj.toLocaleDateString("en-US", { day: "numeric", month: "short" })}</small>
                    </div>
                </div>
            `).join("");
        }
    }

    function createCalendarBackgroundIcons() {
        if (!calendarFloatLayer || calendarFloatLayer.querySelector('[data-role="background"]')) {
            return;
        }

        const icons = ["📅", "💰", "💵", "₹", "📊", "📈", "🧾", "🏦", "📂", "🪙", "💳", "📉", "👛"];
        const positions = [
            { left: "6%", top: "12%" },
            { left: "78%", top: "10%" },
            { left: "18%", top: "72%" },
            { left: "84%", top: "68%" },
            { left: "42%", top: "16%" },
            { left: "58%", top: "82%" },
            { left: "10%", top: "40%" },
            { left: "88%", top: "38%" },
            { left: "26%", top: "24%" },
            { left: "70%", top: "48%" },
            { left: "34%", top: "86%" },
            { left: "62%", top: "28%" },
            { left: "14%", top: "84%" }
        ];

        icons.forEach((icon, index) => {
            const item = document.createElement("span");
            item.className = "float-symbol calendar-bg-icon";
            item.dataset.role = "background";
            item.textContent = icon;
            item.style.left = positions[index % positions.length].left;
            item.style.top = positions[index % positions.length].top;
            item.style.setProperty("--delay", `${index * 0.45}s`);
            calendarFloatLayer.appendChild(item);
        });
    }

    function burstFloatingSymbols(targetCell) {
        if (!calendarFloatLayer || !targetCell || !calendarShell) {
            return;
        }

        const shellRect = calendarShell.getBoundingClientRect();
        const cellRect = targetCell.getBoundingClientRect();
        const startX = cellRect.left - shellRect.left + cellRect.width / 2 - 19;
        const startY = cellRect.top - shellRect.top + cellRect.height / 2 - 19;
        const symbols = ["💲", "🗓️", "💰", "📊", "🏦"];

        calendarShell.classList.remove("active");
        void calendarShell.offsetWidth;
        calendarShell.classList.add("active");

        symbols.forEach((symbol, index) => {
            const icon = document.createElement("span");
            icon.className = "float-symbol";
            icon.dataset.role = "burst";
            icon.textContent = symbol;
            icon.style.left = `${startX}px`;
            icon.style.top = `${startY}px`;
            icon.style.setProperty("--delay", `${index * 0.06}s`);
            icon.style.setProperty("--drift-x", `${(index % 2 === 0 ? 1 : -1) * (42 + index * 12)}px`);
            icon.style.setProperty("--drift-y", `${-70 - index * 10}px`);
            calendarFloatLayer.appendChild(icon);
        });

        setTimeout(() => {
            calendarFloatLayer.querySelectorAll('[data-role="burst"]').forEach((node) => node.remove());
        }, 1400);
    }

    function renderCalendar(year, month) {
        const firstDay = new Date(year, month, 1);
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const startDay = firstDay.getDay();
        monthTitle.innerText = firstDay.toLocaleString("en-US", { month: "long", year: "numeric" });

        calendarGrid.innerHTML = "";

        for (let i = 0; i < startDay; i += 1) {
            const emptyCell = document.createElement("div");
            emptyCell.className = "calendar-day empty";
            calendarGrid.appendChild(emptyCell);
        }

        const monthTransactions = getMonthTransactions(year, month);
        const dayTotals = {};
        monthTransactions.forEach((item) => {
            const txDate = new Date(item.date);
            const day = txDate.getDate();
            dayTotals[day] = (dayTotals[day] || 0) + Number(item.amount || 0);
        });

        for (let day = 1; day <= daysInMonth; day += 1) {
            const cell = document.createElement("button");
            const date = new Date(year, month, day);
            const dayEntries = getDayTransactions(date);
            const dayNotes = getDayNotes(date);
            const hasExpenses = dayEntries.length > 0;
            const hasNotes = dayNotes.length > 0;
            const statusClass = hasExpenses && hasNotes ? "has-both" : hasNotes ? "has-notes" : hasExpenses ? "has-expenses" : "";
            const isSelected = sameDay(selectedDate, date);
            const isToday = sameDay(new Date(), date);
            const amount = dayTotals[day] || 0;
            const tooltipParts = [];
            if (hasExpenses) {
                tooltipParts.push(`Expenses: ${formatCurrency(amount)}`);
            }
            if (hasNotes) {
                tooltipParts.push(`${dayNotes.length} Note${dayNotes.length > 1 ? "s" : ""}`);
            }

            cell.className = "calendar-day";
            if (isSelected) {
                cell.classList.add("active");
            }
            if (isToday) {
                cell.classList.add("today");
            }
            if (statusClass) {
                cell.classList.add(statusClass);
            }
            if (hasExpenses || hasNotes) {
                cell.classList.add("has-meta");
            }
            cell.title = tooltipParts.length > 0 ? tooltipParts.join(" • ") : "Open to add a note";
            cell.innerHTML = `
                <div class="day-meta">
                    <span class="day-number">${day}</span>
                    <span class="status-dot ${statusClass || ""}" aria-hidden="true"></span>
                </div>
                ${hasNotes ? '<span class="day-note-badge">📝</span>' : ""}
                ${amount ? `<div class="day-amount">${formatCurrency(amount)}</div>` : ""}
            `;
            cell.addEventListener("click", () => {
                selectedDate = new Date(year, month, day);
                cell.classList.add("pulse");
                burstFloatingSymbols(cell);
                renderCalendar(year, month);
                renderSelectedDay();
                openNotesModal(selectedDate);
            });
            calendarGrid.appendChild(cell);
        }

        renderSelectedDay();
    }

    function renderSelectedDay() {
        const selectedItems = getDayTransactions(selectedDate);
        const noteItems = getDayNotes(selectedDate);
        const label = selectedDate.toLocaleDateString("en-US", {
            month: "long",
            day: "numeric",
            year: "numeric"
        });
        selectedDateLabel.innerText = `Selected day • ${label}`;

        if (selectedItems.length === 0 && noteItems.length === 0) {
            dayTransactions.innerHTML = "<div class='transaction-card'>No expenses or notes for this day yet.</div>";
            return;
        }

        let markup = "";
        if (selectedItems.length > 0) {
            markup += "<div class='transaction-card'><strong>Expenses</strong>";
            selectedItems.forEach((item) => {
                markup += `<div>${escapeHtml(item.merchant)} • ${formatCurrency(item.amount)}</div>`;
            });
            markup += "</div>";
        }

        if (noteItems.length > 0) {
            markup += "<div class='transaction-card'><strong>Notes</strong>";
            noteItems.forEach((item) => {
                markup += `<div>${escapeHtml(item.text)}</div>`;
            });
            markup += "</div>";
        }

        dayTransactions.innerHTML = markup;
    }

    function openNotesModal(date) {
        selectedDate = new Date(date);
        selectedDate.setHours(0, 0, 0, 0);
        activeNoteId = null;
        noteInput.value = "";
        const label = selectedDate.toLocaleDateString("en-US", {
            month: "long",
            day: "numeric",
            year: "numeric"
        });
        notesModalTitle.innerText = `${label}`;
        notesModalSubtitle.innerText = "Capture reminders and review the day's spending in one polished view.";
        renderNotesModal();
        notesModal.classList.add("is-open");
        notesModal.setAttribute("aria-hidden", "false");
        document.body.classList.add("modal-open");
    }

    function closeNotesModal() {
        notesModal.classList.remove("is-open");
        notesModal.setAttribute("aria-hidden", "true");
        document.body.classList.remove("modal-open");
        activeNoteId = null;
        noteInput.value = "";
    }

    function renderNotesModal() {
        const selectedItems = getDayTransactions(selectedDate);
        const dayNotes = getDayNotes(selectedDate);
        const label = selectedDate.toLocaleDateString("en-US", {
            month: "long",
            day: "numeric",
            year: "numeric"
        });

        notesModalTitle.innerText = `${label}`;
        if (selectedItems.length === 0) {
            notesExpensesList.innerHTML = "<div class='notes-empty'>No expenses logged on this day.</div>";
        } else {
            notesExpensesList.innerHTML = selectedItems.map((item) => `
                <div class="note-item">
                    <div>
                        <strong>${escapeHtml(item.merchant)}</strong>
                        <small>${formatCurrency(item.amount)} • ${escapeHtml(item.category)}</small>
                    </div>
                </div>
            `).join("");
        }

        if (dayNotes.length === 0) {
            notesList.innerHTML = "<div class='notes-empty'>No notes yet. Add one below.</div>";
            return;
        }

        notesList.innerHTML = dayNotes.map((item) => `
            <div class="note-item">
                <div>
                    <strong>${escapeHtml(item.text)}</strong>
                    <small>${new Date(item.updatedAt || item.createdAt || new Date()).toLocaleString("en-US", { hour: "numeric", minute: "2-digit" })}</small>
                </div>
                <div class="note-actions">
                    <button type="button" data-action="edit" data-id="${item.id}">Edit</button>
                    <button type="button" data-action="delete" data-id="${item.id}">Delete</button>
                </div>
            </div>
        `).join("");
    }

    function saveNote(text) {
        const trimmed = text.trim();
        if (!trimmed) {
            return false;
        }

        const monthKey = getMonthKey(selectedDate);
        if (!Array.isArray(notesByMonth[monthKey])) {
            notesByMonth[monthKey] = [];
        }

        const noteDateKey = formatNoteDateKey(selectedDate);
        if (activeNoteId) {
            const existing = notesByMonth[monthKey].find((item) => item.id === activeNoteId);
            if (existing) {
                existing.text = trimmed;
                existing.updatedAt = new Date().toISOString();
            }
        } else {
            notesByMonth[monthKey].push({
                id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
                date: noteDateKey,
                text: trimmed,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            });
        }

        saveNotes();
        activeNoteId = null;
        noteInput.value = "";
        renderNotesModal();
        renderCalendar(currentDate.getFullYear(), currentDate.getMonth());
        renderInsights(currentDate.getFullYear(), currentDate.getMonth());
        return true;
    }

    function deleteNote(id) {
        const monthKey = getMonthKey(selectedDate);
        const monthNotes = Array.isArray(notesByMonth[monthKey]) ? notesByMonth[monthKey] : [];
        notesByMonth[monthKey] = monthNotes.filter((item) => item.id !== id);
        saveNotes();
        renderNotesModal();
        renderCalendar(currentDate.getFullYear(), currentDate.getMonth());
        renderInsights(currentDate.getFullYear(), currentDate.getMonth());
    }

    prevMonthButton.addEventListener("click", () => {
        currentDate = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
        selectedDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
        renderCalendar(currentDate.getFullYear(), currentDate.getMonth());
    });

    nextMonthButton.addEventListener("click", () => {
        currentDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1);
        selectedDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
        renderCalendar(currentDate.getFullYear(), currentDate.getMonth());
    });

    if (logoutButton) {
        logoutButton.addEventListener("click", function () {
            localStorage.removeItem("expenseAuth");
            window.location.href = "login.html";
        });
    }

    notesModalBackdrop.addEventListener("click", closeNotesModal);
    notesModalClose.addEventListener("click", closeNotesModal);
    cancelNoteEditButton.addEventListener("click", () => {
        activeNoteId = null;
        noteInput.value = "";
    });
    saveNoteButton.addEventListener("click", () => {
        saveNote(noteInput.value);
    });
    notesList.addEventListener("click", (event) => {
        const button = event.target.closest("button[data-action]");
        if (!button) {
            return;
        }

        const { action, id } = button.dataset;
        if (action === "edit") {
            const monthKey = getMonthKey(selectedDate);
            const matchingNote = Array.isArray(notesByMonth[monthKey]) ? notesByMonth[monthKey].find((item) => item.id === id) : null;
            if (matchingNote) {
                activeNoteId = id;
                noteInput.value = matchingNote.text;
                noteInput.focus();
            }
        }

        if (action === "delete") {
            deleteNote(id);
        }
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && notesModal.classList.contains("is-open")) {
            closeNotesModal();
        }
    });

    createCalendarBackgroundIcons();
    loadData();
    loadNotes();
    renderInsights(currentDate.getFullYear(), currentDate.getMonth());
    renderCalendar(currentDate.getFullYear(), currentDate.getMonth());
});
