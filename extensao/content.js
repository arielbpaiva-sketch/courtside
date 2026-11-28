// Com uma aba da ESPN aberta, pede atualizacao a cada 15s (sem aba, o alarme do Chrome faz a cada 30s).
setInterval(() => { try { chrome.runtime.sendMessage('tick'); } catch (e) {} }, 15000);
