const $ = (id) => document.getElementById(id);

const state = {
    register: false,
    page: "overview",
    calendarDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
    selectedCalendarDate: localDateKey(),
    calendarStatusFilter: "All",
    courses: [],
    assignments: [],
    user: null,
    editingAssignmentId: null,
    assignmentFilter: null
};

const token = () => sessionStorage.getItem("studysync-token");

// Theme preference is shared by the sign-in, registration, and workspace views.
function applyTheme(theme) {
    const dark = theme === "dark";
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    const label = dark ? "Light mode" : "Dark mode";
    const symbol = dark ? "☀" : "☾";
    [$("auth-theme-toggle"), $("app-theme-toggle")].forEach((button) => {
        if (!button) return;
        button.innerHTML = `${symbol} <span>${label}</span>`;
        button.setAttribute("aria-label", `Switch to ${label.toLowerCase()}`);
        button.title = `Switch to ${label.toLowerCase()}`;
    });
}

function toggleTheme() {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    localStorage.setItem("studysync-theme", next);
    applyTheme(next);
}

applyTheme(localStorage.getItem("studysync-theme") || "light");
$("auth-theme-toggle").onclick = toggleTheme;
$("app-theme-toggle").onclick = toggleTheme;


async function apiRequest(url, options = {}) {
    const headers = {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(token() ? { Authorization: `Bearer ${token()}` } : {}),
        ...(options.headers || {})
    };

    const response = await fetch(url, { ...options, headers });
    const data = response.status === 204 ? {} : await response.json().catch(() => ({}));

    if (!response.ok) {
        if (response.status === 401) {
            sessionStorage.removeItem("studysync-token");
        }
        throw new Error(data.message || "Something went wrong. Please try again.");
    }
    return data;
}

function normalizeCourse(course) {
    return { id: course._id || course.id, name: course.name };
}

function normalizeAssignment(assignment) {
    const course = assignment.course && typeof assignment.course === "object"
        ? assignment.course
        : null;
    return {
        id: assignment._id || assignment.id,
        title: assignment.title,
        description: assignment.description || "",
        courseId: course ? (course._id || course.id) : assignment.course,
        courseName: course ? course.name : "",
        dueDate: assignment.dueDate ? String(assignment.dueDate).slice(0, 10) : "",
        priority: assignment.priority || "Medium",
        status: assignment.status || "Pending"
    };
}

async function loadWorkspace() {
    const [courseData, assignmentData] = await Promise.all([
        apiRequest("/api/courses"),
        apiRequest("/api/assignments")
    ]);
    state.courses = (courseData.courses || []).map(normalizeCourse);
    state.assignments = (assignmentData.assignments || []).map(normalizeAssignment);
    render();
}

function toast(message) {
    $("toast").textContent = message;
    $("toast").classList.add("show");
    window.clearTimeout(toast.timeout);
    toast.timeout = window.setTimeout(() => $("toast").classList.remove("show"), 2800);
}

function authMode(register) {
    state.register = register;
    $("auth-eyebrow").textContent = register ? "GET STARTED" : "WELCOME BACK";
    $("auth-title").textContent = register ? "Create your account" : "Sign in to StudySync";
    $("auth-subtitle").textContent = register
        ? "Set up your personal academic workspace."
        : "Your academic workspace is waiting for you.";
    $("name-wrap").classList.toggle("hide", !register);
    $("name").required = register;
    $("auth-submit").textContent = register ? "Create account →" : "Sign in →";
    $("switch-copy").textContent = register ? "Already have an account?" : "New to StudySync?";
    $("switch-auth").textContent = register ? "Sign in" : "Create an account";
    $("password").autocomplete = register ? "new-password" : "current-password";
}

$("switch-auth").onclick = () => authMode(!state.register);

$("auth-form").onsubmit = async (event) => {
    event.preventDefault();
    const email = $("email").value.trim().toLowerCase();
    const name = $("name").value.trim();
    const password = $("password").value;

    if (state.register && password.length < 8) {
        toast("Password must be at least 8 characters long.");
        return;
    }
    if (state.register && !name) {
        toast("Please enter your name.");
        return;
    }

    const submit = $("auth-submit");
    submit.disabled = true;
    submit.textContent = "Please wait...";

    try {
        const endpoint = state.register ? "/api/auth/register" : "/api/auth/login";
        const body = state.register ? { name, email, password } : { email, password };
        const data = await apiRequest(endpoint, {
            method: "POST",
            body: JSON.stringify(body)
        });

        if (state.register) {
            toast("Account created successfully! Please sign in.");
            $("auth-form").reset();
            $("email").value = email;
            authMode(false);
            return;
        }

        if (!data.token || !data.user) {
            throw new Error("Invalid login response from server.");
        }

        sessionStorage.setItem("studysync-token", data.token);
        state.user = data.user;
        $("auth-form").reset();
        await enterApp();
        toast(`Welcome back, ${data.user.name}!`);
    } catch (error) {
        console.error("Authentication error:", error);
        toast(error.message === "Failed to fetch"
            ? "Cannot connect to the server. Please try again."
            : error.message);
    } finally {
        submit.disabled = false;
        submit.textContent = state.register ? "Create account →" : "Sign in →";
    }
};

