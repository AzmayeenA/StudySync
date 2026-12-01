
const $ = (id) => document.getElementById(id);

// ==========================================
// APPLICATION STATE
// ==========================================

const state = {
    register: false,
    page: "overview",
    courses: [],
    assignments: [],
    user: null
};


// ==========================================
// LOCAL DATA STORAGE
// Courses and assignments are still demo data.
// Authentication uses the backend API.
// ==========================================

const read = () => {
    try {
        const data = JSON.parse(
            localStorage.getItem("studysync-demo") || "{}"
        );

        state.courses = data.courses || [];
        state.assignments = data.assignments || [];
        state.user = null;

    } catch (error) {
        state.courses = [];
        state.assignments = [];
        state.user = null;
    }
};

const save = () => {
    localStorage.setItem(
        "studysync-demo",
        JSON.stringify({
            courses: state.courses,
            assignments: state.assignments
        })
    );
};


// ==========================================
// TOAST NOTIFICATIONS
// ==========================================

function toast(message) {
    $("toast").textContent = message;
    $("toast").classList.add("show");

    setTimeout(() => {
        $("toast").classList.remove("show");
    }, 2600);
}


// ==========================================
// AUTHENTICATION MODE
// ==========================================

function authMode(register) {
    state.register = register;

    $("auth-eyebrow").textContent =
        register ? "GET STARTED" : "WELCOME BACK";

    $("auth-title").textContent =
        register
            ? "Create your account"
            : "Sign in to StudySync";

    $("auth-subtitle").textContent =
        register
            ? "Set up your personal academic workspace."
            : "Your academic workspace is waiting for you.";

    $("name-wrap").classList.toggle("hide", !register);

    $("name").required = register;

    $("auth-submit").textContent =
        register ? "Create account →" : "Sign in →";

    $("switch-copy").textContent =
        register
            ? "Already have an account?"
            : "New to StudySync?";

    $("switch-auth").textContent =
        register ? "Sign in" : "Create an account";

    $("password").autocomplete =
        register ? "new-password" : "current-password";
}

$("switch-auth").onclick = () => {
    authMode(!state.register);
};


// ==========================================
// REGISTER AND LOGIN API
// ==========================================

$("auth-form").onsubmit = async (e) => {
    e.preventDefault();

    const email = $("email").value.trim().toLowerCase();
    const name = $("name").value.trim();
    const password = $("password").value;

    // Password length is required only during registration.
    if (state.register && password.length < 8) {
        toast("Password must be at least 8 characters long.");
        return;
    }

    if (state.register && !name) {
        toast("Please enter your name.");
        return;
    }

    try {
        $("auth-submit").disabled = true;
        $("auth-submit").textContent = "Please wait...";

        // Select the correct API endpoint.
        const endpoint = state.register
            ? "/api/auth/register"
            : "/api/auth/login";

        // Prepare request data.
        const requestBody = state.register
            ? { name, email, password }
            : { email, password };

        // Send request to Express backend.
        const response = await fetch(endpoint, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(requestBody)
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.message || "Authentication failed."
            );
        }

        // ==================================
        // SUCCESSFUL REGISTRATION
        // ==================================

        if (state.register) {
            toast(
                "Account created successfully! Please sign in."
            );

            $("auth-form").reset();

            // Keep email for login.
            $("email").value = email;

            authMode(false);
        }

        // ==================================
        // SUCCESSFUL LOGIN
        // ==================================

        else {
            if (!data.token || !data.user) {
                throw new Error(
                    "Invalid login response from server."
                );
            }

            // Store JWT for current browser session.
            sessionStorage.setItem(
                "studysync-token",
                data.token
            );

            // Store authenticated user information.
            state.user = data.user;

            $("auth-form").reset();

            // Open dashboard.
            enterApp();

            toast("Welcome back, " + data.user.name + "!");
        }

    } catch (error) {
        console.error("Authentication error:", error);

        toast(
            error.message === "Failed to fetch"
                ? "Cannot connect to the server. Please try again."
                : error.message
        );

    } finally {
        $("auth-submit").disabled = false;

        $("auth-submit").textContent =
            state.register
                ? "Create account →"
                : "Sign in →";
    }
};


