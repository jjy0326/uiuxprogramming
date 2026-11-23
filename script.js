"use strict";

/* 공통 요소와 저장 키 */
const themeButton = document.querySelector("#themeButton");
const memoInput = document.querySelector("#nickname");
const memoMessage = document.querySelector("#memoMessage");
const studyChecks = document.querySelectorAll(".study-check");
const studyProgress = document.querySelector("#studyProgress");
const studyCompleteButton = document.querySelector("#studyCompleteButton");
const studyCompleteMessage = document.querySelector("#studyCompleteMessage");

const DAILY_NOTES_KEY = "dailyNotes";
const LEGACY_NOTES_KEY = "savedNotes";
let selectedFilter = "all";

function readStorage(key, defaultValue = null) {
    try {
        const value = localStorage.getItem(key);
        return value === null ? defaultValue : value;
    } catch (error) {
        console.error("데이터를 불러오지 못했습니다.", error);
        return defaultValue;
    }
}

function writeStorage(key, value) {
    try {
        localStorage.setItem(key, value);
        return true;
    } catch (error) {
        console.error("데이터 저장에 실패했습니다.", error);
        return false;
    }
}

function showMessage(element, message, type = "") {
    if (!element) return;
    element.textContent = message;
    element.classList.remove("is-saved", "is-error", "is-progress");
    if (type) element.classList.add(type);
}

/* 테마 */
function loadTheme() {
    if (!themeButton) return;
    const isDark = readStorage("pageTheme", "light") === "dark";
    document.body.classList.toggle("dark", isDark);
    themeButton.textContent = isDark ? "라이트 테마" : "다크 테마";
}

function handleThemeClick() {
    const isDark = document.body.classList.toggle("dark");
    if (themeButton) themeButton.textContent = isDark ? "라이트 테마" : "다크 테마";
    if (!writeStorage("pageTheme", isDark ? "dark" : "light")) {
        showMessage(memoMessage, "테마는 변경했지만 설정 저장에 실패했습니다.", "is-error");
    }
}

/* 메모 */
function handleStudyMemoInput() {
    if (!memoInput) return;
    const memo = memoInput.value.trim();
    if (writeStorage("studyMemo", memo)) {
        showMessage(memoMessage, memo ? "메모가 저장되었습니다." : "메모가 비어 있습니다.", memo ? "is-saved" : "");
    } else {
        showMessage(memoMessage, "메모 저장에 실패했습니다.", "is-error");
    }
}

function loadStudyMemo() {
    if (!memoInput) return;
    const savedMemo = readStorage("studyMemo", "");
    memoInput.value = savedMemo || "";
    if (savedMemo) showMessage(memoMessage, "저장된 메모를 불러왔습니다.", "is-saved");
}

/* 체크리스트 */
function updateStudyProgress() {
    if (!studyProgress) return;
    const checkedCount = Array.from(studyChecks).filter((item) => item.checked).length;
    studyProgress.textContent = `학습 진행률: ${checkedCount}/${studyChecks.length}`;
}

function saveStudyChecks() {
    const checkedValues = Array.from(studyChecks)
        .filter((checkbox) => checkbox.checked)
        .map((checkbox) => checkbox.value);
    if (!writeStorage("studyChecks", JSON.stringify(checkedValues))) {
        showMessage(studyCompleteMessage, "학습 상태 저장에 실패했습니다.", "is-error");
    }
    updateStudyProgress();
}

function loadStudyChecks() {
    if (studyChecks.length === 0) return;
    try {
        const checkedValues = JSON.parse(readStorage("studyChecks", "[]"));
        if (!Array.isArray(checkedValues)) throw new Error("체크리스트 데이터가 올바르지 않습니다.");
        studyChecks.forEach((checkbox) => { checkbox.checked = checkedValues.includes(checkbox.value); });
    } catch (error) {
        console.error("체크리스트를 불러오지 못했습니다.", error);
    }
    updateStudyProgress();
}

function handleStudyComplete() {
    const checkedCount = Array.from(studyChecks).filter((item) => item.checked).length;
    if (checkedCount === studyChecks.length) {
        showMessage(studyCompleteMessage, "모든 학습 항목을 확인했습니다.", "is-saved");
    } else {
        showMessage(studyCompleteMessage, `${studyChecks.length - checkedCount}개 항목이 남아 있습니다.`);
    }
}

