// =========================================================================
// ISOLATED.JS - Ponte de Comunicação (V8.4)
// =========================================================================
// Roda no contexto isolado da extensão, podendo acessar as APIs do Chrome.

window.addEventListener("message", (event) => {
  if (event.source !== window) return;

  if (event.data && event.data.type === "DTE_LOG_ACTIVITY") {
    chrome.runtime.sendMessage({
      action: "LOG_ACTIVITY",
      event: event.data.event
    });
  }
});
