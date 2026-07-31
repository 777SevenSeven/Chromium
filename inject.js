// =========================================================================
// INJECT.JS - V7.0 (Fortaleza Agressiva com Blindagem Proxy e Camuflagem)
// =========================================================================
(() => {
  console.log('🛡️ Fortaleza V7.0 (Proxy Edition) Ativada no contexto MAIN.');

  // === SISTEMA DE CAMUFLAGEM NATIVA (.toString() SPOOFING) ===
  // Cria um registro para que nossas funções alteradas pareçam 100% nativas para o site
  const proxiedFunctions = new WeakSet();
  
  const createTransparentProxy = (target, handler) => {
    const proxy = new Proxy(target, handler);
    proxiedFunctions.add(proxy);
    return proxy;
  };

  try {
    const originalToString = Function.prototype.toString;
    Function.prototype.toString = new Proxy(originalToString, {
      apply: function(target, thisArg, argumentsList) {
        if (proxiedFunctions.has(thisArg)) {
          return "function () { [native code] }";
        }
        return Reflect.apply(target, thisArg, argumentsList);
      }
    });
  } catch (e) {}

  // === PARTE 1: PROTEÇÃO DAS DEFESAS (BLINDAGEM PROXY) ===
  try {
    EventTarget.prototype.removeEventListener = createTransparentProxy(EventTarget.prototype.removeEventListener, {
      apply: function(target, thisArg, argumentsList) {
        const [type] = argumentsList;
        if (type === 'contextmenu' || type === 'keydown' || type === 'resize') {
          return; // Ignora a remoção da nossa defesa sem quebrar o escopo
        }
        return Reflect.apply(target, thisArg, argumentsList);
      }
    });
  } catch (e) {}

  // === PARTE 2: BLOQUEIO DE DETECÇÃO E INTERFACE ===
  try {
    EventTarget.prototype.addEventListener = createTransparentProxy(EventTarget.prototype.addEventListener, {
      apply: function(target, thisArg, argumentsList) {
        const [type] = argumentsList;
        if (type === 'resize') { return; } // Bloqueia scripts que medem a tela para detectar F12
        return Reflect.apply(target, thisArg, argumentsList);
      }
    });
  } catch (e) {}

  document.addEventListener('contextmenu', e => e.stopImmediatePropagation(), true);
  document.addEventListener('keydown', e => {
    if (e.key === 'F12' || (e.ctrlKey && e.key.toLowerCase() === 'u')) {
      e.stopImmediatePropagation();
    }
  }, true);

  // === PARTE 3: BLOQUEIO DE NAVEGAÇÃO, POP-UPS E AÇÕES ===
  window.onbeforeunload = null;
  window.addEventListener('beforeunload', e => e.stopImmediatePropagation(), true);
  
  try {
    window.location.assign = () => console.warn('[Bloqueado] location.assign');
    window.location.replace = () => console.warn('[Bloqueado] location.replace');
    window.location.reload = () => console.warn('[Bloqueado] location.reload');
  } catch (e) {}

  try {
    const originalHistoryGo = window.history.go;
    window.history.back = () => console.warn('[Bloqueado] history.back()');
    window.history.go = createTransparentProxy(originalHistoryGo, {
      apply: function(target, thisArg, argumentsList) {
        if (argumentsList[0] === -1) return;
        return Reflect.apply(target, thisArg, argumentsList);
      }
    });
  } catch (e) {}

  window.open = () => { console.warn('[BLOQUEIO TOTAL] window.open'); return null; };

  try {
    HTMLAnchorElement.prototype.click = createTransparentProxy(HTMLAnchorElement.prototype.click, {
      apply: function(target, thisArg, argumentsList) {
        console.warn('[BLOQUEADO] clique programático em <a>');
      }
    });
    HTMLFormElement.prototype.submit = createTransparentProxy(HTMLFormElement.prototype.submit, {
      apply: function(target, thisArg, argumentsList) {
        console.warn('[BLOQUEADO] submit programático de <form>');
      }
    });
  } catch (e) {}

  // === PARTE 4: ANTI-CÓDIGO DINÂMICO (SANITIZAÇÃO INTELIGENTE) ===
  const sanitizeCode = (code) => {
    if (typeof code !== 'string') return code;
    let clean = code;
    
    // Remove apenas a armadilha do debugger, preservando o resto do código da plataforma
    if (clean.includes('debugger')) {
      console.warn('[Sanitizado] Instrução debugger removida do código dinâmico.');
      clean = clean.replace(/debugger\s*;/g, '/* dbg */');
      clean = clean.replace(/debugger/g, '/* dbg */');
    }
    
    // Neutraliza tentativas de redirecionamento em tempo de execução sem matar o script
    if (clean.includes('window.location') || clean.includes('location.href')) {
      console.warn('[Sanitizado] Tentativa de redirecionamento dinâmico neutralizada.');
      clean = clean.replace(/window\.location/g, 'window._blockedLocation');
      clean = clean.replace(/location\.href/g, '_blockedLocationHref');
    }
    return clean;
  };

  try {
    window.eval = createTransparentProxy(window.eval, {
      apply: function(target, thisArg, argumentsList) {
        if (typeof argumentsList[0] === 'string') {
          argumentsList[0] = sanitizeCode(argumentsList[0]);
        }
        return Reflect.apply(target, thisArg, argumentsList);
      }
    });
  } catch (e) {}

  try {
    window.Function = createTransparentProxy(window.Function, {
      construct: function(target, argumentsList, newTarget) {
        for (let i = 0; i < argumentsList.length; i++) {
          if (typeof argumentsList[i] === 'string') {
            argumentsList[i] = sanitizeCode(argumentsList[i]);
          }
        }
        return Reflect.construct(target, argumentsList, newTarget);
      },
      apply: function(target, thisArg, argumentsList) {
        for (let i = 0; i < argumentsList.length; i++) {
          if (typeof argumentsList[i] === 'string') {
            argumentsList[i] = sanitizeCode(argumentsList[i]);
          }
        }
        return Reflect.apply(target, thisArg, argumentsList);
      }
    });
  } catch (e) {}

})();