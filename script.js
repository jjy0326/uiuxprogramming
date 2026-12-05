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
const FAVORITE_NOTES_KEY = "favoriteNotes";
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
const favoriteNoteList = document.querySelector("#favoriteNoteList");
const favoriteNoteMessage = document.querySelector("#favoriteNoteMessage");
const noteMessage = document.querySelector("#dynamicNoteMessage");
const noteResultCount = document.querySelector("#noteResultCount");
const filterButtons = Array.from(document.querySelectorAll(".filter-button"));
const showAllNotesButton = document.querySelector("#showAllNotesButton");

/* 첫 방문 기본 노트: 저장 키가 아직 없을 때만 1회 등록합니다.
   사용자가 노트를 모두 삭제한 경우에도 다시 생성되지 않습니다. */
function seedInitialNotes() {
    try {
        if (localStorage.getItem(DAILY_NOTES_KEY) !== null) return;
    } catch (error) {
        console.error("기본 노트 등록 여부를 확인하지 못했습니다.", error);
        return;
    }

    const initialNotes = [
        {
            id: "harunote-default-js-events",
            title: "JavaScript 이벤트와 이벤트 처리",
            subject: "JavaScript",
            date: "2026-11-30",
            sections: [
                { title: "이벤트란?", content: "이벤트는 사용자의 클릭, 키보드 입력, 마우스 이동 등 웹 페이지에서 발생하는 동작을 의미합니다." },
                { title: "이벤트 리스너", content: "addEventListener()를 사용하면 특정 요소에서 발생하는 이벤트를 감지하고 원하는 함수를 실행할 수 있습니다." },
                { title: "이벤트 객체", content: "이벤트 핸들러는 event 객체를 전달받을 수 있습니다. event.target으로 이벤트가 발생한 요소를 확인하고 preventDefault()로 기본 동작을 막을 수 있습니다." },
                { title: "활용 예시", content: "버튼 클릭 시 안내 문구를 표시하거나 입력값을 검사하는 등 사용자 조작에 따른 화면 변화를 구현할 수 있습니다." }
            ]
        },
        {
            id: "harunote-default-accessibility",
            title: "웹 접근성과 시맨틱 HTML",
            subject: "HTML / 웹 접근성",
            date: "2026-11-30",
            sections: [
                { title: "웹 접근성의 의미", content: "웹 접근성은 다양한 환경과 능력을 가진 사용자가 웹 콘텐츠와 기능을 이용할 수 있도록 만드는 것을 의미합니다." },
                { title: "시맨틱 HTML", content: "header, nav, main, section, article, footer 등 의미에 맞는 요소를 사용하면 문서 구조를 이해하기 쉬워집니다." },
                { title: "키보드 접근", content: "마우스 없이 Tab과 Shift+Tab으로 이동하고 Enter 또는 Space로 조작할 수 있어야 합니다. 초점 위치도 시각적으로 구분해야 합니다." },
                { title: "명확한 이름과 상태", content: "버튼은 기능을 알 수 있는 이름을 사용하고, 펼침 상태 등은 aria-expanded와 같은 속성으로 보조기술에 전달할 수 있습니다." }
            ]
        },
        {
            id: "harunote-default-ui-components",
            title: "UI 컴포넌트와 상태 관리",
            subject: "UI/UX 프로그래밍",
            date: "2026-11-30",
            sections: [
                { title: "UI 컴포넌트", content: "모달, 아코디언, 탭처럼 특정 목적과 동작을 가진 화면 요소를 UI 컴포넌트라고 합니다." },
                { title: "사용자 조작과 상태 변화", content: "버튼 클릭이나 키보드 조작에 따라 컴포넌트가 열리고 닫히거나 선택 항목과 표시 내용이 바뀌도록 구현합니다." },
                { title: "상태 표시", content: "현재 상태는 문구와 스타일로 구분하고, aria-expanded 또는 aria-selected 등의 속성으로도 전달할 수 있습니다." },
                { title: "재사용 가능한 구조", content: "공통 디자인은 CSS 클래스로 정리하고 반복 동작은 JavaScript 함수나 공통 이벤트 처리 방식으로 구성하면 유지보수가 쉬워집니다." }
            ]
        }
    ];

    writeStorage(DAILY_NOTES_KEY, JSON.stringify(initialNotes));
}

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
        const favoriteKey = getFavoriteKey(note);
        saveFavoriteKeys(readFavoriteKeys().filter((item) => item !== favoriteKey));
        renderDynamicNotes();
        const activeFilter = filterButtons.find((button) => button.dataset.filter === selectedFilter);
        activeFilter?.focus();
        showMessage(noteMessage, "노트를 삭제했습니다. 필터를 이용해 다른 노트를 확인할 수 있습니다.", "is-saved");
    } catch (error) {
        console.error("노트 삭제 실패:", error);
        showMessage(noteMessage, "노트를 삭제하지 못했습니다. 다시 시도해 주세요.", "is-error");
    }
}