async function enterApp() {
    $("auth-view").classList.add("hide");
    $("app-view").classList.remove("hide");
    $("profile-name").textContent = state.user.name;
    $("profile-email").textContent = state.user.email;
    $("avatar").textContent = (state.user.name || "S")[0].toUpperCase();
    $("today-label").textContent = new Intl.DateTimeFormat("en-US", {
        weekday: "long", month: "long", day: "numeric"
    }).format(new Date()).toUpperCase();

    try {
        await loadWorkspace();
    } catch (error) {
        console.error("Workspace loading error:", error);
        toast(error.message);
    }
}

function signOut(message = "") {
    sessionStorage.removeItem("studysync-token");
    state.user = null;
    state.courses = [];
    state.assignments = [];
    $("app-view").classList.add("hide");
    $("auth-view").classList.remove("hide");
    $("auth-form").reset();
    authMode(false);
    if (message) toast(message);
}

$("logout").onclick = () => signOut();

function navigate(page) {
    state.page = page;
    ["overview", "assignments", "courses", "calendar"].forEach((name) => {
        $(name + "-page").classList.toggle("hide", name !== page);
    });
    document.querySelectorAll(".nav").forEach((button) => {
        button.classList.toggle("active", button.dataset.page === page);
    });
    const titles = {
        overview: "Good to see you.",
        assignments: "Your assignments",
        courses: "Your courses",
        calendar: "Assignment calendar"
    };
    $("page-title").textContent = titles[page] || titles.overview;
    $("quick-add").textContent = page === "courses" ? "＋ New course" : "＋ New assignment";
    if (page === "assignments") renderAssignmentPage();
    if (page === "calendar") renderCalendar();
}

document.querySelectorAll(".nav").forEach((button) => {
    button.onclick = () => navigate(button.dataset.page);
});
document.querySelectorAll("[data-go]").forEach((button) => {
    button.onclick = () => navigate(button.dataset.go);
});

function sortDue(a, b) {
    return (a.dueDate || "9999-12-31").localeCompare(b.dueDate || "9999-12-31");
}

