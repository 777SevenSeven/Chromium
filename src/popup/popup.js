document.addEventListener('DOMContentLoaded', async () => {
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
    if (eventName === 'contextmenu') return "Tentativa de bloquear clique direito recusada";
    if (eventName === 'keydown') return "Tentativa de bloquear F12 recusada";
    if (['selectstart', 'copy', 'paste'].includes(eventName)) return "Tentativa de bloquear cópia recusada";
    return `Tentativa de bloqueio recusada (${eventName})`;
  }

  function getTechnicalTooltip(eventName) {
    if (eventName === 'contextmenu') return "Evento: contextmenu\nMétodo interceptado: event.preventDefault()";
    if (eventName === 'keydown') return "Evento: keydown (F12 / Ctrl+Shift+I)\nMétodo interceptado: event.preventDefault()";
    return `Evento: ${eventName}\nInterceptado: preventDefault()`;
  }

  // Pega a aba atual
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (!tabs || tabs.length === 0) return;
    const tab = tabs[0];
    currentTabId = tab.id;
    
    try {
      // Normaliza removendo www.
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
      
      // Onboarding check if turning ON
      if (newState) {
        const data = await chrome.storage.local.get('hasCompletedOnboarding');
        if (!data.hasCompletedOnboarding) {
          chrome.tabs.create({ url: chrome.runtime.getURL(`src/onboarding/onboarding.html?tabId=${currentTabId}&hostname=${currentHostname}`) });
          window.close();
          return;
        }
      }

      // Envia TOGGLE pro background
      toggleBtn.disabled = true;
      chrome.runtime.sendMessage({ action: "TOGGLE_SITE", tabId: currentTabId, hostname: currentHostname, enabled: newState }, () => {
        if (newState) {
          window.close(); // Se ativou, injeta e o usuário pode continuar usando
        } else {
          // Se desativou, atualiza a UI localmente para mostrar o aviso
          updateUI(false, null, true);
          toggleBtn.disabled = false;
        }
      });
    });
  });

  function updateUI(isEnabled, logs, showRefreshWarning = false) {
    const statusWarn = document.getElementById('status-warn');
    if (statusWarn) statusWarn.remove(); // Remove aviso antigo se houver

    const toggleBtn = document.getElementById('toggle-site-btn');

    if (isEnabled) {
      toggleBtn.textContent = "ON";
      toggleBtn.classList.add('on');
      toggleBtn.classList.remove('off');
    } else {
      toggleBtn.textContent = "OFF";
      toggleBtn.classList.add('off');
      toggleBtn.classList.remove('on');

      if (showRefreshWarning) {
        const warn = document.createElement('div');
        warn.id = 'status-warn';
        warn.style.fontSize = '11px';
        warn.style.color = '#94a3b8';
        warn.style.marginTop = '8px';
        warn.textContent = "Atualize a página (F5) para restaurar o comportamento original do site.";
        document.querySelector('.domain').appendChild(warn);
      }
    }

    activityLog.innerHTML = '';
    const logTitle = document.querySelector('.log-title');
    
    if (!isEnabled) {
      if (logTitle) logTitle.style.display = 'none';
      activityLog.innerHTML = '<div class="empty-log" style="line-height: 1.5; margin-top: 8px;">A restauração está desativada.<br>Ative no topo para monitorar e impedir bloqueios neste site.</div>';
      return;
    }

    if (logTitle) logTitle.style.display = 'block';

    if (!logs || logs.length === 0) {
      activityLog.innerHTML = '<div class="empty-log">Aguardando a primeira tentativa de bloqueio...</div>';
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
