document.addEventListener('DOMContentLoaded', () => {
  const toggleViewBtn = document.getElementById('toggleViewBtn');
  const toggleIconContainer = document.getElementById('toggleIconContainer');
  const toggleBtnText = document.getElementById('toggleBtnText');
  const dashboardView = document.getElementById('dashboardView');
  const addPromptView = document.getElementById('addPromptView');

  const titleInput = document.getElementById('promptTitleInput');
  const contentInput = document.getElementById('promptContentInput');
  const savePromptBtn = document.getElementById('savePromptBtn');
  const saveIconContainer = document.getElementById('saveIconContainer');
  const saveBtnText = document.getElementById('saveBtnText');
  const discardPromptBtn = document.getElementById('discardPromptBtn');

  const promptFeed = document.getElementById('promptFeed');
  const emptyState = document.getElementById('emptyState');

  let localPrompts = [];

  const plusIconSvg = `<svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M7 1V13M1 7H13" stroke="#EEEDFF" stroke-width="2" stroke-linecap="round"/></svg>`;
  const crossIconSvg = `<svg width="12" height="12" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M1 1L13 13M13 1L1 13" stroke="#EEEDFF" stroke-width="2" stroke-linecap="round"/></svg>`;
  const saveIconSvg = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>`;
  const checkIconSvg = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`;

  function loadPrompts() {
    chrome.storage.local.get({ prompts: [] }, (data) => {
      localPrompts = data.prompts || [];
      renderFeed();
    });
  }

  function renderFeed() {
    if (!promptFeed) return;
    promptFeed.innerHTML = '';
    
    if (localPrompts.length === 0) {
      if (emptyState) emptyState.classList.remove('hidden');
      promptFeed.classList.add('hidden');
      return;
    }
    
    if (emptyState) emptyState.classList.add('hidden');
    promptFeed.classList.remove('hidden');

    localPrompts.slice().reverse().forEach((prompt) => {
      const card = document.createElement('div');
      card.className = 'prompt-card';
      card.innerHTML = `
        <div class="card-header">
          <div class="card-title">${escapeHtml(prompt.title)}</div>
        </div>
        <div class="card-body">${escapeHtml(prompt.content)}</div>
        <div class="card-footer">
          <div class="actions-cluster">
            <button class="btn-copy" data-id="${prompt.id}">Copy</button>
            <button class="btn-delete" data-id="${prompt.id}">Delete</button>
          </div>
          <div class="card-timestamp">${getRelativeTime(prompt.timestamp)}</div>
        </div>
      `;
      promptFeed.appendChild(card);
    });
  }

  if (toggleViewBtn) {
    toggleViewBtn.addEventListener('click', () => {
      if (addPromptView && addPromptView.classList.contains('hidden')) {
        switchToFormView();
      } else {
        switchToDashboardView();
      }
    });
  }

  function switchToFormView() {
    if (addPromptView) addPromptView.classList.remove('hidden');
    if (dashboardView) dashboardView.classList.add('hidden');
    if (toggleViewBtn) toggleViewBtn.classList.add('active-state');
    if (toggleIconContainer) toggleIconContainer.innerHTML = crossIconSvg;
    if (toggleBtnText) toggleBtnText.textContent = 'Close';
    if (titleInput) titleInput.focus();
  }

  function switchToDashboardView() {
    if (addPromptView) addPromptView.classList.add('hidden');
    if (dashboardView) dashboardView.classList.remove('hidden');
    if (toggleViewBtn) toggleViewBtn.classList.remove('active-state');
    if (toggleIconContainer) toggleIconContainer.innerHTML = plusIconSvg;
    if (toggleBtnText) toggleBtnText.textContent = 'Add';
    clearFormFields();
  }

  function clearFormFields() {
    if (titleInput) titleInput.value = '';
    if (contentInput) contentInput.value = '';
    if (savePromptBtn) savePromptBtn.classList.remove('saved-state');
    if (saveIconContainer) saveIconContainer.innerHTML = saveIconSvg;
    if (saveBtnText) saveBtnText.textContent = 'Save';
  }

  if (savePromptBtn) {
    savePromptBtn.addEventListener('click', () => {
      const title = titleInput ? titleInput.value.trim() : '';
      const content = contentInput ? contentInput.value.trim() : '';

      if (!title || !content) return;

      const newPrompt = {
        id: Date.now(),
        title: title,
        content: content,
        timestamp: Date.now()
      };

      localPrompts.push(newPrompt);

      chrome.storage.local.set({ prompts: localPrompts }, () => {
        if (savePromptBtn) savePromptBtn.classList.add('saved-state');
        if (saveIconContainer) saveIconContainer.innerHTML = checkIconSvg;
        if (saveBtnText) saveBtnText.textContent = 'Saved';

        setTimeout(() => {
          switchToDashboardView();
          renderFeed();
        }, 700);
      });
    });
  }

  if (discardPromptBtn) {
    discardPromptBtn.addEventListener('click', () => {
      switchToDashboardView();
    });
  }

  if (promptFeed) {
    promptFeed.addEventListener('click', (e) => {
      const target = e.target;
      const promptId = parseInt(target.getAttribute('data-id'), 10);
      if (!promptId) return;

      if (target.classList.contains('btn-copy')) {
        const match = localPrompts.find(p => p.id === promptId);
        if (match) {
          navigator.clipboard.writeText(match.content).then(() => {
            const originalText = target.textContent;
            target.textContent = 'Copied ✓';
            setTimeout(() => { target.textContent = originalText; }, 1200);
          });
        }
      }

      if (target.classList.contains('btn-delete')) {
        localPrompts = localPrompts.filter(p => p.id !== promptId);
        chrome.storage.local.set({ prompts: localPrompts }, () => {
          renderFeed();
        });
      }
    });
  }

  function escapeHtml(text) {
    if (!text) return '';
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function getRelativeTime(epochMs) {
    if (!epochMs) return '';
    const elapsedSeconds = Math.floor((Date.now() - epochMs) / 1000);
    if (elapsedSeconds < 60) return 'Just now';
    const mins = Math.floor(elapsedSeconds / 60);
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  }

  loadPrompts();
});