function localDateKey(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function renderDashboardProgress() {
    const total = state.assignments.length;
    const completed = state.assignments.filter((item) => item.status === "Completed").length;
    const inProgress = state.assignments.filter((item) => item.status === "In Progress").length;
    const pending = state.assignments.filter((item) => item.status === "Pending").length;
    const percent = total ? Math.round((completed / total) * 100) : 0;

    $("completion-percent").textContent = `${percent}%`;
    $("completion-bar").style.width = `${percent}%`;
    $("completion-progress").setAttribute("aria-valuenow", String(percent));
    $("completion-summary").textContent = total
        ? `${completed} of ${total} assignments completed. Keep making progress!`
        : "No assignments yet. Add your first task to get started.";
    $("progress-completed").textContent = completed;
    $("progress-in-progress").textContent = inProgress;
    $("progress-pending").textContent = pending;
}

function renderOverdueAssignments(items) {
    $("overdue-count").textContent = items.length;
    if (!items.length) {
        $("overdue-list").innerHTML = "<p class=\"empty\">You're all caught up. No overdue assignments.</p>";
        return;
    }

    $("overdue-list").innerHTML = items.slice().sort(sortDue).slice(0, 4).map((assignment) => {
        const courseName = assignment.courseName ||
            (state.courses.find((course) => course.id === assignment.courseId) || {}).name ||
            "Course";
        return `
            <article class="overdue-item">
                <div class="overdue-marker" aria-hidden="true">!</div>
                <div class="overdue-info">
                    <strong>${esc(assignment.title)}</strong>
                    <small>${esc(courseName)} · Due ${formatDate(assignment.dueDate)}</small>
                </div>
                <button class="link" type="button" data-overdue-edit="${esc(assignment.id)}">Review</button>
            </article>
        `;
    }).join("");

    $("overdue-list").querySelectorAll("[data-overdue-edit]").forEach((button) => {
        button.onclick = () => {
            const assignment = state.assignments.find((item) => item.id === button.dataset.overdueEdit);
            if (assignment) openDialog("assignment", assignment);
        };
    });
}

function renderCourseWorkload() {
    const container = $("course-workload");
    if (!state.courses.length) {
        container.innerHTML = '<p class="empty">Add a course to see its assignment workload.</p>';
        return;
    }

    container.innerHTML = state.courses.map((course) => {
        const assignments = state.assignments.filter((item) => item.courseId === course.id);
        const completed = assignments.filter((item) => item.status === "Completed").length;
        const total = assignments.length;
        const percent = total ? Math.round((completed / total) * 100) : 0;
        const active = total - completed;

        return `
            <article class="workload-row">
                <div class="workload-heading">
                    <button type="button" class="workload-course-link" data-workload-course="${esc(course.id)}">${esc(course.name)}</button>
                    <span>${total} ${total === 1 ? "assignment" : "assignments"}</span>
                </div>
                <div class="workload-track" role="progressbar"
                     aria-label="${esc(course.name)} completion"
                     aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}">
                    <div class="workload-fill" style="width:${percent}%"></div>
                </div>
                <div class="workload-footer">
                    <span>${completed} completed</span>
                    <span>${active} remaining</span>
                </div>
            </article>
        `;
    }).join("");
    container.querySelectorAll("[data-workload-course]").forEach((button) => {
        button.addEventListener("click", () => {
            const course = state.courses.find((item) => item.id === button.dataset.workloadCourse);
            if (!course) return;
            setAssignmentFilter({ type: "course", courseId: course.id, label: `Showing assignments for ${course.name}` });
        });
    });
}

function daysUntilDue(dateKey) {
    const today = parseLocalDate(localDateKey());
    const due = parseLocalDate(dateKey);
    return Math.round((due - today) / 86400000);
}

function deadlineRelativeLabel(dateKey) {
    const days = daysUntilDue(dateKey);
    if (days < 0) return `${Math.abs(days)} ${Math.abs(days) === 1 ? "day" : "days"} overdue`;
    if (days === 0) return "Due today";
    if (days === 1) return "Due tomorrow";
    return `In ${days} days`;
}

function renderCalendarDeadlines() {
    const today = localDateKey();
    const overdue = state.assignments
        .filter((item) => item.status !== "Completed" && item.dueDate && item.dueDate < today)
        .sort(sortDue);
    const upcoming = state.assignments
        .filter((item) => item.status !== "Completed" && item.dueDate && item.dueDate >= today)
        .sort(sortDue)
        .slice(0, 5);

    $("calendar-deadline-count").textContent = String(overdue.length + upcoming.length);

    const overdueContainer = $("calendar-overdue-deadlines");
    overdueContainer.innerHTML = overdue.length
        ? `<div class="deadline-group-label overdue-label">OVERDUE · ${overdue.length}</div>` +
          overdue.slice(0, 3).map((item) => deadlineItemMarkup(item, true)).join("")
        : "";

    const upcomingContainer = $("calendar-upcoming-deadlines");
    upcomingContainer.innerHTML = upcoming.length
        ? `<div class="deadline-group-label">NEXT UP</div>` +
          upcoming.map((item) => deadlineItemMarkup(item, false)).join("")
        : '<p class="empty">No upcoming deadlines. You\'re all caught up!</p>';

    document.querySelectorAll("[data-deadline-details]").forEach((button) => {
        button.onclick = () => showAssignmentDetails(button.dataset.deadlineDetails);
    });
    document.querySelectorAll("[data-deadline-edit]").forEach((button) => {
        button.onclick = () => {
            const assignment = state.assignments.find((item) => item.id === button.dataset.deadlineEdit);
            if (assignment) openDialog("assignment", assignment);
        };
    });
}

function deadlineItemMarkup(item, isOverdue) {
    const courseName = item.courseName ||
        (state.courses.find((course) => course.id === item.courseId) || {}).name ||
        "Course";
    return `
        <article class="deadline-item ${isOverdue ? "is-overdue" : ""}">
            <div class="deadline-item-main">
                <strong>${esc(item.title)}</strong>
                <small>${esc(courseName)}</small>
                <span class="deadline-date">${formatDate(item.dueDate)} · ${deadlineRelativeLabel(item.dueDate)}</span>
                <div class="deadline-tags">
                    <span class="deadline-status ${calendarStatusClass(item.status)}">${esc(item.status)}</span>
                    <span class="deadline-priority">${esc(item.priority || "Medium")} priority</span>
                </div>
            </div>
            <div class="deadline-actions">
                <button type="button" class="link" data-deadline-details="${esc(item.id)}">Details</button>
                <button type="button" class="link" data-deadline-edit="${esc(item.id)}">Edit</button>
            </div>
        </article>
    `;
}

function setAssignmentFilter(filter) {
    state.assignmentFilter = filter;
    navigate("assignments");
}

function renderAssignmentPage() {
    const filter = state.assignmentFilter;
    const bar = $("assignment-filter-bar");
    const label = $("assignment-filter-label");
    if (filter) { bar.classList.remove("hide"); label.textContent = filter.label || "Filtered assignments"; }
    else { bar.classList.add("hide"); }
    let items = state.assignments.slice();
    if (filter?.type === "due") {
        const today = localDateKey(); const end = new Date(); end.setDate(end.getDate() + 7); const endKey = localDateKey(end);
        items = items.filter((item) => item.status !== "Completed" && item.dueDate && item.dueDate >= today && item.dueDate <= endKey);
    } else if (filter?.type === "completed") { items = items.filter((item) => item.status === "Completed"); }
    else if (filter?.type === "course") { items = items.filter((item) => item.courseId === filter.courseId); }
    renderAssignments("all-assignments", items.slice().sort(sortDue));
}

document.querySelectorAll("[data-stat-filter]").forEach((card) => {
    const activate = () => {
        const type = card.dataset.statFilter;
        if (type === "courses") { navigate("courses"); return; }
        const labels = { all: "Showing all assignments", due: "Showing assignments due in the next 7 days", completed: "Showing completed assignments" };
        setAssignmentFilter({ type, label: labels[type] });
    };
    card.addEventListener("click", activate);
    card.addEventListener("keydown", (event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); activate(); } });
});

