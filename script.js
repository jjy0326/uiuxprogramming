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
const requestedFilter = new URLSearchParams(location.search).get("filter");
let selectedFilter = ["all", "subject", "no-subject"].includes(requestedFilter) ? requestedFilter : "all";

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
const filterButtons = Array.from(document.querySelectorAll(".filter-button[data-filter]"));
const noteSearch = document.querySelector("#noteSearch");
let searchTerm = new URLSearchParams(location.search).get("q") || "";
let notesExpanded = false;
if (noteSearch) noteSearch.value = searchTerm;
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


/* 4~14주차 교안 기반 추가 학습 노트:
   기존 사용자의 노트를 유지하면서 각 노트 ID가 없을 때만 추가합니다. */
function seedCourseSummaryNotes() {
    if (readStorage("harunoteCourseSeedV1") === "done") return;
    const courseNotes = [
        {
            id: "harunote-course-week04-responsive",
            title: "화면 크기에 따라 레이아웃 재구성하기",
            subject: "4주차 · HTML / CSS",
            date: "2026-12-11",
            sections: [
                { title: "뷰포트와 유연한 크기", content: "head에 viewport 메타 태그를 추가해 모바일 실제 화면 너비를 기준으로 표시한다. width: 100%와 max-width를 함께 사용하면 좁은 화면에서는 줄어들고 넓은 화면에서는 최대 크기를 유지한다." },
                { title: "Grid와 Flexbox", content: "CSS Grid의 repeat(auto-fit, minmax(260px, 1fr))를 사용하면 화면 너비에 따라 열을 자동 조정할 수 있다. 기존 flex-wrap 대신 Grid로 기능 카드 배치를 구성할 수 있다." },
                { title: "768px 미디어 쿼리", content: "@media (max-width: 768px)에서 내비게이션, 기능 카드, 입력 폼을 세로 1열로 배치하고 버튼 높이는 최소 48px를 확보한다." }
            ]
        },
        {
            id: "harunote-course-week05-javascript",
            title: "JavaScript로 사용자 행동에 반응하기",
            subject: "5주차 · JavaScript",
            date: "2026-12-11",
            sections: [
                { title: "스크립트 연결과 DOM 선택", content: "script.js를 body 닫기 태그 직전에 연결하면 DOM 생성 후 실행된다. document.querySelector('#id')로 폼, 입력창, 버튼, 안내 문구 요소를 선택한다." },
                { title: "변수와 조건문", content: "재할당하지 않는 요소에는 const, 상태가 변하는 값에는 let을 사용한다. === 연산자로 값과 자료형을 엄격하게 비교한다." },
                { title: "폼 제출 이벤트", content: "form의 submit 이벤트에서 event.preventDefault()로 기본 새로고침을 막는다. textContent, classList.add(), disabled 등을 이용해 화면 상태를 갱신한다." }
            ]
        },
        {
            id: "harunote-course-week06-events",
            title: "이벤트 처리와 동적 UI 구현",
            subject: "6주차 · JavaScript",
            date: "2026-12-11",
            sections: [
                { title: "상황별 이벤트", content: "버튼 클릭은 click, 실시간 텍스트 입력은 input, 체크박스나 선택 확정은 change, 폼 제출은 submit 이벤트를 사용한다." },
                { title: "상태 피드백", content: "textContent로 안내 문구를 바꾸고 classList의 add, remove, toggle로 스타일 클래스를 제어한다. disabled와 aria-live='polite'를 함께 활용한다." },
                { title: "탭 UI", content: "querySelectorAll()과 forEach()로 탭 버튼과 패널을 선택한다. 기존 is-active, aria-selected, hidden 상태를 초기화한 뒤 event.currentTarget의 data-target에 해당하는 패널만 표시한다." }
            ]
        },
        {
            id: "harunote-course-week07-userflow",
            title: "사용자 흐름과 인터랙션 시나리오",
            subject: "7주차 · JavaScript",
            date: "2026-12-11",
            sections: [
                { title: "5단계 사용자 과업", content: "대표 사용자 흐름은 진입 → 정보 입력 → 방식 선택 → 내용 확인 → 완료의 순서로 구성한다." },
                { title: "단계 전환과 입력 검증", content: "showStep()에서 steps.forEach()와 hidden 속성으로 현재 단계만 표시한다. trim()으로 빈 값을 검사하고 role='alert'와 has-error 클래스로 오류를 알린 뒤 focus()로 초점을 이동한다." },
                { title: "상태 유지와 초기화", content: "이전 단계로 돌아가거나 확인 팝업에서 취소하면 입력값을 유지한다. 다시 시작을 선택하면 모든 입력값과 오류 상태를 초기화한다." }
            ]
        },
        {
            id: "harunote-course-week09-form",
            title: "폼 UI와 입력 경험 설계",
            subject: "9주차 · HTML / JavaScript",
            date: "2026-12-11",
            sections: [
                { title: "폼 접근성 구조", content: "label의 for와 input의 id를 연결한다. aria-describedby로 도움말과 오류 메시지를 연결하고 form novalidate를 사용해 직접 검증한다." },
                { title: "실시간 입력 피드백", content: "input 이벤트에서 value.length로 현재 글자 수를 표시하고 조건 충족 여부에 따라 is-valid 클래스를 적용한다." },
                { title: "검증과 제출 상태", content: "검증 로직을 별도 함수로 분리하고 첫 오류 위치로 초점을 이동한다. 저장 중에는 버튼을 disabled로 설정하고 aria-busy를 적용해 중복 제출을 막으며, 실패하면 입력값을 유지한다." }
            ]
        },
        {
            id: "harunote-course-week10-navigation",
            title: "내비게이션 UI와 정보 탐색",
            subject: "10주차 · HTML / JavaScript",
            date: "2026-12-11",
            sections: [
                { title: "내비게이션과 현재 위치", content: "nav와 ul, li, a 요소로 메뉴를 구성한다. hashchange 이벤트에서 is-current 클래스와 aria-current='page'를 현재 위치에 맞게 동기화한다." },
                { title: "목록 필터링과 빈 상태", content: "getVisiblePlans()로 상태(all, active, cancelled)에 맞는 데이터만 필터링한다. 결과가 0개이면 emptyState 안내 문구를 표시한다." },
                { title: "반응형 접이식 메뉴", content: "좁은 화면에서는 menu-toggle 버튼으로 is-open 클래스와 aria-expanded를 전환한다. 메뉴 링크를 누르면 메뉴가 자동으로 닫히게 한다." }
            ]
        },
        {
            id: "harunote-course-week11-accessibility",
            title: "웹 접근성",
            subject: "11주차 · HTML / CSS",
            date: "2026-12-11",
            sections: [
                { title: "시각적 단서와 대체 텍스트", content: "선택 상태를 색상만으로 표현하지 않고 굵기와 밑줄을 함께 사용한다. 의미 있는 이미지에는 구체적인 alt 속성을 작성한다." },
                { title: "동적 제목과 버튼 이름", content: "메뉴 이동 시 document.title을 갱신한다. 아이콘 버튼에는 aria-label을 제공하고 숨겨진 입력 요소는 disabled 처리해 Tab 순서에서 제외한다." },
                { title: "키보드 내비게이션", content: "본문 바로가기 링크와 명확한 :focus-visible 외곽선을 제공한다. Escape 키로 모바일 메뉴를 닫고 토글 버튼으로 초점을 돌려준다." }
            ]
        },
        {
            id: "harunote-course-week12-components",
            title: "UI 컴포넌트와 반복 가능한 인터페이스 구조",
            subject: "12주차 · HTML / CSS / JavaScript",
            date: "2026-12-11",
            sections: [
                { title: "디자인 토큰", content: ":root에 --blue, --ink, --muted 등의 공통 색상 변수를 정의해 라이트·다크 모드에서 일관되게 관리한다." },
                { title: "컴포넌트 규칙", content: "기본 클래스(.button), 변형 클래스(.button-primary), 상태 선택자(:checked, :focus-visible)를 사용해 UI 규칙을 통일한다." },
                { title: "반응형 탐색과 카드 생성", content: "901px 이상에서는 왼쪽 250px 사이드바를 사용하고 601~900px 및 모바일에서는 상단 접이식 메뉴로 전환한다. createPlanCard()로 카드를 생성하고 data-action과 data-id로 동작을 구분한다." }
            ]
        },
        {
            id: "harunote-course-week14-usability",
            title: "사용성 개선과 웹페이지 완성",
            subject: "14주차 · JavaScript",
            date: "2026-12-11",
            sections: [
                { title: "초점 및 목록 표시 버그 수정", content: "'처음부터 입력하기'를 누르면 titleInput.focus()로 입력창에 초점을 이동한다. 저장 성공 후 currentFilter를 active로 바꾸고 필터 버튼의 is-active와 aria-pressed 상태를 동기화해 새 카드가 바로 보이게 한다." },
                { title: "좁은 화면 점검", content: "390px 화면에서 가로 스크롤이나 버튼 잘림 없이 세로 흐름으로 조작할 수 있는지 확인한다." },
                { title: "키보드·오류·복구 점검", content: "Tab과 Shift+Tab만으로 입력과 저장이 가능한지, 초점 테두리가 보이는지 확인한다. 빈 값 오류, 새로고침 후 작성 데이터 복원, 저장 실패 후 재시도 경로를 점검하고 README에 기록한다." }
            ]
        }
    ];

    try {
        const stored = JSON.parse(readStorage(DAILY_NOTES_KEY, "[]"));
        if (!Array.isArray(stored)) throw new Error("저장된 노트 목록 형식이 올바르지 않습니다.");
        const existingIds = new Set(stored.map((note) => String(note.id)));
        const missingNotes = courseNotes.filter((note) => !existingIds.has(note.id));
        if (missingNotes.length === 0) { writeStorage("harunoteCourseSeedV1", "done"); return; }
        const updated = [...stored, ...missingNotes];
        if (!writeStorage(DAILY_NOTES_KEY, JSON.stringify(updated))) {
            console.error("교안 요약 노트를 추가하지 못했습니다. 브라우저 저장 공간을 확인해 주세요.");
        } else { writeStorage("harunoteCourseSeedV1", "done"); }
    } catch (error) {
        console.error("교안 요약 노트를 추가하지 못했습니다.", error);
    }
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
    return combined.filter(note => {
        const hasSubject = Boolean(String(note.subject || "").trim());
        if (selectedFilter === "subject" && !hasSubject || selectedFilter === "no-subject" && hasSubject) return false;
        const text = [note.title, note.subject, note.content, ...(Array.isArray(note.sections) ? note.sections.flatMap(section => [section.title, section.content]) : [])].join(" ").toLowerCase();
        return searchTerm.trim().toLowerCase().split(/\s+/).every(word => text.includes(word));
    });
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

function createNoteCard(note) {
    const article = document.createElement("article");
    article.className = "note-item";
    article.classList.toggle("is-collapsed", !notesExpanded);
    const heading = document.createElement("h4");
    const link = document.createElement("a");
    const params = new URLSearchParams({ id: String(note.id), type: note.noteType, filter: selectedFilter, q: searchTerm });
    link.href = `note.html?${params}`;
    link.className = "note-title-link";
    link.textContent = note.title || "제목 없는 노트";
    heading.appendChild(link);
    const actions = document.createElement("div");
    actions.className = "note-buttons";
    const view = document.createElement("a");
    view.href = link.href;
    view.className = "note-view-link";
    view.textContent = "내용 보기";
    view.setAttribute("aria-label", `${link.textContent} 내용 보기`);
    const edit = document.createElement("a");
    edit.href = `newnote.html?${params}`;
    edit.className = "note-view-link";
    edit.textContent = "노트 수정";
    edit.setAttribute("aria-label", `${link.textContent} 노트 수정`);
    actions.append(view, edit, createDeleteButton(note));
    const details = document.createElement("div");
    details.className = "note-card-details";
    details.hidden = !notesExpanded;
    details.append(actions);
    article.append(heading, details);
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
        showMessage(noteMessage, "검색 또는 필터 조건에 해당하는 노트가 없습니다. 검색어를 바꾸거나 전체 보기를 눌러 주세요.");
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
        searchTerm = "";
        if (noteSearch) noteSearch.value = "";
        updateFilterButtons();
        renderDynamicNotes();
        filterButtons.find((button) => button.dataset.filter === "all")?.focus();
    });
}

