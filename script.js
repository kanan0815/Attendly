/* =========================================================
   ATTENDLY
   Smart Attendance Tracker
========================================================= */


/* ================= DATA ================= */

let appData = JSON.parse(
    localStorage.getItem("attendly")
) || {
    name: "",
    subjects: [],
    labs: [],
    attendanceHistory: {},
    reminder: {
        enabled: false,
        time: "18:00",
        lastNotifiedDate: ""
    }
};


/* ================= VARIABLES ================= */

let addItemType = "subject";

let attendanceDistributionChart = null;
let subjectAttendanceChart = null;

let deleteTarget = null;


/* ================= STATUS DATA ================= */

const STATUS_META = {

    present: {
        label: "Present",
        icon: "✓",
        className: "present"
    },

    absent: {
        label: "Absent",
        icon: "✕",
        className: "absent"
    },

    cancelled: {
        label: "Cancelled",
        icon: "⊘",
        className: "cancelled"
    },

    noClass: {
        label: "No Class",
        icon: "—",
        className: "noClass"
    },

    notMarked: {
        label: "Not Marked",
        icon: "—",
        className: "notMarked"
    }

};


/* ================= SHORTCUT ================= */

function $(id) {
    return document.getElementById(id);
}


/* ================= SAVE ================= */

function saveData() {

    localStorage.setItem(
        "attendly",
        JSON.stringify(appData)
    );

}


/* ================= ID ================= */

function generateId() {

    return (
        Date.now().toString(36) +
        Math.random().toString(36).substring(2, 8)
    );

}


/* ================= LOCAL DATE ================= */

