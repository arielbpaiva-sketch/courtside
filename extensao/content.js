// Com uma aba da ESPN Fantasy aberta, pede uma atualização a cada 30 s (a extensão respeita o intervalo mínimo).
setInterval(() => { try { chrome.runtime.sendMessage('tick'); } catch (e) {} }, 30000);