$("clear-assignment-filter").addEventListener("click", () => { state.assignmentFilter = null; renderAssignmentPage(); });

function render() {
    const today = localDateKey();
    const now = new Date();
    const nextWeek = new Date(now);
    nextWeek.setDate(nextWeek.getDate() + 7);
    const nextWeekKey = localDateKey(nextWeek);

    const dueSoon = state.assignments.filter((assignment) =>
        assignment.status !== "Completed" &&
        assignment.dueDate &&
        assignment.dueDate >= today &&
        assignment.dueDate <= nextWeekKey
    );

    const overdue = state.assignments.filter((assignment) =>
        assignment.status !== "Completed" &&
        assignment.dueDate &&
        assignment.dueDate < today
    );

    $("stat-total").textContent = state.assignments.length;
    $("stat-due").textContent = dueSoon.length;
    $("stat-completed").textContent =
        state.assignments.filter((assignment) => assignment.status === "Completed").length;
    $("stat-courses").textContent = state.courses.length;

    renderDashboardProgress();
    renderOverdueAssignments(overdue);
    renderCourseWorkload();
    renderCalendarDeadlines();

    const upcoming = state.assignments.filter((assignment) =>
        assignment.status !== "Completed" &&
        (!assignment.dueDate || assignment.dueDate >= today)
    );
    renderAssignments("upcoming-list", upcoming.slice().sort(sortDue).slice(0, 5));
    renderAssignments("all-assignments", state.assignments.slice().sort(sortDue));

    $("course-list").innerHTML = state.courses.length
        ? state.courses.map((course) => {
            const assignmentCount = state.assignments.filter((a) => a.courseId === course.id).length;
            return `
                <article class="course">
                    <strong>${esc(course.name)}</strong>
                    <small>${assignmentCount} assignment${assignmentCount === 1 ? "" : "s"}</small>
                    <button class="link danger-link course-delete" type="button"
                        data-course-delete="${esc(course.id)}" aria-label="Delete ${esc(course.name)} course">
                        Delete course
                    </button>
                </article>
            `;
        }).join("")
        : `<div class="empty-state">
            <strong>No courses yet</strong>
            <p>Add your first course to organize assignments by class.</p>
            <button class="primary" type="button" data-empty-add-course>Add your first course</button>
          </div>`;

    document.querySelectorAll("[data-course-delete]").forEach((button) => {
        button.onclick = async () => {
            const course = state.courses.find((item) => item.id === button.dataset.courseDelete);
            if (!course) return;
            const assignmentCount = state.assignments.filter((item) => item.courseId === course.id).length;
            if (assignmentCount > 0) {
                toast(`Cannot delete this course yet. It still has ${assignmentCount} assignment${assignmentCount === 1 ? "" : "s"}. Delete or move them first.`);
                return;
            }
            if (!window.confirm(`Delete \"${course.name}\"? This action cannot be undone.`)) return;
            try {
                await apiRequest(`/api/courses/${course.id}`, { method: "DELETE" });
                state.courses = state.courses.filter((item) => item.id !== course.id);
                render();
                toast("Course deleted successfully.");
            } catch (error) {
                toast(error.message);
            }
        };
    });
    const emptyAddCourse = document.querySelector("[data-empty-add-course]");
    if (emptyAddCourse) emptyAddCourse.onclick = () => openDialog("course");

    if (state.page === "calendar") renderCalendar();
    if (state.page === "assignments") renderAssignmentPage();
}