/* 모바일 메뉴: 버튼 상태와 실제 열림 상태를 함께 갱신 */
const mainNav = document.querySelector("#mainNav");
const menuToggle = document.querySelector("#menuToggle");
const mainMenu = document.querySelector("#mainMenu");

function setMenuOpen(isOpen) {
    if (!mainNav || !menuToggle) return;
    mainNav.classList.toggle("is-open", isOpen);
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.textContent = isOpen ? "메뉴 닫기" : "메뉴 열기";
}

if (menuToggle) {
    menuToggle.addEventListener("click", () => {
        setMenuOpen(menuToggle.getAttribute("aria-expanded") !== "true");
    });
}

if (mainNav) {
    mainNav.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && mainNav.classList.contains("is-open")) {
            setMenuOpen(false);
            menuToggle?.focus();
        }
    });
}

/* 메뉴 선택 상태와 브라우저 탭 제목 동기화 */
function updateCurrentNav() {
    const links = document.querySelectorAll(".main-nav a[href^='#']");
    if (!links.length) return;

    const currentHash = window.location.hash;
    let currentLink = null;

    links.forEach((link) => {
        const isCurrent = Boolean(currentHash) && link.getAttribute("href") === currentHash;
        link.classList.toggle("is-current", isCurrent);
        if (isCurrent) {
            link.setAttribute("aria-current", "page");
            currentLink = link;
        } else {
            link.removeAttribute("aria-current");
        }
    });

    const pageName = currentLink ? currentLink.textContent.trim() : "하루노트";
    document.title = currentLink ? `${pageName} | 하루노트` : "하루노트";
}

document.querySelectorAll(".main-nav a[href^='#']").forEach((link) => {
    link.addEventListener("click", () => {
        setMenuOpen(false);
        window.setTimeout(updateCurrentNav, 0);
    });
});
window.addEventListener("hashchange", updateCurrentNav);

/* 노트 목록, 필터, 삭제 및 결과 없음 안내 */
const noteList = document.querySelector("#dynamicNoteList");
const noteMessage = document.querySelector("#dynamicNoteMessage");
const noteResultCount = document.querySelector("#noteResultCount");
const filterButtons = Array.from(document.querySelectorAll(".filter-button"));
const showAllNotesButton = document.querySelector("#showAllNotesButton");

function readNotes() {
    const daily = JSON.parse(readStorage(DAILY_NOTES_KEY, "[]"));
    const legacy = JSON.parse(readStorage(LEGACY_NOTES_KEY, "[]"));
    return {
        daily: Array.isArray(daily) ? daily : [],
        legacy: Array.isArray(legacy) ? legacy : []
    };
}

function updateFilterButtons() {
    filterButtons.forEach((button) => {
        const active = button.dataset.filter === selectedFilter;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", String(active));
    });
}

function getFilteredNotes(notes) {
    const combined = [
        ...notes.daily.map((note) => ({ ...note, noteType: "daily" })),
        ...notes.legacy.map((note) => ({ ...note, noteType: "legacy", subject: "" }))
    ];
    if (selectedFilter === "subject") return combined.filter((note) => Boolean(String(note.subject || "").trim()));
    if (selectedFilter === "no-subject") return combined.filter((note) => !String(note.subject || "").trim());
    return combined;
}

function deleteNote(note) {
    const key = note.noteType === "daily" ? DAILY_NOTES_KEY : LEGACY_NOTES_KEY;
    try {
        const saved = JSON.parse(readStorage(key, "[]"));
        if (!Array.isArray(saved)) throw new Error("노트 목록 형식이 올바르지 않습니다.");
        const updated = saved.filter((item) => String(item.id) !== String(note.id));
        if (!writeStorage(key, JSON.stringify(updated))) throw new Error("저장 공간에 반영하지 못했습니다.");
        renderDynamicNotes();
        const activeFilter = filterButtons.find((button) => button.dataset.filter === selectedFilter);
        activeFilter?.focus();
        showMessage(noteMessage, "노트를 삭제했습니다. 필터를 이용해 다른 노트를 확인할 수 있습니다.", "is-saved");
    } catch (error) {
        console.error("노트 삭제 실패:", error);
        showMessage(noteMessage, "노트를 삭제하지 못했습니다. 다시 시도해 주세요.", "is-error");
    }
}

