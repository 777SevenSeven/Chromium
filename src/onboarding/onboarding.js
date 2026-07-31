document.addEventListener('DOMContentLoaded', () => {
  const btnActivate = document.getElementById('btn-activate');
  
  const urlParams = new URLSearchParams(window.location.search);
  const tabId = parseInt(urlParams.get('tabId'), 10);
  const hostname = urlParams.get('hostname');
  
  btnActivate.addEventListener('click', () => {
    // Animação de saída
    document.body.style.opacity = '0';
    document.body.style.transition = 'opacity 0.3s ease';
    
    setTimeout(() => {
      chrome.runtime.sendMessage({ 
        action: "FINISH_ONBOARDING", 
        tabId: tabId || null,
        hostname: hostname 
      });
    }, 300);
  });
});