function dateKeyFromParts(year, monthIndex, day) {
    return `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function parseLocalDate(dateKey) {
    const [year, month, day] = dateKey.split("-").map(Number);
    return new Date(year, month - 1, day);
}

function calendarAssignmentsForFilter(items) {
    return state.calendarStatusFilter === "All"
        ? items
        : items.filter((item) => item.status === state.calendarStatusFilter);
}

function updateCalendarFilterButtons() {
    document.querySelectorAll("[data-calendar-filter]").forEach((button) => {
        const active = button.dataset.calendarFilter === state.calendarStatusFilter;
        button.classList.toggle("active", active);
        button.setAttribute("aria-pressed", String(active));
    });
}

document.querySelectorAll("[data-calendar-filter]").forEach((button) => {
    button.addEventListener("click", () => {
        state.calendarStatusFilter = button.dataset.calendarFilter;
        updateCalendarFilterButtons();
        renderCalendar();
    });
});

function renderCalendar() {
    updateCalendarFilterButtons();
    const year = state.calendarDate.getFullYear();
    const month = state.calendarDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const mondayOffset = (firstDay.getDay() + 6) % 7;
    const cellCount = Math.ceil((mondayOffset + daysInMonth) / 7) * 7;
    const todayKey = localDateKey();

    $("calendar-month-label").textContent = state.calendarDate.toLocaleDateString("en-US", {
        month: "long", year: "numeric"
    });

    const dueAssignments = state.assignments.filter((item) => item.dueDate);
    const cells = [];
    for (let index = 0; index < cellCount; index += 1) {
        const dayNumber = index - mondayOffset + 1;
        const inMonth = dayNumber >= 1 && dayNumber <= daysInMonth;
        const dateKey = inMonth ? dateKeyFromParts(year, month, dayNumber) : "";
        const dayItems = inMonth
            ? calendarAssignmentsForFilter(dueAssignments.filter((item) => item.dueDate === dateKey))
                .sort((a, b) => a.title.localeCompare(b.title))
            : [];
        const classes = ["calendar-day"];
        if (!inMonth) classes.push("outside-month");
        if (dateKey === todayKey) classes.push("is-today");
        if (dateKey === state.selectedCalendarDate) classes.push("is-selected");
        const eventMarkup = dayItems.slice(0, 2).map((item) =>
            `<span class="calendar-event ${calendarStatusClass(item.status)}" title="View ${esc(item.title)}" data-calendar-detail="${esc(item.id)}" role="button" tabindex="0" aria-label="View details for ${esc(item.title)}">${esc(item.title)}</span>`
        ).join("");
        const moreMarkup = dayItems.length > 2
            ? `<span class="calendar-more">+${dayItems.length - 2} more</span>` : "";
        cells.push(`
            <button type="button" class="${classes.join(" ")}" data-calendar-date="${dateKey}" ${inMonth ? "" : "disabled"} aria-label="${inMonth ? `${dateKey}, ${dayItems.length} assignments` : "Outside current month"}">
                <span class="calendar-day-number">${inMonth ? dayNumber : ""}</span>
                <span class="calendar-events">${eventMarkup}${moreMarkup}</span>
                ${dayItems.length ? `<span class="calendar-day-count">${dayItems.length}</span>` : ""}
            </button>
        `);
    }
    $("calendar-grid").innerHTML = cells.join("");
    $("calendar-grid").querySelectorAll("[data-calendar-date]").forEach((button) => {
        button.onclick = () => {
            state.selectedCalendarDate = button.dataset.calendarDate;
            renderCalendar();
        };
    });
    $("calendar-grid").querySelectorAll("[data-calendar-detail]").forEach((event) => {
        event.onclick = (clickEvent) => {
            clickEvent.stopPropagation();
            showAssignmentDetails(event.dataset.calendarDetail);
        };
        event.onkeydown = (keyEvent) => {
            if (keyEvent.key === "Enter" || keyEvent.key === " ") {
                keyEvent.preventDefault();
                keyEvent.stopPropagation();
                showAssignmentDetails(event.dataset.calendarDetail);
            }
        };
    });
    renderSelectedCalendarDay();
}

function calendarStatusClass(status) {
    if (status === "Completed") return "event-completed";
    if (status === "In Progress") return "event-in-progress";
    return "event-pending";
}

function renderSelectedCalendarDay() {
    const selectedDate = state.selectedCalendarDate;
    const selected = parseLocalDate(selectedDate);
    $("selected-date-label").textContent = selected.toLocaleDateString("en-US", {
        weekday: "long", month: "long", day: "numeric", year: "numeric"
    });
    const allSelectedItems = state.assignments.filter((item) => item.dueDate === selectedDate);
    const items = calendarAssignmentsForFilter(allSelectedItems)
        .sort((a, b) => a.title.localeCompare(b.title));
    const container = $("selected-day-assignments");
    if (!items.length) {
        const message = allSelectedItems.length && state.calendarStatusFilter !== "All"
            ? `No ${state.calendarStatusFilter.toLowerCase()} assignments on this date.`
            : "No assignments due on this date.";
        container.innerHTML = `<p class="empty">${esc(message)}</p>`;
        return;
    }
    container.innerHTML = items.map((item) => {
        const courseName = item.courseName ||
            (state.courses.find((course) => course.id === item.courseId) || {}).name || "Course";
        return `
            <article class="calendar-detail-item">
                <div class="calendar-detail-status ${calendarStatusClass(item.status)}" aria-hidden="true"></div>
                <div class="calendar-detail-info">
                    <strong>${esc(item.title)}</strong>
                    <small>${esc(courseName)} · ${esc(item.status)} · ${esc(item.priority)} priority</small>
                    ${item.description ? `<p>${esc(item.description)}</p>` : ""}
                </div>
                <div class="calendar-detail-actions">
                    <button type="button" class="link" data-calendar-view="${esc(item.id)}">Details</button>
                    <button type="button" class="link" data-calendar-edit="${esc(item.id)}">Edit</button>
                </div>
            </article>
        `;
    }).join("");
    container.querySelectorAll("[data-calendar-view]").forEach((button) => {
        button.onclick = () => showAssignmentDetails(button.dataset.calendarView);
    });
    container.querySelectorAll("[data-calendar-edit]").forEach((button) => {
        button.onclick = () => {
            const assignment = state.assignments.find((item) => item.id === button.dataset.calendarEdit);
            if (assignment) openDialog("assignment", assignment);
        };
    });
}

const assignmentDetailDialog = $("assignment-detail-dialog");
let detailAssignmentId = null;

function showAssignmentDetails(assignmentId) {
    const assignment = state.assignments.find((item) => item.id === assignmentId);
    if (!assignment) {
        toast("This assignment could not be found. Refresh and try again.");
        return;
    }

    detailAssignmentId = assignment.id;
    const courseName = assignment.courseName ||
        (state.courses.find((course) => course.id === assignment.courseId) || {}).name ||
        "Course";

    $("detail-title").textContent = assignment.title;
    $("detail-course").textContent = courseName;
    $("detail-due").textContent = assignment.dueDate ? formatDate(assignment.dueDate) : "No due date";
    $("detail-priority").textContent = assignment.priority || "Medium";
    $("detail-status").textContent = assignment.status || "Pending";
    $("detail-description").textContent = assignment.description || "No description provided.";
    assignmentDetailDialog.showModal();
}

function closeAssignmentDetails() {
    if (assignmentDetailDialog.open) assignmentDetailDialog.close();
}

$("close-detail-dialog").onclick = closeAssignmentDetails;
$("close-detail-secondary").onclick = closeAssignmentDetails;
$("detail-edit").onclick = () => {
    const assignment = state.assignments.find((item) => item.id === detailAssignmentId);
    closeAssignmentDetails();
    if (assignment) openDialog("assignment", assignment);
};

function changeCalendarMonth(offset) {
    state.calendarDate = new Date(state.calendarDate.getFullYear(), state.calendarDate.getMonth() + offset, 1);
    const selected = parseLocalDate(state.selectedCalendarDate);
    if (selected.getFullYear() !== state.calendarDate.getFullYear() ||
        selected.getMonth() !== state.calendarDate.getMonth()) {
        state.selectedCalendarDate = dateKeyFromParts(
            state.calendarDate.getFullYear(), state.calendarDate.getMonth(), 1
        );
    }
    renderCalendar();
}
$("calendar-prev").onclick = () => changeCalendarMonth(-1);
$("calendar-next").onclick = () => changeCalendarMonth(1);
$("calendar-today").onclick = () => {
    const today = new Date();
    state.calendarDate = new Date(today.getFullYear(), today.getMonth(), 1);
    state.selectedCalendarDate = localDateKey(today);
    renderCalendar();
};
$("calendar-add").onclick = () => {
    const dateInput = $("assignment-due");
    openDialog("assignment");
    if (!dialog.open) return;
    dateInput.value = state.selectedCalendarDate;
};

function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, (character) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
}

function formatDate(date) {
    if (!date) return "No due date";
    return new Date(`${date}T00:00:00`).toLocaleDateString("en-US", {
        month: "short", day: "numeric", year: "numeric"
    });
}

function renderAssignments(target, items) {
    const element = $(target);
    if (!items.length) {
        const message = state.courses.length
            ? "Nothing here yet. Add your first assignment to get started."
            : "Add a course first, then you can create assignments for it.";
        const action = state.courses.length
            ? '<button class="primary" type="button" data-empty-add-assignment>Add assignment</button>'
            : '<button class="secondary" type="button" data-empty-add-course>Go to courses</button>';
        element.innerHTML = `<div class="empty-state"><strong>You're all caught up</strong><p>${esc(message)}</p>${action}</div>`;
        const addAssignment = element.querySelector("[data-empty-add-assignment]");
        if (addAssignment) addAssignment.onclick = () => openDialog("assignment");
        const addCourse = element.querySelector("[data-empty-add-course]");
        if (addCourse) addCourse.onclick = () => navigate("courses");
        return;
    }

    const today = new Date().toISOString().slice(0, 10);
    element.innerHTML = items.map((assignment) => {
        const overdue = assignment.status !== "Completed" &&
            assignment.dueDate && assignment.dueDate < today;
        const courseName = assignment.courseName ||
            (state.courses.find((course) => course.id === assignment.courseId) || {}).name ||
            "Course";
        return `
            <article class="assignment ${overdue ? "overdue" : ""}">
                <div class="assignment-info">
                    <strong>${esc(assignment.title)}</strong>
                    <small>${esc(courseName)} · ${assignment.dueDate ? `Due ${formatDate(assignment.dueDate)}` : "No due date"}${overdue ? " · OVERDUE" : ""}</small>
                    ${assignment.description ? `<span class="assignment-description">${esc(assignment.description)}</span>` : ""}
                </div>
                <div class="assignment-tools">
                    <span class="priority ${esc(assignment.priority)}">${esc(assignment.priority)}</span>
                    <select class="status-select" data-status="${esc(assignment.id)}" aria-label="Assignment status">
                        ${["Pending", "In Progress", "Completed"].map((status) =>
                            `<option ${assignment.status === status ? "selected" : ""}>${status}</option>`
                        ).join("")}
                    </select>
                    <div class="assignment-actions">
                        <button class="link" type="button" data-edit="${esc(assignment.id)}">Edit</button>
                        <button class="link danger-link" type="button" data-delete="${esc(assignment.id)}" aria-label="Delete ${esc(assignment.title)}">Delete</button>
                    </div>
                </div>
            </article>
        `;
    }).join("");

    element.querySelectorAll("[data-status]").forEach((select) => {
        select.onchange = async () => {
            const assignment = state.assignments.find((item) => item.id === select.dataset.status);
            if (!assignment) return;
            try {
                await updateAssignment(assignment.id, {
                    title: assignment.title,
                    description: assignment.description,
                    courseId: assignment.courseId,
                    dueDate: assignment.dueDate,
                    priority: assignment.priority,
                    status: select.value
                });
                toast("Assignment status updated.");
            } catch (error) {
                toast(error.message);
                render();
            }
        };
    });

    element.querySelectorAll("[data-edit]").forEach((button) => {
        button.onclick = () => {
            const assignment = state.assignments.find((item) => item.id === button.dataset.edit);
            if (assignment) openDialog("assignment", assignment);
        };
    });

    element.querySelectorAll("[data-delete]").forEach((button) => {
        button.onclick = async () => {
            if (!window.confirm("Delete this assignment? This action cannot be undone.")) return;
            try {
                await apiRequest(`/api/assignments/${button.dataset.delete}`, { method: "DELETE" });
                state.assignments = state.assignments.filter((item) => item.id !== button.dataset.delete);
                render();
                toast("Assignment deleted.");
            } catch (error) {
                toast(error.message);
            }
        };
    });
}

