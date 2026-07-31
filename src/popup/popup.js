document.addEventListener('DOMContentLoaded', async () => {
  // Inicializa i18n
  document.querySelectorAll('[data-i18n]').forEach(el => {
    el.textContent = chrome.i18n.getMessage(el.getAttribute('data-i18n'));
  });
  document.querySelectorAll('[data-i18n-html]').forEach(el => {
    el.innerHTML = chrome.i18n.getMessage(el.getAttribute('data-i18n-html'));
  });

  const domainName = document.getElementById('domain-name');
  const activityLog = document.getElementById('activity-log');

  let currentHostname = "Aba Interna";
  let currentTabId = null;

  // Icones SVG Minimalistas
  const svgMouse = `<svg viewBox="0 0 24 24"><path d="M13 2v8h8c0-4.42-3.58-8-8-8zm-2 0c-4.42 0-8 3.58-8 8v4h8V2zm0 14H3v4c0 4.42 3.58 8 8 8v-12zm2 0v12c4.42 0 8-3.58 8-8v-4h-8z"/></svg>`;
  const svgKey = `<svg viewBox="0 0 24 24"><path d="M20 5H4c-1.1 0-1.99.9-1.99 2L2 17c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm-9 3h2v2h-2V8zm0 3h2v2h-2v-2zM8 8h2v2H8V8zm0 3h2v2H8v-2zm-1 2H5v-2h2v2zm0-3H5V8h2v2zm9 7H8v-2h8v2zm0-4h-2v-2h2v2zm0-3h-2V8h2v2zm3 3h-2v-2h2v2zm0-3h-2V8h2v2z"/></svg>`;
  const svgText = `<svg viewBox="0 0 24 24"><path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/></svg>`;

  function getIcon(eventName) {
    if (eventName === 'contextmenu') return svgMouse;
    if (eventName === 'keydown') return svgKey;
    if (['selectstart', 'copy', 'paste'].includes(eventName)) return svgText;
    return svgMouse; // Default
  }

  function getHumanLabel(eventName) {
    if (eventName === 'contextmenu') return chrome.i18n.getMessage("eventContextMenu");
    if (eventName === 'keydown') return chrome.i18n.getMessage("eventKeyDown");
    if (['selectstart', 'copy', 'paste'].includes(eventName)) return chrome.i18n.getMessage("eventCopy");
    return chrome.i18n.getMessage("eventGeneric", [eventName]);
  }

  function getTechnicalTooltip(eventName) {
    if (eventName === 'contextmenu') return chrome.i18n.getMessage("tooltipContextMenu");
    if (eventName === 'keydown') return chrome.i18n.getMessage("tooltipKeyDown");
    return chrome.i18n.getMessage("tooltipGeneric", [eventName]);
  }

  // Pega a aba atual
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (!tabs || tabs.length === 0) return;
    const tab = tabs[0];
    currentTabId = tab.id;
    
    try {
      currentHostname = new URL(tab.url).hostname.replace(/^www\./, "");
    } catch(e) {}
    
    domainName.textContent = currentHostname;

    chrome.runtime.sendMessage({ action: "GET_STATE", tabId: currentTabId, hostname: currentHostname }, (state) => {
      updateUI(state.enabled, state.logs);
    });

    const toggleBtn = document.getElementById('toggle-site-btn');

    toggleBtn.addEventListener('click', async () => {
      const isCurrentlyEnabled = toggleBtn.classList.contains('on');
      const newState = !isCurrentlyEnabled;

      toggleBtn.disabled = true;
      chrome.runtime.sendMessage({ action: "TOGGLE_SITE", tabId: currentTabId, hostname: currentHostname, enabled: newState }, () => {
        if (newState) {
          window.close();
        } else {
          updateUI(false, null, true);
          toggleBtn.disabled = false;
        }
      });
    });
  });

  function updateUI(isEnabled, logs, showRefreshWarning = false) {
    const statusWarn = document.getElementById('status-warn');
    if (statusWarn) statusWarn.remove();

    const toggleBtn = document.getElementById('toggle-site-btn');

    if (isEnabled) {
      toggleBtn.textContent = chrome.i18n.getMessage("popupToggleOn");
      toggleBtn.classList.add('on');
      toggleBtn.classList.remove('off');
    } else {
      toggleBtn.textContent = chrome.i18n.getMessage("popupToggleOff");
      toggleBtn.classList.add('off');
      toggleBtn.classList.remove('on');

      if (showRefreshWarning) {
        const warn = document.createElement('div');
        warn.id = 'status-warn';
        warn.style.fontSize = '11px';
        warn.style.color = '#94a3b8';
        warn.style.marginTop = '8px';
        warn.textContent = chrome.i18n.getMessage("popupRefreshWarning");
        document.querySelector('.domain').appendChild(warn);
      }
    }

    activityLog.innerHTML = '';
    const logTitle = document.querySelector('.log-title');
    
    if (!isEnabled) {
      if (logTitle) logTitle.style.display = 'none';
      const emptyDiv = document.createElement('div');
      emptyDiv.className = 'empty-log';
      emptyDiv.style.lineHeight = '1.5';
      emptyDiv.style.marginTop = '8px';
      emptyDiv.innerHTML = chrome.i18n.getMessage("popupEmptyLogDisabled");
      activityLog.appendChild(emptyDiv);
      return;
    }

    if (logTitle) logTitle.style.display = 'block';

    if (!logs || logs.length === 0) {
      const emptyDiv = document.createElement('div');
      emptyDiv.className = 'empty-log';
      emptyDiv.textContent = chrome.i18n.getMessage("popupEmptyLogWaiting");
      activityLog.appendChild(emptyDiv);
      return;
    }

    // O log mais recente no topo
    const reversedLogs = [...logs].reverse();

    reversedLogs.forEach(log => {
      const el = document.createElement('div');
      el.className = 'log-item';
      // Tooltip nativo (Progressive disclosure)
      el.title = getTechnicalTooltip(log.event);
      
      el.innerHTML = `
        <div class="log-icon">${getIcon(log.event)}</div>
        <div class="log-content">
          <div class="log-text">${getHumanLabel(log.event)}</div>
          <div class="log-time">${log.time}</div>
        </div>
      `;
      activityLog.appendChild(el);
    });
  }
});
