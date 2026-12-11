"use strict";
const detailParams = new URLSearchParams(location.search);
const detailArticle = document.querySelector("#noteDetail");
const detailMessage = document.querySelector("#detailMessage");
const detailFilter = detailParams.get("filter");
if (["all", "subject", "no-subject"].includes(detailFilter)) {
    document.querySelector("#backToNotes").href = `index.html?${new URLSearchParams({filter: detailFilter, q: detailParams.get("q") || ""})}#noteListSection`;
}
function renderNoteDetail() {
    detailArticle.replaceChildren();
    detailArticle.hidden = true;
    try {
        const id = document.body.dataset.noteId || detailParams.get("id");
        const type = document.body.dataset.noteId ? "daily" : detailParams.get("type");
        const notes = readNotes();
        const note = id && ["daily", "legacy"].includes(type) ? notes[type].find(item => String(item.id) === id) : null;
        if (!note) {
            detailMessage.textContent = "노트를 찾을 수 없습니다. 목록으로 돌아가 다른 노트를 선택해 주세요.";
            return;
        }
        const title = note.title || "제목 없는 노트";
        document.title = `${title} | 하루노트`;
        const heading = document.createElement("h3");
        heading.textContent = title;
        const subject = document.createElement("p");
        subject.textContent = note.subject ? `수업 주제: ${note.subject}` : "수업 주제 없음";
        const date = document.createElement("small");
        date.textContent = note.date ? `저장일: ${note.date}` : note.updatedAt ? `최근 수정: ${note.updatedAt}` : "";
        detailArticle.append(heading, subject, date);
        if (type === "daily") {
            const list = document.createElement("ol");
            list.className = "saved-note-sections";
            for (const section of Array.isArray(note.sections) ? note.sections : []) {
                const item = document.createElement("li");
                const label = document.createElement("strong");
                label.textContent = section.title || "항목";
                const content = document.createElement("p");
                content.textContent = section.content || "";
                item.append(label, content);
                list.append(item);
            }
            detailArticle.append(list);
        } else {
            const content = document.createElement("p");
            content.textContent = note.content || "";
            detailArticle.append(content);
        }
        detailMessage.textContent = "";
        detailArticle.hidden = false;
    } catch (error) {
        detailMessage.textContent = "노트를 불러오지 못했습니다. 목록으로 돌아가 다시 시도해 주세요.";
    }
}
renderNoteDetail();
window.addEventListener("pageshow", renderNoteDetail);
window.addEventListener("storage", event => {
    if ([DAILY_NOTES_KEY, LEGACY_NOTES_KEY].includes(event.key)) renderNoteDetail();
});