const dialog = $("item-dialog");

function openDialog(type, assignment = null) {
    if (type === "assignment" && !state.courses.length) {
        toast("Add a course before creating an assignment.");
        navigate("courses");
        return;
    }

    state.editingAssignmentId = assignment ? assignment.id : null;
    $("item-form").dataset.type = type;
    $("assignment-fields").classList.toggle("hide", type !== "assignment");
    $("course-fields").classList.toggle("hide", type !== "course");

    // Only validate fields that belong to the currently active form type.
    // Hidden required assignment fields otherwise block course submissions.
    $("assignment-title").required = type === "assignment";
    $("assignment-course").required = type === "assignment";
    $("course-name").required = type === "course";
    $("modal-title").textContent = type === "course"
        ? "Add course"
        : assignment ? "Edit assignment" : "Add assignment";
    $("modal-eyebrow").textContent = type === "course" ? "YOUR CLASSES" : "YOUR TASKS";

    $("assignment-course").innerHTML =
        '<option value="">Choose a course</option>' +
        state.courses.map((course) =>
            `<option value="${esc(course.id)}">${esc(course.name)}</option>`
        ).join("");

    $("item-form").reset();
    if (assignment) {
        $("assignment-title").value = assignment.title;
        $("assignment-description").value = assignment.description;
        $("assignment-course").value = assignment.courseId;
        $("assignment-due").value = assignment.dueDate;
        $("assignment-priority").value = assignment.priority;
        $("assignment-status").value = assignment.status;
    } else {
        $("assignment-status").value = "Pending";
    }
    dialog.showModal();
}