function getLocalDateKey(date = new Date()) {

    const year = date.getFullYear();

    const month = String(
        date.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
        date.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;

}


/* ================= DATE FROM KEY ================= */

function dateFromKey(key) {

    const [
        year,
        month,
        day
    ] = key.split("-").map(Number);

    return new Date(
        year,
        month - 1,
        day
    );

}


/* ================= ALL ITEMS ================= */

function getAllItems() {

    return [

        ...appData.subjects.map(item => ({
            ...item,
            type: "subject"
        })),

        ...appData.labs.map(item => ({
            ...item,
            type: "lab"
        }))

    ];

}


/* ================= PERCENTAGE ================= */

function calculatePercentage(item) {

    const total =
        item.present +
        item.absent;

    if (total === 0) {
        return 0;
    }

    return Math.round(
        (item.present / total) * 100
    );

}


/* ================= TODAY RECORDS ================= */

function getTodayRecords() {

    const today =
        getLocalDateKey();

    return (
        appData.attendanceHistory[today] || {}
    );

}


/* ================= RECORDS ================= */

function getRecords(dateKey) {

    return (
        appData.attendanceHistory[dateKey] || {}
    );

}


/* ================= ESCAPE HTML ================= */

function escapeHTML(value) {

    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");

}


/* ================= TOAST ================= */

function showToast(message, icon = "✓") {

    $("toastIcon").textContent = icon;
    $("toastMessage").textContent = message;

    $("toast").classList.add("show");

    clearTimeout(window.toastTimer);

    window.toastTimer = setTimeout(() => {

        $("toast").classList.remove("show");

    }, 2000);

}


/* ================= INITIALIZE ================= */

function initializeApp() {

    normalizeData();

    setupEvents();

    setupReminder();

    if (appData.name) {

        $("studentName").value =
            appData.name;

        showDashboard();

    }

    else {

        $("welcomeScreen")
            .classList.add("active");

    }

}


/* ================= NORMALIZE DATA ================= */

function normalizeData() {

    appData.subjects.forEach(normalizeItem);
    appData.labs.forEach(normalizeItem);

    if (!appData.attendanceHistory) {

        appData.attendanceHistory = {};

    }

    if (!appData.reminder) {

        appData.reminder = {
            enabled: false,
            time: "18:00",
            lastNotifiedDate: ""
        };

    }

    saveData();

}


/* ================= NORMALIZE ITEM ================= */

function normalizeItem(item) {

    if (!item.id) {
        item.id = generateId();
    }

    item.present =
        Number(item.present) || 0;

    item.absent =
        Number(item.absent) || 0;

    item.cancelled =
        Number(item.cancelled) || 0;

    item.noClass =
        Number(item.noClass) || 0;

}


/* ================= EVENTS ================= */

function setupEvents() {

    $("startBtn").onclick =
        startApp;


    $("addSubjectBtn").onclick =
        () => openAddModal("subject");


    $("addLabBtn").onclick =
        () => openAddModal("lab");


    $("saveItemBtn").onclick =
        saveNewItem;


    $("closeModalBtn").onclick =
        closeAddModal;


    $("doneTodayBtn").onclick =
        finishTodayAttendance;


    $("backToDashboardBtn").onclick =
        showDashboard;


    $("previousHistoryDateBtn").onclick =
        () => changeHistoryDate(-1);


    $("nextHistoryDateBtn").onclick =
        () => changeHistoryDate(1);


    $("todayHistoryBtn").onclick =
        () => {

            $("historyDateInput").value =
                getLocalDateKey();

            renderHistory();

        };


    $("historyDateInput").onchange =
        renderHistory;


    $("clearTodayBtn").onclick =
        openClearTodayModal;


    $("cancelClearTodayBtn").onclick =
        closeClearTodayModal;


    $("confirmClearTodayBtn").onclick =
        clearTodayAttendance;


    $("closeDeleteModalBtn").onclick =
        closeDeleteModal;


    $("cancelDeleteBtn").onclick =
        closeDeleteModal;


    $("confirmDeleteBtn").onclick =
        confirmDelete;


    $("reminderToggle").onchange =
        toggleReminder;


    $("reminderTime").onchange =
        saveReminderSettings;


    $("testReminderBtn").onclick =
        testReminder;


    $("itemNameInput").addEventListener(
        "keydown",
        event => {

            if (event.key === "Enter") {
                saveNewItem();
            }

        }
    );

}


/* ================= START APP ================= */

function startApp() {

    const name =
        $("studentName")
            .value
            .trim();

    if (!name) {

        showToast(
            "Please enter your name",
            "!"
        );

        return;

    }

    appData.name = name;

    saveData();

    showDashboard();

}


/* ================= SHOW DASHBOARD ================= */

function showDashboard() {

    $("welcomeScreen")
        .classList.remove("active");

    $("dailySummaryScreen")
        .classList.remove("active");

    $("app")
        .classList.add("active");

    renderAll();

}


/* ================= RENDER ALL ================= */

function renderAll() {

    updateNav();

    renderSubjects();

    renderLabs();

    updateOverview();

    updateTodayProgress();

    updateAnalytics();

    updateCharts();

    renderHistory();

    renderCalculator();

    renderStreak();

    updateSmartMessage();

    renderReminder();

}


/* ================= NAV ================= */

function updateNav() {

    const today = new Date();

    $("navDate").textContent =
        today.toLocaleDateString(
            "en-IN",
            {
                weekday: "short",
                day: "numeric",
                month: "short"
            }
        );

    $("displayName").textContent =
        appData.name || "Student";

}


/* ================= RENDER SUBJECTS ================= */

function renderSubjects() {

    renderItems(
        appData.subjects,
        "subject",
        $("subjectsContainer")
    );

}


/* ================= RENDER LABS ================= */

function renderLabs() {

    renderItems(
        appData.labs,
        "lab",
        $("labsContainer")
    );

}


/* ================= RENDER ITEMS ================= */

function renderItems(
    items,
    type,
    container
) {

    if (!items.length) {

        container.innerHTML = `
            <div class="empty">
                No ${type === "subject" ? "subjects" : "labs"} yet.
                Add one above to start tracking.
            </div>
        `;

        return;

    }


    const todayRecords =
        getTodayRecords();


    container.innerHTML =
        items.map(item => {

            const key =
                `${type}_${item.id}`;

            const status =
                todayRecords[key] ||
                "notMarked";

            const percentage =
                calculatePercentage(item);


            return `

                <div class="item-card">

                    <div class="item-top">

                        <div>

                            <h3>
                                ${escapeHTML(item.name)}
                            </h3>

                            <span class="item-type">
                                ${
                                    type === "subject"
                                        ? "Subject"
                                        : "Laboratory"
                                }
                            </span>

                        </div>


                        <button
                            class="delete-btn"
                            onclick="openDeleteModal(
                                '${type}',
                                '${item.id}'
                            )"
                        >
                            ×
                        </button>

                    </div>


                    <div class="item-percentage">
                        ${percentage}%
                    </div>


                    <div class="track">

                        <i
                            style="
                                width:${percentage}%;
                                background:${
                                    percentage < 75
                                        ? "var(--red)"
                                        : percentage < 90
                                            ? "var(--yellow)"
                                            : "var(--green)"
                                };
                            "
                        ></i>

                    </div>


                    <div class="attendance-buttons">

                        <button
                            class="
                                ${
                                    status === "present"
                                        ? "active "
                                        : ""
                                }present
                            "
                            onclick="
                                markAttendance(
                                    '${type}',
                                    '${item.id}',
                                    'present'
                                )
                            "
                        >
                            ✓ Present
                        </button>


                        <button
                            class="
                                ${
                                    status === "absent"
                                        ? "active "
                                        : ""
                                }absent
                            "
                            onclick="
                                markAttendance(
                                    '${type}',
                                    '${item.id}',
                                    'absent'
                                )
                            "
                        >
                            ✕ Absent
                        </button>


                        <button
                            class="
                                ${
                                    status === "cancelled"
                                        ? "active "
                                        : ""
                                }cancelled
                            "
                            onclick="
                                markAttendance(
                                    '${type}',
                                    '${item.id}',
                                    'cancelled'
                                )
                            "
                        >
                            ⊘ Cancelled
                        </button>


                        <button
                            class="
                                ${
                                    status === "noClass"
                                        ? "active "
                                        : ""
                                }noClass
                            "
                            onclick="
                                markAttendance(
                                    '${type}',
                                    '${item.id}',
                                    'noClass'
                                )
                            "
                        >
                            — No Class
                        </button>

                    </div>

                </div>

            `;

        }).join("");

}


/* ================= MARK ATTENDANCE ================= */

function markAttendance(
    type,
    id,
    status
) {

    const list =
        type === "subject"
            ? appData.subjects
            : appData.labs;


    const item =
        list.find(
            x => x.id === id
        );


    if (!item) {
        return;
    }


    const today =
        getLocalDateKey();


    if (!appData.attendanceHistory[today]) {

        appData.attendanceHistory[today] = {};

    }


    const key =
        `${type}_${id}`;


    const records =
        appData.attendanceHistory[today];


    const previousStatus =
        records[key];


    if (previousStatus === status) {

        return;

    }


    /* Remove old count */

    if (
        previousStatus &&
        item[previousStatus] !== undefined
    ) {

        item[previousStatus] =
            Math.max(
                0,
                item[previousStatus] - 1
            );

    }


    /* Add new count */

    item[status]++;

    records[key] = status;


    saveData();

    renderAll();

    showToast(
        `${item.name}: ${STATUS_META[status].label}`,
        STATUS_META[status].icon
    );

}


/* ================= OVERVIEW ================= */

function updateOverview() {

    const items =
        getAllItems();


    let present = 0;
    let absent = 0;
    let cancelled = 0;


    items.forEach(item => {

        present += item.present;
        absent += item.absent;
        cancelled += item.cancelled;

    });


    const counted =
        present + absent;


    const percentage =
        counted
            ? Math.round(
                present / counted * 100
            )
            : 0;


    $("overallPercentage").textContent =
        `${percentage}%`;

    $("totalPresent").textContent =
        present;

    $("totalAbsent").textContent =
        absent;

    $("totalCancelled").textContent =
        cancelled;


    if (!counted) {

        $("overallStatus").textContent =
            "No classes yet";

    }

    else if (percentage < 75) {

        $("overallStatus").textContent =
            "Below 75%";

    }

    else if (percentage < 90) {

        $("overallStatus").textContent =
            "Keep going";

    }

    else {

        $("overallStatus").textContent =
            "Excellent";

    }


    if (percentage < 75) {

        $("heroMascot").textContent =
            "😟";

    }

    else if (percentage < 85) {

        $("heroMascot").textContent =
            "🙂";

    }

    else if (percentage < 90) {

        $("heroMascot").textContent =
            "😎";

    }

    else {

        $("heroMascot").textContent =
            "🤩";

    }

}


/* ================= TODAY PROGRESS ================= */

function updateTodayProgress() {

    const items =
        getAllItems();

    const records =
        getTodayRecords();


    let marked = 0;


    items.forEach(item => {

        const key =
            `${item.type}_${item.id}`;

        if (records[key]) {

            marked++;

        }

    });


    const total =
        items.length;


    const percentage =
        total
            ? Math.round(
                marked / total * 100
            )
            : 0;


    $("todayProgressText").textContent =
        `${marked} of ${total} classes marked`;

    $("todayProgressPercent").textContent =
        `${percentage}%`;

    $("todayProgressBar").style.width =
        `${percentage}%`;

}


/* ================= ANALYTICS ================= */

function updateAnalytics() {

    const items =
        getAllItems();


    let present = 0;
    let absent = 0;


    items.forEach(item => {

        present += item.present;
        absent += item.absent;

    });


    const total =
        present + absent;


    const percentage =
        total
            ? Math.round(
                present / total * 100
            )
            : 0;


    $("analyticsTotalClasses").textContent =
        total;

    $("analyticsPresent").textContent =
        present;

    $("analyticsAbsent").textContent =
        absent;

    $("analyticsOverall").textContent =
        `${percentage}%`;

}


/* ================= CHARTS ================= */

function updateCharts() {

    if (
        typeof Chart === "undefined"
    ) {
        return;
    }


    const items =
        getAllItems();


    let present = 0;
    let absent = 0;


    items.forEach(item => {

        present += item.present;
        absent += item.absent;

    });


    if (attendanceDistributionChart) {

        attendanceDistributionChart.destroy();

    }


    if (subjectAttendanceChart) {

        subjectAttendanceChart.destroy();

    }


    attendanceDistributionChart =
        new Chart(
            $("attendanceDistributionChart"),
            {
                type: "doughnut",

                data: {

                    labels: [
                        "Present",
                        "Absent"
                    ],

                    datasets: [

                        {
                            data: [
                                present,
                                absent
                            ],

                            backgroundColor: [
                                "#45e6a3",
                                "#ff647c"
                            ],

                            borderWidth: 0

                        }

                    ]

                },

                options: {

                    responsive: true,

                    maintainAspectRatio: false,

                    plugins: {

                        legend: {

                            labels: {
                                color: "#f4f8ff"
                            }

                        }

                    }

                }

            }
        );


    subjectAttendanceChart =
        new Chart(
            $("subjectAttendanceChart"),
            {
                type: "bar",

                data: {

                    labels:
                        items.map(
                            item => item.name
                        ),

                    datasets: [

                        {

                            label:
                                "Attendance %",

                            data:
                                items.map(
                                    calculatePercentage
                                ),

                            backgroundColor:
                                items.map(
                                    item => {

                                        const p =
                                            calculatePercentage(
                                                item
                                            );

                                        if (p < 75) {
                                            return "#ff647c";
                                        }

                                        if (p < 90) {
                                            return "#ffc857";
                                        }

                                        return "#45e6a3";

                                    }
                                ),

                            borderRadius: 7

                        }

                    ]

                },

                options: {

                    responsive: true,

                    maintainAspectRatio: false,

                    scales: {

                        y: {

                            min: 0,
                            max: 100,

                            ticks: {
                                color: "#8d9bb0"
                            },

                            grid: {
                                color:
                                    "rgba(255,255,255,.07)"
                            }

                        },

                        x: {

                            ticks: {
                                color: "#8d9bb0"
                            },

                            grid: {
                                display: false
                            }

                        }

                    },

                    plugins: {

                        legend: {
                            display: false
                        }

                    }

                }

            }
        );

}


/* ================= HISTORY ================= */

function renderHistory() {

    const input =
        $("historyDateInput");


    const today =
        getLocalDateKey();


    if (!input.value) {

        input.value = today;

    }


    input.max = today;


    if (input.value > today) {

        input.value = today;

    }


    const selectedDate =
        input.value;


    const records =
        getRecords(selectedDate);


    const items =
        getAllItems();


    const counts = {

        present: 0,
        absent: 0,
        cancelled: 0,
        noClass: 0,
        notMarked: 0

    };


    items.forEach(item => {

        const key =
            `${item.type}_${item.id}`;

        const status =
            records[key] ||
            "notMarked";

        counts[status]++;

    });


    const counted =
        counts.present +
        counts.absent;


    const dailyPercentage =
        counted
            ? `${Math.round(
                counts.present /
                counted *
                100
            )}%`
            : "—";


    $("historySummary").innerHTML = `

        <span>
            Date
            <b>
                ${formatHistoryDate(selectedDate)}
            </b>
        </span>

        <span>
            Present
            <b>${counts.present}</b>
        </span>

        <span>
            Absent
            <b>${counts.absent}</b>
        </span>

        <span>
            Other
            <b>
                ${counts.cancelled + counts.noClass}
            </b>
        </span>

        <span>
            Daily %
            <b>${dailyPercentage}</b>
        </span>

    `;


    if (!items.length) {

        $("historyList").innerHTML = `
            <div class="empty">
                Add subjects or labs first.
            </div>
        `;

    }

    else {

        $("historyList").innerHTML =
            items.map(item => {

                const key =
                    `${item.type}_${item.id}`;

                const status =
                    records[key] ||
                    "notMarked";

                const meta =
                    STATUS_META[status];


                return `

                    <div class="history-row">

                        <span>

                            ${meta.icon}
                            ${escapeHTML(item.name)}

                            <small
                                style="
                                    display:block;
                                    color:#8d9bb0;
                                    margin-top:4px;
                                "
                            >
                                ${
                                    item.type === "subject"
                                        ? "Subject"
                                        : "Lab"
                                }
                            </small>

                        </span>

                        <b class="
                            pill
                            ${meta.className}
                        ">
                            ${meta.label}
                        </b>

                    </div>

                `;

            }).join("");

    }


    updateHistoryButtons();

}


/* ================= HISTORY DATE ================= */

function formatHistoryDate(key) {

    return dateFromKey(key)
        .toLocaleDateString(
            "en-IN",
            {
                day: "numeric",
                month: "short"
            }
        );

}


/* ================= FIRST HISTORY DATE ================= */

function getFirstHistoryDate() {

    const dates =
        Object.keys(
            appData.attendanceHistory
        ).sort();

    return dates.length
        ? dates[0]
        : null;

}


/* ================= CHANGE HISTORY DATE ================= */

function changeHistoryDate(direction) {

    const input =
        $("historyDateInput");


    const date =
        dateFromKey(
            input.value ||
            getLocalDateKey()
        );


    date.setDate(
        date.getDate() + direction
    );


    const newKey =
        getLocalDateKey(date);


    const today =
        getLocalDateKey();


    const first =
        getFirstHistoryDate();


    if (
        newKey > today ||
        (
            first &&
            newKey < first
        )
    ) {

        return;

    }


    input.value = newKey;

    renderHistory();

}


/* ================= HISTORY BUTTONS ================= */

function updateHistoryButtons() {

    const selected =
        $("historyDateInput").value;

    const first =
        getFirstHistoryDate();

    const today =
        getLocalDateKey();


    $("previousHistoryDateBtn").disabled =
        first
            ? selected <= first
            : true;


    $("nextHistoryDateBtn").disabled =
        selected >= today;

}


/* ================= CALCULATOR ================= */

function renderCalculator() {

    const container =
        $("calculator");


    const items =
        getAllItems();


    if (!items.length) {

        container.innerHTML = `
            <div class="empty">
                Add subjects or labs to use the calculator.
            </div>
        `;

        return;

    }


    container.innerHTML =
        items.map(item => {

            const present =
                item.present;

            const absent =
                item.absent;

            const total =
                present + absent;


            const percentage =
                calculatePercentage(item);


            let title;
            let description;


            if (total === 0) {

                title =
                    "No attendance yet";

                description =
                    "Mark some classes to calculate your 75% safety margin.";

            }

            else if (percentage >= 75) {

                const canMiss =
                    Math.max(
                        0,
                        Math.floor(
                            present / 0.75 -
                            total +
                            0.000001
                        )
                    );


                title =
                    `Can miss ${canMiss} ${
                        canMiss === 1
                            ? "class"
                            : "classes"
                    }`;


                description =
                    canMiss === 0
                        ? "Attend your next counted class to stay at or above 75%."
                        : "and remain at or above 75%, assuming future classes are counted normally.";

            }

            else {

                const needed =
                    Math.ceil(
                        (
                            0.75 * total -
                            present
                        ) / 0.25
                    );


                title =
                    `Need ${needed} ${
                        needed === 1
                            ? "present class"
                            : "present classes"
                    }`;


                description =
                    "to reach 75% attendance.";

            }


            return `

                <div class="calculator-box">

                    <h3>
                        ${escapeHTML(item.name)}
                    </h3>

                    <p>
                        ${
                            item.type === "subject"
                                ? "Subject"
                                : "Lab"
                        }
                        ·
                        ${present} present
                        ·
                        ${absent} absent
                    </p>


                    <div class="calculator-percentage">
                        ${percentage}%
                    </div>


                    <div class="track">

                        <i
                            style="
                                width:${percentage}%;
                                background:${
                                    percentage < 75
                                        ? "var(--red)"
                                        : percentage < 90
                                            ? "var(--yellow)"
                                            : "var(--green)"
                                };
                            "
                        ></i>

                    </div>


                    <div class="calculator-result">

                        <strong>
                            ${title}
                        </strong>

                        <p>
                            ${description}
                        </p>

                    </div>

                </div>

            `;

        }).join("");

}


/* =========================================================
   ATTENDANCE STREAK
========================================================= */


/*
    A streak day means:

    Every currently existing subject/lab
    has a status recorded for that date.

    Present / Absent / Cancelled / No Class
    all count as marked.

    Current streak:
    Starts from today and moves backwards.

    Best streak:
    Longest sequence of consecutive
    fully marked days.
*/


function isDayFullyMarked(dateKey) {

    const items =
        getAllItems();


    if (!items.length) {

        return false;

    }


    const records =
        appData.attendanceHistory[dateKey];


    if (!records) {

        return false;

    }


    return items.every(item => {

        const key =
            `${item.type}_${item.id}`;

        return Boolean(
            records[key]
        );

    });

}


/* ================= GET FULLY MARKED DAYS ================= */

function getFullyMarkedDates() {

    return Object.keys(
        appData.attendanceHistory
    )
    .filter(
        isDayFullyMarked
    )
    .sort();

}


/* ================= CURRENT STREAK ================= */

function calculateCurrentStreak() {

    if (!getAllItems().length) {

        return 0;

    }


    let date =
        new Date();

    let streak = 0;


    while (
        isDayFullyMarked(
            getLocalDateKey(date)
        )
    ) {

        streak++;

        date.setDate(
            date.getDate() - 1
        );

    }


    return streak;

}


/* ================= BEST STREAK ================= */

function calculateBestStreak() {

    const dates =
        getFullyMarkedDates();


    if (!dates.length) {

        return 0;

    }


    let best = 1;
    let current = 1;


    for (
        let i = 1;
        i < dates.length;
        i++
    ) {

        const previous =
            dateFromKey(
                dates[i - 1]
            );


        const currentDate =
            dateFromKey(
                dates[i]
            );


        const difference =
            Math.round(
                (
                    currentDate -
                    previous
                ) /
                (1000 * 60 * 60 * 24)
            );


        if (difference === 1) {

            current++;

            best =
                Math.max(
                    best,
                    current
                );

        }

        else {

            current = 1;

        }

    }


    return best;

}


/* ================= COMPLETED DAYS ================= */

function getCompletedDaysCount() {

    return getFullyMarkedDates().length;

}


/* ================= STREAK MESSAGE ================= */

function getStreakMessage(streak) {

    if (streak === 0) {

        return `
            Mark all your classes today to start
            your attendance streak. 🔥
        `;

    }


    if (streak === 1) {

        return `
            Great start! Keep it going tomorrow. 💪
        `;

    }


    if (streak < 5) {

        return `
            You're building momentum! Keep showing up. 🔥
        `;

    }


    if (streak < 10) {

        return `
            Amazing consistency! You're on a strong streak. 🚀
        `;

    }


    return `
        Incredible consistency! ${streak} days strong. 🏆
    `;

}


/* ================= RENDER STREAK ================= */

function renderStreak() {

    const container =
        $("streakContainer");


    const currentStreak =
        calculateCurrentStreak();


    const bestStreak =
        calculateBestStreak();


    const completedDays =
        getCompletedDaysCount();


    container.innerHTML = `

        <div class="streak-card">

            <div class="streak-icon">
                🔥
            </div>

            <div class="streak-number">
                ${currentStreak}
            </div>

            <div class="streak-label">
                Current Streak
            </div>

        </div>


        <div class="streak-card">

            <div class="streak-icon">
                🏆
            </div>

            <div class="streak-number">
                ${bestStreak}
            </div>

            <div class="streak-label">
                Best Streak
            </div>

        </div>


        <div class="streak-card">

            <div class="streak-icon">
                📅
            </div>

            <div class="streak-number">
                ${completedDays}
            </div>

            <div class="streak-label">
                Completed Days
            </div>

        </div>


        <div class="streak-message">

            ${getStreakMessage(currentStreak)}

        </div>

    `;

}


/* ================= SMART MESSAGE ================= */

function updateSmartMessage() {

    const box =
        $("completionMessage");


    const items =
        getAllItems();


    if (!items.length) {

        box.classList.remove("show");

        return;

    }


    const percentage =
        getOverallPercentage();


    if (percentage < 75) {

        box.innerHTML = `

            <strong>
                ⚠️ Attendance Alert
            </strong>

            <p>
                Your overall attendance is
                ${percentage}%.
                Try to attend your upcoming classes
                to move toward the 75% target.
            </p>

        `;

    }

    else if (percentage < 85) {

        box.innerHTML = `

            <strong>
                🎯 Keep Your Buffer Safe
            </strong>

            <p>
                Your attendance is ${percentage}%.
                Stay consistent so you remain comfortably
                above the 75% requirement.
            </p>

        `;

    }

    else {

        box.innerHTML = `

            <strong>
                ✨ Great Attendance
            </strong>

            <p>
                Your attendance is ${percentage}%.
                Keep up the consistency!
            </p>

        `;

    }


    box.classList.add("show");

}


/* ================= OVERALL PERCENTAGE ================= */

function getOverallPercentage() {

    const items =
        getAllItems();


    let present = 0;
    let absent = 0;


    items.forEach(item => {

        present += item.present;
        absent += item.absent;

    });


    const total =
        present + absent;


    return total
        ? Math.round(
            present / total * 100
        )
        : 0;

}


/* ================= ADD MODAL ================= */

function openAddModal(type) {

    addItemType = type;


    $("modalTitle").textContent =
        type === "subject"
            ? "Add Subject"
            : "Add Lab";


    $("itemNameInput").value = "";


    $("modalOverlay")
        .classList.add("show");


    setTimeout(() => {

        $("itemNameInput").focus();

    }, 100);

}


/* ================= CLOSE ADD MODAL ================= */

function closeAddModal() {

    $("modalOverlay")
        .classList.remove("show");

}


/* ================= SAVE ITEM ================= */

function saveNewItem() {

    const name =
        $("itemNameInput")
            .value
            .trim();


    if (!name) {

        showToast(
            "Enter a name",
            "!"
        );

        return;

    }


    const item = {

        id: generateId(),

        name,

        present: 0,

        absent: 0,

        cancelled: 0,

        noClass: 0

    };


    if (addItemType === "subject") {

        appData.subjects.push(item);

    }

    else {

        appData.labs.push(item);

    }


    saveData();

    closeAddModal();

    renderAll();

    showToast(
        `${name} added`,
        "✓"
    );

}


/* ================= DELETE MODAL ================= */

function openDeleteModal(
    type,
    id
) {

    const list =
        type === "subject"
            ? appData.subjects
            : appData.labs;


    const item =
        list.find(
            x => x.id === id
        );


    if (!item) {
        return;
    }


    deleteTarget = {
        type,
        id
    };


    $("deleteMessage").textContent =
        `Are you sure you want to delete "${item.name}"?`;


    $("deleteModalOverlay")
        .classList.add("show");

}


/* ================= CLOSE DELETE ================= */

function closeDeleteModal() {

    deleteTarget = null;

    $("deleteModalOverlay")
        .classList.remove("show");

}


/* ================= CONFIRM DELETE ================= */

function confirmDelete() {

    if (!deleteTarget) {
        return;
    }


    const {
        type,
        id
    } = deleteTarget;


    const list =
        type === "subject"
            ? appData.subjects
            : appData.labs;


    const index =
        list.findIndex(
            item => item.id === id
        );


    if (index !== -1) {

        const name =
            list[index].name;

        list.splice(
            index,
            1
        );


        saveData();

        closeDeleteModal();

        renderAll();

        showToast(
            `${name} deleted`,
            "✓"
        );

    }

}


/* ================= DAILY SUMMARY ================= */

function finishTodayAttendance() {

    const items =
        getAllItems();


    const records =
        getTodayRecords();


    const missedItems =
        items.filter(item => {

            const key =
                `${item.type}_${item.id}`;

            return !records[key];

        });


    showDailySummary(
        missedItems
    );

}


/* ================= SHOW SUMMARY ================= */

function showDailySummary(
    missedItems
) {

    $("app")
        .classList.remove("active");


    $("dailySummaryScreen")
        .classList.add("active");


    if (!missedItems.length) {

        $("summaryMascot").textContent =
            "🎉";

        $("summaryTitle").textContent =
            "Today's Attendance Marked!";

        $("summaryText").textContent =
            "Everything is marked. Great job!";


        $("missedAttendanceBox")
            .style.display = "none";


        launchConfetti();

    }

    else {

        $("summaryMascot").textContent =
            "😅";

        $("summaryTitle").textContent =
            "You forgot something!";

        $("summaryText").textContent =
            `${missedItems.length} ${
                missedItems.length === 1
                    ? "item"
                    : "items"
            } still need a status.`;


        $("missedAttendanceBox")
            .style.display = "block";


        $("missedSubjectsList").innerHTML =
            missedItems.map(item => `

                <div class="missed-row">

                    <span>
                        ${escapeHTML(item.name)}
                    </span>

                    <button
                        onclick="
                            goToMissedItem(
                                '${item.type}',
                                '${item.id}'
                            )
                        "
                    >
                        Mark Now
                    </button>

                </div>

            `).join("");

    }


    updateSummaryStats();

}


/* ================= MISSED ITEM ================= */

function goToMissedItem(
    type,
    id
) {

    showDashboard();


    setTimeout(() => {

        const button =
            document.querySelector(
                `[onclick*="'${type}'"][onclick*="'${id}'"][onclick*="'present'"]`
            );


        if (button) {

            button.scrollIntoView({
                behavior: "smooth",
                block: "center"
            });

        }

    }, 200);

}


/* ================= SUMMARY STATS ================= */

function updateSummaryStats() {

    const records =
        getTodayRecords();


    const counts = {

        present: 0,
        absent: 0,
        cancelled: 0,
        noClass: 0

    };


    Object.values(records)
        .forEach(status => {

            if (
                counts[status] !== undefined
            ) {

                counts[status]++;

            }

        });


    $("summaryPresent").textContent =
        counts.present;

    $("summaryAbsent").textContent =
        counts.absent;

    $("summaryCancelled").textContent =
        counts.cancelled;

    $("summaryNoClass").textContent =
        counts.noClass;

}


/* ================= CONFETTI ================= */

function launchConfetti() {

    const container =
        $("confettiContainer");


    container.innerHTML = "";


    for (
        let i = 0;
        i < 80;
        i++
    ) {

        const piece =
            document.createElement("div");


        piece.className =
            "confetti";


        piece.style.left =
            Math.random() * 100 + "%";


        piece.style.animationDelay =
            Math.random() * 1.5 + "s";


        piece.style.background =
            [
                "#4cc9f0",
                "#45e6a3",
                "#ffc857",
                "#ff647c",
                "#9b8cff"
            ][
                Math.floor(
                    Math.random() * 5
                )
            ];


        container.appendChild(piece);

    }


    setTimeout(() => {

        container.innerHTML = "";

    }, 3500);

}


/* =========================================================
   REMINDER
========================================================= */


/* ================= SETUP REMINDER ================= */

function setupReminder() {

    $("reminderToggle").checked =
        appData.reminder.enabled;

    $("reminderTime").value =
        appData.reminder.time ||
        "18:00";


    renderReminder();


    setInterval(
        checkReminder,
        30000
    );

}


/* ================= RENDER REMINDER ================= */

function renderReminder() {

    $("reminderToggle").checked =
        appData.reminder.enabled;

    $("reminderTime").value =
        appData.reminder.time ||
        "18:00";


    if (appData.reminder.enabled) {

        $("reminderStatus").textContent =
            `Reminder set for ${formatTime(
                appData.reminder.time
            )}.`;

    }

    else {

        $("reminderStatus").textContent =
            "Reminder is off.";

    }

}


/* ================= TOGGLE REMINDER ================= */

async function toggleReminder() {

    if (!("Notification" in window)) {

        $("reminderToggle").checked =
            false;

        showToast(
            "Notifications are not supported",
            "!"
        );

        return;

    }


    if ($("reminderToggle").checked) {

        const permission =
            await Notification.requestPermission();


        if (
            permission !== "granted"
        ) {

            $("reminderToggle").checked =
                false;

            appData.reminder.enabled =
                false;

            saveData();

            showToast(
                "Notification permission denied",
                "!"
            );

            renderReminder();

            return;

        }


        appData.reminder.enabled =
            true;

        appData.reminder.lastNotifiedDate =
            "";

        saveData();

        showToast(
            "Reminder enabled",
            "🔔"
        );

    }

    else {

        appData.reminder.enabled =
            false;

        saveData();

        showToast(
            "Reminder disabled",
            "🔕"
        );

    }


    renderReminder();

}


/* ================= SAVE REMINDER SETTINGS ================= */

function saveReminderSettings() {

    appData.reminder.time =
        $("reminderTime").value ||
        "18:00";


    appData.reminder.lastNotifiedDate =
        "";


    saveData();

    renderReminder();

}


/* ================= TEST REMINDER ================= */

async function testReminder() {

    if (!("Notification" in window)) {

        showToast(
            "Notifications are not supported",
            "!"
        );

        return;

    }


    const permission =
        await Notification.requestPermission();


    if (
        permission !== "granted"
    ) {

        showToast(
            "Notification permission denied",
            "!"
        );

        return;

    }


    new Notification(
        "Attendly Reminder 🔔",
        {
            body:
                "Don't forget to mark today's attendance!"
        }
    );

}


/* ================= CHECK REMINDER ================= */

function checkReminder() {

    if (!appData.reminder.enabled) {
        return;
    }


    if (
        !("Notification" in window) ||
        Notification.permission !== "granted"
    ) {

        return;

    }


    const today =
        getLocalDateKey();


    if (
        appData.reminder.lastNotifiedDate ===
        today
    ) {

        return;

    }


    const now =
        new Date();


    const currentMinutes =
        now.getHours() * 60 +
        now.getMinutes();


    const [
        hour,
        minute
    ] =
        (
            appData.reminder.time ||
            "18:00"
        )
        .split(":")
        .map(Number);


    const reminderMinutes =
        hour * 60 + minute;


    if (
        currentMinutes <
        reminderMinutes
    ) {

        return;

    }


    const items =
        getAllItems();


    const records =
        getTodayRecords();


    const marked =
        items.filter(item => {

            const key =
                `${item.type}_${item.id}`;

            return Boolean(
                records[key]
            );

        }).length;


    if (
        marked >= items.length
    ) {

        return;

    }


    new Notification(
        "Attendly Reminder 🔔",
        {
            body:
                `You still have ${
                    items.length - marked
                } attendance ${
                    items.length - marked === 1
                        ? "item"
                        : "items"
                } to mark today.`
        }
    );


    appData.reminder.lastNotifiedDate =
        today;


    saveData();

}


/* ================= FORMAT TIME ================= */

function formatTime(time) {

    const [
        hour,
        minute
    ] =
        time.split(":").map(Number);


    const date =
        new Date();

    date.setHours(
        hour,
        minute,
        0,
        0
    );


    return date.toLocaleTimeString(
        "en-IN",
        {
            hour: "numeric",
            minute: "2-digit"
        }
    );

}


/* =========================================================
   CLEAR TODAY
========================================================= */


/* ================= OPEN CLEAR MODAL ================= */

function openClearTodayModal() {

    $("clearTodayModalOverlay")
        .classList.add("show");

}


/* ================= CLOSE CLEAR MODAL ================= */

function closeClearTodayModal() {

    $("clearTodayModalOverlay")
        .classList.remove("show");

}


/* ================= CLEAR TODAY ================= */

function clearTodayAttendance() {

    const today =
        getLocalDateKey();


    const records =
        appData.attendanceHistory[today];


    if (records) {

        getAllItems().forEach(item => {

            const key =
                `${item.type}_${item.id}`;

            const status =
                records[key];


            if (
                status &&
                item[status] !== undefined
            ) {

                item[status] =
                    Math.max(
                        0,
                        item[status] - 1
                    );

            }

        });


        delete appData.attendanceHistory[today];

    }


    appData.reminder.lastNotifiedDate =
        "";


    saveData();

    closeClearTodayModal();

    renderAll();

    showToast(
        "Today's attendance cleared",
        "✓"
    );

}


/* ================= CLOSE MODALS ON BACKDROP ================= */

$("modalOverlay").addEventListener(
    "click",
    event => {

        if (
            event.target ===
            $("modalOverlay")
        ) {

            closeAddModal();

        }

    }
);


$("deleteModalOverlay").addEventListener(
    "click",
    event => {

        if (
            event.target ===
            $("deleteModalOverlay")
        ) {

            closeDeleteModal();

        }

    }
);


$("clearTodayModalOverlay").addEventListener(
    "click",
    event => {

        if (
            event.target ===
            $("clearTodayModalOverlay")
        ) {

            closeClearTodayModal();

        }

    }
);


/* ================= START ================= */

document.addEventListener(
    "DOMContentLoaded",
    initializeApp
);