const deleteNoteDialog = document.querySelector("#deleteNoteDialog");
const deleteTargetTitle = document.querySelector("#deleteTargetTitle");
const cancelDeleteButton = document.querySelector("#cancelDeleteButton");
const confirmDeleteButton = document.querySelector("#confirmDeleteButton");
let pendingDeleteNote = null;
let lastDeleteTrigger = null;

function openDeleteDialog(note, trigger) {
    if (!deleteNoteDialog || typeof deleteNoteDialog.showModal !== "function") {
        if (window.confirm(`'${note.title || "제목 없는 노트"}'을(를) 삭제할까요?`)) deleteNote(note);
        return;
    }
    pendingDeleteNote = note;
    lastDeleteTrigger = trigger;
    if (deleteTargetTitle) deleteTargetTitle.textContent = `삭제할 노트: ${note.title || "제목 없는 노트"}`;
    deleteNoteDialog.showModal();
    confirmDeleteButton?.focus();
}

function closeDeleteDialog() {
    if (deleteNoteDialog?.open) deleteNoteDialog.close();
    pendingDeleteNote = null;
    lastDeleteTrigger?.focus();
}

if (cancelDeleteButton) cancelDeleteButton.addEventListener("click", closeDeleteDialog);
if (confirmDeleteButton) {
    confirmDeleteButton.addEventListener("click", () => {
        if (pendingDeleteNote) deleteNote(pendingDeleteNote);
        if (deleteNoteDialog?.open) deleteNoteDialog.close();
        pendingDeleteNote = null;
        lastDeleteTrigger = null;
    });
}
if (deleteNoteDialog) {
    deleteNoteDialog.addEventListener("click", (event) => {
        if (event.target === deleteNoteDialog) closeDeleteDialog();
    });
    deleteNoteDialog.addEventListener("close", () => {
        if (lastDeleteTrigger?.isConnected) lastDeleteTrigger.focus();
        lastDeleteTrigger = null;
        pendingDeleteNote = null;
    });
}

function createDeleteButton(note) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "note-delete-button button-danger";
    button.textContent = "노트 삭제";
    button.setAttribute("aria-label", `${note.title || "제목 없는 노트"} 삭제 확인 창 열기`);
    button.addEventListener("click", () => openDeleteDialog(note, button));
    return button;
}

function getFavoriteKey(note) {
    return `${note.noteType}:${String(note.id)}`;
}

function readFavoriteKeys() {
    try {
        const saved = JSON.parse(readStorage(FAVORITE_NOTES_KEY, "[]"));
        return Array.isArray(saved) ? saved.map(String) : [];
    } catch (error) {
        console.error("즐겨찾기 목록을 불러오지 못했습니다.", error);
        return [];
    }
}

function saveFavoriteKeys(keys) {
    return writeStorage(FAVORITE_NOTES_KEY, JSON.stringify([...new Set(keys)]));
}

