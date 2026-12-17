// --- 1. JONLI SOAT VA MAVZU (DARK/LIGHT) ---
const liveClock = document.getElementById("liveClock");
const themeBtn = document.getElementById("themeBtn");

setInterval(() => {
    const now = new Date();
    liveClock.textContent = now.toLocaleTimeString("uz-UZ");
}, 1000);

if (localStorage.getItem("theme") === "light") {
    document.body.classList.add("light-theme");
    themeBtn.textContent = "🌙";
}

themeBtn.addEventListener("click", () => {
    document.body.classList.toggle("light-theme");
    const isLight = document.body.classList.contains("light-theme");
    themeBtn.textContent = isLight ? "🌙" : "☀️";
    localStorage.setItem("theme", isLight ? "light" : "dark");
});

// Ovozli signal (Web Audio API orqali tashqi faylsiz)
function playAlarmSound() {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    for (let i = 0; i < 3; i++) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(880, ctx.currentTime + i * 0.4);
        gain.gain.setValueAtTime(0.3, ctx.currentTime + i * 0.4);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.4 + 0.3);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + i * 0.4);
        osc.stop(ctx.currentTime + i * 0.4 + 0.3);
    }
}

// --- 2. TABLARNI ALMASHTIRISH ---
const tabBtns = document.querySelectorAll(".tab-btn");
const tabContents = document.querySelectorAll(".tab-content");
let activeTab = "stopwatch";

tabBtns.forEach(btn => {
    btn.addEventListener("click", () => {
        tabBtns.forEach(b => b.classList.remove("active"));
        tabContents.forEach(c => c.classList.remove("active"));
        btn.classList.add("active");
        activeTab = btn.dataset.tab;
        document.getElementById(activeTab).classList.add("active");
    });
});

// --- 3. SEKUNDOMER (STOPWATCH) ---
const swMain = document.getElementById("sw-main");
const swMs = document.getElementById("sw-ms");
const swStart = document.getElementById("swStart");
const swLap = document.getElementById("swLap");
const swClear = document.getElementById("swClear");
const lapsList = document.getElementById("lapsList");
const lapsHeader = document.getElementById("lapsHeader");
const exportLaps = document.getElementById("exportLaps");

let swStartTime = 0, swElapsed = 0, swAnim = null, swRunning = false, laps = [];

function formatSw(ms) {
    const totalSec = Math.floor(ms / 1000);
    const h = String(Math.floor(totalSec / 3600)).padStart(2, "0");
    const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
    const s = String(totalSec % 60).padStart(2, "0");
    const cs = String(Math.floor((ms % 1000) / 10)).padStart(2, "0");
    return { main: `${h}:${m}:${s}`, ms: `.${cs}` };
}

function updateSw() {
    const current = swRunning ? Date.now() - swStartTime + swElapsed : swElapsed;
    const formatted = formatSw(current);
    swMain.textContent = formatted.main;
    swMs.textContent = formatted.ms;
    if (swRunning) swAnim = requestAnimationFrame(updateSw);
}

function toggleSw() {
    if (!swRunning) {
        swStartTime = Date.now();
        swRunning = true;
        swStart.textContent = "Pause";
        swStart.classList.add("running");
        swLap.disabled = false;
        swClear.disabled = false;
        updateSw();
    } else {
        swElapsed += Date.now() - swStartTime;
        swRunning = false;
        cancelAnimationFrame(swAnim);
        swStart.textContent = "Resume";
        swStart.classList.remove("running");
        swLap.disabled = true;
    }
}

function addLap() {
    if (!swRunning) return;
    const current = Date.now() - swStartTime + swElapsed;
    const { main, ms } = formatSw(current);
    const lapStr = `Lap ${laps.length + 1}: ${main}${ms}`;
    laps.push(lapStr);

    lapsHeader.style.display = "flex";
    const li = document.createElement("li");
    li.innerHTML = `<span>Lap ${laps.length}</span><span>${main}${ms}</span>`;
    lapsList.prepend(li);
}

function resetSw() {
    swRunning = false;
    cancelAnimationFrame(swAnim);
    swElapsed = 0;
    laps = [];
    swMain.textContent = "00:00:00";
    swMs.textContent = ".00";
    lapsList.innerHTML = "";
    lapsHeader.style.display = "none";
    swStart.textContent = "Start";
    swStart.classList.remove("running");
    swLap.disabled = true;
    swClear.disabled = true;
}

