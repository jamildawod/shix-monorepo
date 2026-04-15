'use strict';

function validateResponse(data) {
  if (!data) throw new Error("No response data");

  if (data.type !== "message") {
    throw new Error("Invalid type: " + data.type);
  }

  if (!data.data || typeof data.data.answer !== "string") {
    throw new Error("Invalid data.answer");
  }

  return true;
}

function sendMessage(message) {
  if (!window.client || !window.client.request || typeof window.client.request.invoke !== 'function') {
    console.error('REQUEST FAILED: Freshservice client not initialized');
    renderMessage('System error: client not initialized');
    return Promise.reject(new Error('client_not_initialized'));
  }

  const url = 'https://serotonin-spring-bunion.ngrok-free.dev/api/chat';
  const headers = {
    'Content-Type': 'application/json',
    'X-Dev-Bypass': 'true',
    'X-Dev-Bypass-Token': 'dev-preview',
  };
  const body = JSON.stringify({
    message: message,
    conversation_id: null,
    ticket_id: null,
    metadata: {},
  });

  const invokeAsRequest = function () {
    return window.client.request.invoke('request', {
      url: url,
      method: 'POST',
      headers: headers,
      body: body,
    });
  };

  const invokeAsMethod = function () {
    return window.client.request.invoke('POST', url, { headers: headers, body: body });
  };

  return invokeAsRequest().catch(function () {
    return invokeAsMethod();
  }).then(function (response) {
    try {
      const parsed = JSON.parse(response.response);

      console.log("CHAT_RESPONSE", parsed);

      validateResponse(parsed);

      renderMessage(parsed.data.answer);
    } catch (err) {
      console.error("INVALID RESPONSE", err);

      renderMessage("System error: invalid response format");
    }
  }).catch(function (err) {
    console.error('REQUEST FAILED:', err);
    renderMessage('System error: request failed');
    throw err;
  });
}

function renderMessage(text) {
  const el = document.getElementById('chat');
  if (!el) return;
  const msg = document.createElement('div');
  msg.className = 'msg assistant';
  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  bubble.textContent = String(text);
  msg.appendChild(bubble);
  el.appendChild(msg);
  el.scrollTop = el.scrollHeight;
}

window.sendMessage = sendMessage;