// ==========================================
// ENTER DASHBOARD
// ==========================================

function enterApp() {
    $("auth-view").classList.add("hide");
    $("app-view").classList.remove("hide");

    $("profile-name").textContent = state.user.name;
    $("profile-email").textContent = state.user.email;

    $("avatar").textContent =
        (state.user.name || "S")[0].toUpperCase();

    $("today-label").textContent =
        new Intl.DateTimeFormat("en-US", {
            weekday: "long",
            month: "long",
            day: "numeric"
        }).format(new Date()).toUpperCase();

    render();
}


// ==========================================
// LOGOUT
// ==========================================

$("logout").onclick = () => {
    // Remove JWT.
    sessionStorage.removeItem("studysync-token");

    // Clear user information.
    state.user = null;

    // Return to login screen.
    $("app-view").classList.add("hide");
    $("auth-view").classList.remove("hide");

    $("auth-form").reset();

    authMode(false);
};


// ==========================================
// PAGE NAVIGATION
// ==========================================

function navigate(page) {
    state.page = page;

    ["overview", "assignments", "courses"].forEach((p) => {
        $(p + "-page").classList.toggle(
            "hide",
            p !== page
        );
    });

    document.querySelectorAll(".nav").forEach((button) => {
        button.classList.toggle(
            "active",
            button.dataset.page === page
        );
    });

    $("page-title").textContent =
        page === "overview"
            ? "Good to see you."
            : page === "assignments"
                ? "Your assignments"
                : "Your courses";

    $("quick-add").textContent =
        page === "courses"
            ? "＋ New course"
            : "＋ New assignment";
}

document.querySelectorAll(".nav").forEach((button) => {
    button.onclick = () => {
        navigate(button.dataset.page);
    };
});

document.querySelectorAll("[data-go]").forEach((button) => {
    button.onclick = () => {
        navigate(button.dataset.go);
    };
});


// ==========================================
// DASHBOARD RENDERING
// ==========================================

function render() {
    const now = new Date();

    const due = state.assignments.filter((assignment) => {
        return (
            !assignment.done &&
            assignment.due &&
            new Date(assignment.due + "T23:59:59") >= now &&
            new Date(assignment.due + "T00:00:00") <=
                new Date(now.getTime() + 7 * 86400000)
        );
    });

    $("stat-total").textContent =
        state.assignments.length;

    $("stat-due").textContent = due.length;

    $("stat-completed").textContent =
        state.assignments.filter(
            (assignment) => assignment.done
        ).length;

    $("stat-courses").textContent =
        state.courses.length;

    renderAssignments(
        "upcoming-list",
        state.assignments
            .filter((assignment) => !assignment.done)
            .sort(sortDue)
            .slice(0, 5)
    );

    renderAssignments(
        "all-assignments",
        state.assignments.slice().sort(sortDue)
    );

    $("course-list").innerHTML = state.courses.length
        ? state.courses.map((course) => `
            <article class="course">
                <strong>${esc(course.name)}</strong>
                <small>
                    ${state.assignments.filter(
                        (assignment) =>
                            assignment.courseId === course.id
                    ).length} assignments
                </small>
            </article>
        `).join("")
        : '<p class="empty">No courses yet. Add your first course to get started.</p>';
}


// ==========================================
// ASSIGNMENT SORTING
// ==========================================

function sortDue(a, b) {
    return (a.due || "9999").localeCompare(
        b.due || "9999"
    );
}


// ==========================================
// RENDER ASSIGNMENTS
// ==========================================