$("quick-add").onclick = () => openDialog(state.page === "courses" ? "course" : "assignment");
document.querySelectorAll("[data-add]").forEach((button) => {
    button.onclick = () => openDialog(button.dataset.add);
});
$("close-modal").onclick = () => dialog.close();
$("cancel-modal").onclick = () => dialog.close();

async function updateAssignment(id, payload) {
    const data = await apiRequest(`/api/assignments/${id}`, {
        method: "PUT",
        body: JSON.stringify(payload)
    });
    const updated = normalizeAssignment(data.assignment);
    state.assignments = state.assignments.map((item) => item.id === id ? updated : item);
    render();
}

$("item-form").onsubmit = async (event) => {
    event.preventDefault();
    const type = event.currentTarget.dataset.type;
    const submit = event.currentTarget.querySelector('button.primary');
    submit.disabled = true;

    try {
        if (type === "course") {
            const name = $("course-name").value.trim();
            if (!name) throw new Error("Course name cannot be empty.");
            await apiRequest("/api/courses", {
                method: "POST",
                body: JSON.stringify({ name })
            });
            const data = await apiRequest("/api/courses");
            state.courses = (data.courses || []).map(normalizeCourse);
            toast("Course created successfully.");
        } else {
            const payload = {
                title: $("assignment-title").value.trim(),
                description: $("assignment-description").value.trim(),
                courseId: $("assignment-course").value,
                dueDate: $("assignment-due").value || null,
                priority: $("assignment-priority").value,
                status: $("assignment-status").value
            };
            if (!payload.title) throw new Error("Assignment title is required.");
            if (!payload.courseId) throw new Error("Please select a course.");

            if (state.editingAssignmentId) {
                await updateAssignment(state.editingAssignmentId, payload);
                toast("Assignment updated successfully.");
            } else {
                const data = await apiRequest("/api/assignments", {
                    method: "POST",
                    body: JSON.stringify(payload)
                });
                state.assignments.push(normalizeAssignment(data.assignment));
                toast("Assignment created successfully.");
            }
        }

        dialog.close();
        render();
    } catch (error) {
        console.error("Save item error:", error);
        toast(error.message);
    } finally {
        submit.disabled = false;
    }
};

// Restore a session when the browser tab is refreshed.
async function restoreSession() {
    const savedToken = token();
    if (!savedToken) return;

    try {
        const data = await apiRequest("/api/auth/me");
        state.user = data.user;
        await enterApp();
    } catch (error) {
        console.warn("Could not restore session:", error.message);
        signOut("Your session has expired. Please sign in again.");
    }
}

authMode(false);
restoreSession();