exportLaps.addEventListener("click", () => {
    const blob = new Blob([laps.join("\n")], { type: "text/plain" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "sekundomer_natijalari.txt";
    link.click();
});

swStart.addEventListener("click", toggleSw);
swLap.addEventListener("click", addLap);
swClear.addEventListener("click", resetSw);

// --- 4. TESKARI SANOQ (COUNTDOWN TIMER) ---
const inHours = document.getElementById("inHours");
const inMins = document.getElementById("inMins");
const inSecs = document.getElementById("inSecs");
const timerInputs = document.getElementById("timerInputs");
const timerDisplay = document.getElementById("timerDisplay");
const tmMain = document.getElementById("tm-main");
const tmStart = document.getElementById("tmStart");
const tmReset = document.getElementById("tmReset");

let tmRemaining = 0, tmInterval = null, tmRunning = false;

document.querySelectorAll(".preset-btn").forEach(btn => {
    btn.addEventListener("click", () => {
        if (tmRunning) return;
        inHours.value = "";
        inMins.value = btn.dataset.min;
        inSecs.value = "";
    });
});

function formatSeconds(sec) {
    const h = String(Math.floor(sec / 3600)).padStart(2, "0");
    const m = String(Math.floor((sec % 3600) / 60)).padStart(2, "0");
    const s = String(sec % 60).padStart(2, "0");
    return `${h}:${m}:${s}`;
}

function toggleTimer() {
    if (!tmRunning) {
        if (tmRemaining === 0) {
            const h = parseInt(inHours.value) || 0;
            const m = parseInt(inMins.value) || 0;
            const s = parseInt(inSecs.value) || 0;
            tmRemaining = h * 3600 + m * 60 + s;
            if (tmRemaining <= 0) return alert("Iltimos, vaqt kiriting!");
        }
        timerInputs.style.display = "none";
        timerDisplay.style.display = "block";
        tmMain.textContent = formatSeconds(tmRemaining);
        
        tmRunning = true;
        tmStart.textContent = "Pause";
        tmStart.classList.add("running");
        tmReset.disabled = false;

        tmInterval = setInterval(() => {
            tmRemaining--;
            tmMain.textContent = formatSeconds(tmRemaining);
            if (tmRemaining <= 0) {
                clearInterval(tmInterval);
                playAlarmSound();
                alert("Vaqt tugadi!");
                resetTimer();
            }
        }, 1000);
    } else {
        clearInterval(tmInterval);
        tmRunning = false;
        tmStart.textContent = "Resume";
        tmStart.classList.remove("running");
    }
}

function resetTimer() {
    clearInterval(tmInterval);
    tmRunning = false;
    tmRemaining = 0;
    timerInputs.style.display = "flex";
    timerDisplay.style.display = "none";
    tmStart.textContent = "Start";
    tmStart.classList.remove("running");
    tmReset.disabled = true;
}

tmStart.addEventListener("click", toggleTimer);
tmReset.addEventListener("click", resetTimer);

// --- 5. POMODORO TAYMER ---
const pmMain = document.getElementById("pm-main");
const pmStart = document.getElementById("pmStart");
const pmReset = document.getElementById("pmReset");
let pmTotal = 25 * 60, pmRemaining = 25 * 60, pmInterval = null, pmRunning = false;

document.querySelectorAll(".pomo-mode").forEach(btn => {
    btn.addEventListener("click", () => {
        document.querySelectorAll(".pomo-mode").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        clearInterval(pmInterval);
        pmRunning = false;
        pmTotal = parseInt(btn.dataset.time) * 60;
        pmRemaining = pmTotal;
        pmStart.textContent = "Boshlash";
        pmStart.classList.remove("running");
        updatePomoDisplay();
    });
});

function updatePomoDisplay() {
    const m = String(Math.floor(pmRemaining / 60)).padStart(2, "0");
    const s = String(pmRemaining % 60).padStart(2, "0");
    pmMain.textContent = `${m}:${s}`;
}

function togglePomo() {
    if (!pmRunning) {
        pmRunning = true;
        pmStart.textContent = "To'xtatish";
        pmStart.classList.add("running");
        pmInterval = setInterval(() => {
            pmRemaining--;
            updatePomoDisplay();
            if (pmRemaining <= 0) {
                clearInterval(pmInterval);
                playAlarmSound();
                alert("Pomodoro seansi yakunlandi!");
                resetPomo();
            }
        }, 1000);
    } else {
        clearInterval(pmInterval);
        pmRunning = false;
        pmStart.textContent = "Davom etish";
        pmStart.classList.remove("running");
    }
}

function resetPomo() {
    clearInterval(pmInterval);
    pmRunning = false;
    pmRemaining = pmTotal;
    pmStart.textContent = "Boshlash";
    pmStart.classList.remove("running");
    updatePomoDisplay();
}

pmStart.addEventListener("click", togglePomo);
pmReset.addEventListener("click", resetPomo);

// --- 6. KLAVIATURA BOSHQARUVI ---

document.addEventListener("keydown", (e) => {
    if (document.activeElement.tagName === "INPUT") return;

    if (e.code === "Space") {
        e.preventDefault();
        if (activeTab === "stopwatch") toggleSw();
        else if (activeTab === "timer") toggleTimer();
        else if (activeTab === "pomodoro") togglePomo();
    } else if (e.key.toLowerCase() === "l" && activeTab === "stopwatch") {
        addLap();
    } else if (e.key.toLowerCase() === "r") {
        if (activeTab === "stopwatch") resetSw();
        else if (activeTab === "timer") resetTimer();
        else if (activeTab === "pomodoro") resetPomo();
    }
});
