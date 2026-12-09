importScripts('core/state.js');

const reportUrl = 'https://solar.feutech.edu.ph/student/grades';
const popupUrl = chrome.runtime.getURL('src/popup/popup.html');
let writes = Promise.resolve();

chrome.runtime.onMessage.addListener((message, sender, respond) => {
    const isCapture = message?.type === 'capture' && sender.frameId === 0 && sender.url?.split(/[?#]/, 1)[0] === reportUrl;
    const isPopup = sender.url === popupUrl;
    const isSelection = isPopup && message?.type === 'selectTerm';
    const isDraft = isPopup && message?.type === 'saveDraft';
    if (!isCapture && !isSelection && !isDraft) return;

    const at = new Date().toISOString();
    const operation = writes.then(async () => {
        const { [STORAGE_KEY]: state = {} } = await chrome.storage.local.get(STORAGE_KEY);
        let next;
        if (isCapture) {
            next = applyCapture(state, message.result, at);
        } else if (isSelection) {
            next = selectTerm(state, message.key);
        } else {
            next = applyDraft(state, message.draft === null ? null : { ...message.draft, updatedAt: at });
        }
        await chrome.storage.local.set({ [STORAGE_KEY]: next });
    });
    writes = operation.catch(() => {});
    operation.then(() => respond({ ok: true }), error => respond({ ok: false, error: error.message }));
    return true;
});

function selectTerm(state, key) {
    if (!state.terms || !Object.hasOwn(state.terms, key)) throw new Error('That term is no longer available.');
    return { ...state, ui: { ...state.ui, selectedGpaTermKey: key } };
}