noteSearch?.addEventListener("input", () => { searchTerm = noteSearch.value; renderDynamicNotes(); });
document.querySelector("#clearNoteSearch")?.addEventListener("click", () => { searchTerm = ""; noteSearch.value = ""; renderDynamicNotes(); noteSearch.focus(); });
function setNotesExpanded(value) {
    notesExpanded = value;
    document.querySelectorAll("#dynamicNoteList .note-item").forEach(card => {
        card.classList.toggle("is-collapsed", !value);
        card.querySelector(".note-card-details").hidden = !value;
    });
    for (const [id, active] of [["expandNotes", value], ["collapseNotes", !value]]) {
        const button = document.getElementById(id);
        button?.setAttribute("aria-pressed", String(active));
        button?.classList.toggle("is-active", active);
    }
}
document.querySelector("#expandNotes")?.addEventListener("click", () => setNotesExpanded(true));
document.querySelector("#collapseNotes")?.addEventListener("click", () => setNotesExpanded(false));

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
    if ([DAILY_NOTES_KEY, LEGACY_NOTES_KEY].includes(event.key)) renderDynamicNotes();
});

loadTheme();
loadStudyMemo();
loadStudyChecks();
seedInitialNotes();
seedCourseSummaryNotes();
updateFilterButtons();
renderDynamicNotes();
updateCurrentNav();