function renderAssignments(target, items) {
    const element = $(target);

    if (!items.length) {
        element.innerHTML =
            '<p class="empty">Nothing here yet. Add an assignment to get started.</p>';

        return;
    }

    element.innerHTML = items.map((assignment) => `
        <div class="assignment">

            <button
                class="check ${assignment.done ? "done" : ""}"
                data-check="${esc(assignment.id)}"
                aria-label="Toggle completion"
            >
                ${assignment.done ? "✓" : ""}
            </button>

            <div class="assignment-info">
                <strong>${esc(assignment.title)}</strong>

                <small>
                    ${esc(
                        (state.courses.find(
                            (course) =>
                                course.id === assignment.courseId
                        ) || {}).name || "Course"
                    )}
                    ·
                    ${assignment.due
                        ? "Due " + formatDate(assignment.due)
                        : "No due date"}
                </small>
            </div>

            <span class="priority ${esc(assignment.priority)}">
                ${esc(assignment.priority)}
            </span>

            <button
                class="link"
                data-delete="${esc(assignment.id)}"
                aria-label="Delete assignment"
            >×</button>

        </div>
    `).join("");

    // Toggle completion.
    element.querySelectorAll("[data-check]").forEach((button) => {
        button.onclick = () => {
            const assignment = state.assignments.find(
                (a) => a.id === button.dataset.check
            );

            if (!assignment) return;

            assignment.done = !assignment.done;

            save();
            render();
        };
    });

    // Delete assignment.
    element.querySelectorAll("[data-delete]").forEach((button) => {
        button.onclick = () => {
            state.assignments = state.assignments.filter(
                (a) => a.id !== button.dataset.delete
            );

            save();
            render();

            toast("Assignment deleted from this demo.");
        };
    });
}


// ==========================================
// HTML ESCAPING
// ==========================================

function esc(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}


// ==========================================
// DATE FORMATTING
// ==========================================

function formatDate(date) {
    return new Date(date + "T00:00:00").toLocaleDateString(
        "en-US",
        {
            month: "short",
            day: "numeric"
        }
    );
}


// ==========================================
// COURSE AND ASSIGNMENT DIALOG
// ==========================================

const dialog = $("item-dialog");

function openDialog(type) {
    $("item-form").dataset.type = type;

    $("assignment-fields").classList.toggle(
        "hide",
        type !== "assignment"
    );

    $("course-fields").classList.toggle(
        "hide",
        type !== "course"
    );

    $("modal-title").textContent =
        type === "course"
            ? "Add course"
            : "Add assignment";

    $("modal-eyebrow").textContent =
        type === "course"
            ? "YOUR CLASSES"
            : "YOUR TASKS";

    $("assignment-course").innerHTML =
        '<option value="">Choose a course</option>' +
        state.courses.map((course) => `
            <option value="${esc(course.id)}">
                ${esc(course.name)}
            </option>
        `).join("");

    if (
        type === "assignment" &&
        !state.courses.length
    ) {
        toast(
            "Add a course before creating an assignment."
        );

        navigate("courses");
        return;
    }

    $("item-form").reset();

    dialog.showModal();
}


// Quick-add button.
$("quick-add").onclick = () => {
    openDialog(
        state.page === "courses"
            ? "course"
            : "assignment"
    );
};


// Add buttons.
document.querySelectorAll("[data-add]").forEach((button) => {
    button.onclick = () => {
        openDialog(button.dataset.add);
    };
});


// Close dialog.
$("close-modal").onclick = () => dialog.close();
$("cancel-modal").onclick = () => dialog.close();


// ==========================================
// SAVE COURSE OR ASSIGNMENT
// ==========================================

$("item-form").onsubmit = (e) => {
    e.preventDefault();

    const type = e.currentTarget.dataset.type;

    // Create course.
    if (type === "course") {
        const name = $("course-name").value.trim();

        if (!name) {
            toast("Course name cannot be empty.");
            return;
        }

        state.courses.push({
            id: crypto.randomUUID(),
            name
        });

        toast("Course added to this demo.");
    }

    // Create assignment.
    else {
        const title = $("assignment-title").value.trim();

        if (!title) {
            toast("Assignment title cannot be empty.");
            return;
        }

        const courseId = $("assignment-course").value;

        if (!courseId) {
            toast("Please select a course.");
            return;
        }

        state.assignments.push({
            id: crypto.randomUUID(),
            title,
            courseId,
            due: $("assignment-due").value,
            priority: $("assignment-priority").value,
            done: false
        });

        toast("Assignment added to this demo.");
    }

    save();
    dialog.close();
    render();
};


// ==========================================
// INITIALIZE APPLICATION
// ==========================================

read();
authMode(false);
