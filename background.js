// =========================================================================
// BACKGROUND.JS - V7.2 (Blindagem Definitiva com Reload no OFF)
// =========================================================================
const version = "1.3";
let activeTabs = {};

function setVisualState(tabId, isOn) {
  const state = isOn ? "ON" : "OFF";
  const iconPrefix = isOn ? "IconeON" : "IconeOFF";
  
  chrome.action.setIcon({
    path: {
      "16": `src/icons/${iconPrefix}-16.png`,
      "32": `src/icons/${iconPrefix}-32.png`,
      "48": `src/icons/${iconPrefix}-48.png`,
      "128": `src/icons/${iconPrefix}-128.png`
    },
    tabId: tabId
  });
  
  const titleKey = isOn ? "titleActive" : "titleInactive";
  chrome.action.setTitle({ title: chrome.i18n.getMessage(titleKey), tabId: tabId });
  chrome.action.setBadgeText({ text: "", tabId: tabId });
}

// 1. Monitora a aba para reinjetar a blindagem NO LOADING (Apenas se estiver ON)
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (activeTabs[tabId]) {
    setVisualState(tabId, true);

    if (changeInfo.status === 'loading') {
      try {
        await chrome.scripting.executeScript({
          target: { tabId: tabId },
          files: ["inject.js"],
          world: "MAIN",
          injectImmediately: true
        });
        console.log(`🟢 [Blindagem V7.2] Injetada com sucesso na aba ${tabId}.`);
      } catch (err) {
        console.error("Erro na injeção instantânea:", err);
      }
    }
  }
});

// 2. Controle de Clique no Ícone (Ativar / Desativar)
chrome.action.onClicked.addListener((tab) => {
  const tabId = tab.id;
  const debuggee = { tabId: tabId };

  if (activeTabs[tabId]) {
    // --- DESATIVAR (OFF) ---
    chrome.debugger.detach(debuggee, () => {
      delete activeTabs[tabId];
      setVisualState(tabId, false);
      console.log(`🔴 [V7.2] Debugger desanexado. Recarregando aba para limpar memória...`);
      // ⚡ O SEGREDO: Recarrega a aba sem a extensão injetar nada. O site volta a bloquear o F12!
      chrome.tabs.reload(tabId); 
    });
  } else {
    // --- ATIVAR (ON) ---
    chrome.debugger.attach(debuggee, version, () => {
      if (chrome.runtime.lastError) {
        console.error(chrome.runtime.lastError.message);
        return;
      }
      activeTabs[tabId] = true;
      setVisualState(tabId, true);
      console.log(`🟢 [V7.2] Debugger anexado à aba ${tabId}.`);

      chrome.debugger.sendCommand(debuggee, "Debugger.enable", {}, () => {
        if (chrome.runtime.lastError) {
          console.error(chrome.runtime.lastError.message);
        } else {
          setVisualState(tabId, true); 
          chrome.tabs.reload(tabId); // Recarrega no ON para blindar no milissegundo zero!
        }
      });
    });
  }
});

// 3. Neutraliza loops anti-devtools dinâmicos
chrome.debugger.onEvent.addListener((source, method, params) => {
  if (method === "Debugger.paused") {
    console.log("⚡ Loop anti-devtools neutralizado. Resumindo...");
    chrome.debugger.sendCommand(source, "Debugger.resume");
  }
});

// 4. Se o usuário clicar em 'Cancelar' na barra amarela do Chrome
chrome.debugger.onDetach.addListener((source) => {
  const tabId = source.tabId;
  if (activeTabs[tabId]) {
    delete activeTabs[tabId];
    setVisualState(tabId, false);
    console.log(`🔴 [V7.2] Debugger cancelado na barra. Recarregando...`);
    chrome.tabs.reload(tabId);
  }
});