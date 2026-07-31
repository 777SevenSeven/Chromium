// =========================================================================
// BACKGROUND.JS - V8.5 (Preferência Contextual Persistente)
// =========================================================================

console.log("DevTools Enabler carregou");
console.log({
    chrome: typeof chrome !== 'undefined' ? chrome : 'undefined',
    runtime: typeof chrome !== 'undefined' ? chrome.runtime : 'undefined',
    onMessage: typeof chrome !== 'undefined' && chrome.runtime ? chrome.runtime.onMessage : 'undefined'
});

function isSupportedPage(url) {
  if (!url) return false;
  const unsupportedPrefixes = [
    'chrome://',
    'chrome-extension://',
    'edge://',
    'about:',
    'https://chrome.google.com/webstore',
    'https://addons.mozilla.org'
  ];
  for (const prefix of unsupportedPrefixes) {
    if (url.startsWith(prefix)) return false;
  }
  return true;
}

function setVisualState(tabId, isOn) {
  const iconPrefix = isOn ? "IconeON" : "IconeOFF";
  const titleText = isOn ? "Restauração ativa neste site" : "DevTools Enabler";
  chrome.action.setIcon({
    path: {
      "16": `src/icons/${iconPrefix}-16.png`,
      "32": `src/icons/${iconPrefix}-32.png`,
      "48": `src/icons/${iconPrefix}-48.png`,
      "128": `src/icons/${iconPrefix}-128.png`
    },
    tabId: tabId
  });
  chrome.action.setTitle({ title: titleText, tabId: tabId });
}

// Retorna se o domínio está ativado
async function isDomainEnabled(hostname) {
  if (!hostname) return false;
  hostname = hostname.replace(/^www\./, "");
  const data = await chrome.storage.local.get('enabledSites');
  const enabledSites = data.enabledSites || {};
  return !!enabledSites[hostname];
}

// Salva preferência do domínio
async function setDomainState(hostname, isEnabled) {
  if (!hostname) return;
  hostname = hostname.replace(/^www\./, "");
  const data = await chrome.storage.local.get('enabledSites');
  const enabledSites = data.enabledSites || {};
  if (isEnabled) {
    enabledSites[hostname] = true;
  } else {
    delete enabledSites[hostname];
  }
  await chrome.storage.local.set({ enabledSites });
}

// Logs continuam sendo gerenciados por sessão/aba
async function getTabLogs(tabId) {
  const data = await chrome.storage.session.get('tabLogs');
  const tabLogs = data.tabLogs || {};
  return tabLogs[tabId] || [];
}

async function addTabLog(tabId, logEntry) {
  const data = await chrome.storage.session.get('tabLogs');
  const tabLogs = data.tabLogs || {};
  if (!tabLogs[tabId]) tabLogs[tabId] = [];
  tabLogs[tabId].push(logEntry);
  if (tabLogs[tabId].length > 50) tabLogs[tabId].shift(); // Limite de 50
  await chrome.storage.session.set({ tabLogs });
}

async function clearTabLogs(tabId) {
  const data = await chrome.storage.session.get('tabLogs');
  const tabLogs = data.tabLogs || {};
  delete tabLogs[tabId];
  await chrome.storage.session.set({ tabLogs });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "FINISH_ONBOARDING") {
    chrome.storage.local.set({ hasCompletedOnboarding: true });
    if (message.tabId && message.hostname) {
      setDomainState(message.hostname, true).then(() => {
        chrome.tabs.reload(message.tabId); // Reload aplica a injeção
      });
    }
    return;
  }

  if (message.action === "LOG_ACTIVITY") {
    if (sender.tab) {
      addTabLog(sender.tab.id, {
        event: message.event,
        time: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})
      });
    }
    return;
  }

  if (message.action === "GET_STATE") {
    isDomainEnabled(message.hostname).then(enabled => {
      getTabLogs(message.tabId).then(logs => {
        sendResponse({ enabled, logs });
      });
    });
    return true; // Async
  }

  if (message.action === "TOGGLE_SITE") {
    setDomainState(message.hostname, message.enabled).then(() => {
      if (message.enabled) {
        // Se ativou, recarrega para injetar no ambiente mais puro possível
        chrome.tabs.reload(message.tabId, () => {
          sendResponse({ success: true });
        });
      } else {
        // Se desativou, não recarrega (destrutivo). Apenas cancela a flag ativa e altera UI
        setVisualState(message.tabId, false);
        try {
          chrome.scripting.executeScript({
            target: { tabId: message.tabId },
            world: "MAIN",
            func: () => { window.__devtools_enabler_active = false; }
          });
        } catch (e) {}
        sendResponse({ success: true });
      }
    });
    return true; // Async
  }
});

chrome.tabs.onRemoved.addListener(async (tabId) => {
  await clearTabLogs(tabId);
});

async function injectProtection(tabId) {
  try {
    await chrome.scripting.executeScript({
      target: { tabId: tabId },
      files: ["isolated.js"],
      world: "ISOLATED",
      injectImmediately: true
    });

    await chrome.scripting.executeScript({
      target: { tabId: tabId },
      files: ["inject.js"],
      world: "MAIN",
      injectImmediately: true
    });
    console.log(`🟢 [V8.5] Restoration ativada na aba ${tabId}.`);
  } catch (err) {
    console.error("Erro na injeção V8.5:", err);
  }
}

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status === 'loading') {
    if (!isSupportedPage(tab.url)) {
      setVisualState(tabId, false);
      return;
    }
    
    try {
      const urlObj = new URL(tab.url);
      const enabled = await isDomainEnabled(urlObj.hostname);
      
      if (enabled) {
        setVisualState(tabId, true);
        await injectProtection(tabId);
      } else {
        setVisualState(tabId, false);
      }
    } catch(e) {
      setVisualState(tabId, false);
    }
  }
});

// Inicializa a limpeza de sessão ao instalar
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.session.set({ tabLogs: {} });
});