// =========================================================================
// INJECT.JS - V8.4 (Pure Restorer)
// =========================================================================

if (!window.__dte_installed) {
  window.__dte_installed = true;
  window.__devtools_enabler_active = true;

  console.log(`🛡️ DevTools Enabler V8.4 Ativado`);

  const logRestoration = (eventName) => {
    console.log(
      `%cDevTools Enabler:\n%c✓ ${eventName} restriction detected\n✓ native behavior restored`, 
      'font-weight: bold; color: #4CAF50;', 
      'color: #ff9800;'
    );
    window.postMessage({ type: "DTE_LOG_ACTIVITY", event: eventName }, "*");
  };

  const isProtectedEvent = (event) => {
    const type = event.type;
    
    if (['contextmenu', 'selectstart', 'copy', 'paste'].includes(type)) {
      return true;
    }

    if (type === 'keydown') {
      const e = event;
      if (e.key === 'F12') return true;
      
      const isMac = navigator.platform && navigator.platform.toUpperCase().indexOf('MAC') >= 0;
      const keyI = e.key.toLowerCase() === 'i';
      const keyC = e.key.toLowerCase() === 'c';
      
      if (!isMac) {
        if (e.ctrlKey && e.shiftKey && (keyI || keyC)) return true;
      } else {
        if (e.metaKey && e.altKey && (keyI || keyC)) return true;
      }
    }
    return false;
  };

  const handleEventInterception = (eventInstance, methodName, originalMethod, args) => {
    if (!window.__devtools_enabler_active || !isProtectedEvent(eventInstance)) {
      return originalMethod.apply(eventInstance, args);
    }

    logRestoration(eventInstance.type);
    return;
  };

  const originalPreventDefault = Event.prototype.preventDefault;
  Event.prototype.preventDefault = function() {
    return handleEventInterception(this, 'preventDefault', originalPreventDefault, arguments);
  };

  const originalStopPropagation = Event.prototype.stopPropagation;
  Event.prototype.stopPropagation = function() {
    return handleEventInterception(this, 'stopPropagation', originalStopPropagation, arguments);
  };
  
  const originalStopImmediatePropagation = Event.prototype.stopImmediatePropagation;
  Event.prototype.stopImmediatePropagation = function() {
    return handleEventInterception(this, 'stopImmediatePropagation', originalStopImmediatePropagation, arguments);
  };

} else {
  window.__devtools_enabler_active = true;
  console.log(`🛡️ DevTools Enabler V8.4 Reativado`);
}