function createDeleteButton(note) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "note-delete-button";
    button.textContent = "노트 삭제";
    button.setAttribute("aria-label", `${note.title || "제목 없는 노트"} 삭제`);
    button.addEventListener("click", () => {
        const confirmed = window.confirm(`'${note.title || "제목 없는 노트"}'을(를) 삭제할까요?`);
        if (confirmed) deleteNote(note);
    });
    return button;
}

function createNoteCard(note) {
    const article = document.createElement("article");
    article.className = "note-item";
    const heading = document.createElement("h4");
    heading.textContent = note.title || "제목 없는 노트";
    article.appendChild(heading);

    if (note.noteType === "daily") {
        const subject = document.createElement("p");
        subject.textContent = note.subject ? `수업 주제: ${note.subject}` : "수업 주제 없음";
        const date = document.createElement("small");
        date.textContent = note.date ? `저장일: ${note.date}` : "";
        const sectionList = document.createElement("ol");
        sectionList.className = "saved-note-sections";
        (Array.isArray(note.sections) ? note.sections : []).forEach((section, index) => {
            const item = document.createElement("li");
            const sectionTitle = document.createElement("strong");
            const sectionContent = document.createElement("p");
            sectionTitle.textContent = `${index + 1}. ${section.title || "항목"}`;
            sectionContent.textContent = section.content || "";
            item.append(sectionTitle, sectionContent);
            sectionList.appendChild(item);
        });
        article.append(subject, date, sectionList);
    } else {
        const content = document.createElement("p");
        content.className = "note-preview";
        content.textContent = note.content || "";
        const date = document.createElement("small");
        date.textContent = note.updatedAt ? `최근 수정: ${note.updatedAt}` : "";
        article.append(content, date);
    }
    article.appendChild(createDeleteButton(note));
    return article;
}

function renderDynamicNotes() {
    if (!noteList) return;
    noteList.replaceChildren();

    let notes;
    try {
        notes = readNotes();
    } catch (error) {
        showMessage(noteMessage, "저장된 노트를 불러오지 못했습니다. 브라우저 저장 데이터를 확인해 주세요.", "is-error");
        if (noteResultCount) noteResultCount.textContent = "노트 목록을 불러오지 못했습니다.";
        return;
    }

    const allNotes = [...notes.daily, ...notes.legacy];
    const visibleNotes = getFilteredNotes(notes);

    if (noteResultCount) {
        noteResultCount.textContent = `${selectedFilter === "all" ? "전체" : selectedFilter === "subject" ? "주제 있음" : "주제 없음"} 노트 ${visibleNotes.length}개`;
    }

    if (allNotes.length === 0) {
        showMessage(noteMessage, "아직 작성한 노트가 없습니다. 새 노트를 작성해 보세요.");
        if (showAllNotesButton) showAllNotesButton.hidden = true;
        return;
    }

    if (visibleNotes.length === 0) {
        showMessage(noteMessage, "선택한 조건에 해당하는 노트가 없습니다. 전체 보기로 모든 노트를 확인할 수 있습니다.");
        if (showAllNotesButton) showAllNotesButton.hidden = false;
        return;
    }

    showMessage(noteMessage, `${visibleNotes.length}개의 노트를 표시하고 있습니다.`);
    if (showAllNotesButton) showAllNotesButton.hidden = true;
    visibleNotes.forEach((note) => noteList.appendChild(createNoteCard(note)));
}

filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
        selectedFilter = button.dataset.filter;
        updateFilterButtons();
        renderDynamicNotes();
    });
});

if (showAllNotesButton) {
    showAllNotesButton.addEventListener("click", () => {
        selectedFilter = "all";
        updateFilterButtons();
        renderDynamicNotes();
        filterButtons.find((button) => button.dataset.filter === "all")?.focus();
    });
}

/* 페이지별 이벤트 연결 */
if (themeButton) themeButton.addEventListener("click", handleThemeClick);
if (memoInput) memoInput.addEventListener("input", handleStudyMemoInput);
studyChecks.forEach((checkbox) => checkbox.addEventListener("change", saveStudyChecks));
if (studyCompleteButton) studyCompleteButton.addEventListener("click", handleStudyComplete);

window.addEventListener("pageshow", () => {
    renderDynamicNotes();
    updateCurrentNav();
});
window.addEventListener("storage", (event) => {
    if ([DAILY_NOTES_KEY, LEGACY_NOTES_KEY].includes(event.key)) renderDynamicNotes();
});

loadTheme();
loadStudyMemo();
loadStudyChecks();
updateFilterButtons();
renderDynamicNotes();
updateCurrentNav();