/* 기존 사용자의 즐겨찾기 데이터가 없을 때 첫 번째 노트를 기본 즐겨찾기로 등록합니다. */
function seedFirstFavorite() {
    if (readStorage(FAVORITE_NOTES_KEY, null) !== null) return;
    try {
        const notes = readNotes();
        const firstDaily = notes.daily[0];
        const firstLegacy = notes.legacy[0];
        const firstNote = firstDaily
            ? { ...firstDaily, noteType: "daily" }
            : firstLegacy ? { ...firstLegacy, noteType: "legacy" } : null;
        if (firstNote) saveFavoriteKeys([getFavoriteKey(firstNote)]);
        else saveFavoriteKeys([]);
    } catch (error) {
        console.error("기본 즐겨찾기를 등록하지 못했습니다.", error);
    }
}

function toggleFavorite(note) {
    const key = getFavoriteKey(note);
    const favorites = readFavoriteKeys();
    const updated = favorites.includes(key)
        ? favorites.filter((item) => item !== key)
        : [...favorites, key];
    if (!saveFavoriteKeys(updated)) {
        showMessage(favoriteNoteMessage, "즐겨찾기 상태를 저장하지 못했습니다.", "is-error");
        return;
    }
    renderDynamicNotes();
}

function createFavoriteButton(note) {
    const isFavorite = readFavoriteKeys().includes(getFavoriteKey(note));
    const button = document.createElement("button");
    button.type = "button";
    button.className = "note-favorite-button";
    button.textContent = isFavorite ? "★ 즐겨찾기 해제" : "☆ 즐겨찾기 추가";
    button.setAttribute("aria-pressed", String(isFavorite));
    button.setAttribute("aria-label", `${note.title || "제목 없는 노트"} ${isFavorite ? "즐겨찾기 해제" : "즐겨찾기 추가"}`);
    button.addEventListener("click", () => toggleFavorite(note));
    return button;
}

function renderFavoriteNotes(notes) {
    if (!favoriteNoteList) return;
    favoriteNoteList.replaceChildren();
    const favoriteKeys = readFavoriteKeys();
    const allNotes = [
        ...notes.daily.map((note) => ({ ...note, noteType: "daily" })),
        ...notes.legacy.map((note) => ({ ...note, noteType: "legacy", subject: "" }))
    ];
    const favorites = allNotes.filter((note) => favoriteKeys.includes(getFavoriteKey(note)));

    if (favorites.length === 0) {
        showMessage(favoriteNoteMessage, "즐겨찾기한 노트가 없습니다. 아래 저장된 노트에서 ☆ 버튼을 눌러 추가해 보세요.");
        return;
    }
    showMessage(favoriteNoteMessage, `즐겨찾기 ${favorites.length}개`);
    favorites.forEach((note) => favoriteNoteList.appendChild(createNoteCard(note, true)));
}

function createNoteCard(note, isFavoriteArea = false) {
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
    article.appendChild(createFavoriteButton(note));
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
    renderFavoriteNotes(notes);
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

/* 아코디언: 버튼의 aria-expanded와 패널 표시 상태를 함께 변경 */
function setAccordionOpen(button, isOpen) {
    const panelId = button.getAttribute("aria-controls");
    const panel = panelId ? document.getElementById(panelId) : null;
    if (!panel) return;
    button.setAttribute("aria-expanded", String(isOpen));
    panel.hidden = !isOpen;
    button.closest(".accordion-item")?.classList.toggle("is-open", isOpen);
}

document.querySelectorAll(".accordion-trigger").forEach((button) => {
    button.addEventListener("click", () => {
        const isOpen = button.getAttribute("aria-expanded") === "true";
        setAccordionOpen(button, !isOpen);
    });
});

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
    if ([DAILY_NOTES_KEY, LEGACY_NOTES_KEY, FAVORITE_NOTES_KEY].includes(event.key)) renderDynamicNotes();
});

loadTheme();
loadStudyMemo();
loadStudyChecks();
seedInitialNotes();
seedFirstFavorite();
updateFilterButtons();
renderDynamicNotes();
updateCurrentNav();
