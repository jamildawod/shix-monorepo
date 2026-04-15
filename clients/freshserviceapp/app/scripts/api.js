'use strict';

const ShixAPI = (function () {
  const CHAT_PATH    = '/api/chat';
  const ANALYZE_PATH = '/api/ticket/analyze';
  const HEALTH_PATH  = '/health';
  const TIMEOUT_MS   = 10000;
  const DEV_ORIGIN   = 'http://127.0.0.1';

  function _iparams(client) {
    return client.iparams.get('backend_base_url', 'api_key', 'tenant_id', 'app_name');
  }

  function _buildHeaders(ip) {
    const headers = {
      'Content-Type': 'application/json',
      'Origin':       DEV_ORIGIN,
      'X-API-Key':    ip.api_key   || '',
      'X-Tenant':     ip.tenant_id || '',
      'X-App-Name':   ip.app_name  || 'freshservice'
    };
    if (ip.api_key) {
      headers.Authorization = 'Bearer ' + String(ip.api_key);
    }
    return headers;
  }

  function _invoke(client, ip, method, path, body) {
    const url     = ip.backend_base_url.replace(/\/$/, '') + path;
    const options = { headers: _buildHeaders(ip), timeout: TIMEOUT_MS };
    if (body !== null && body !== undefined) {
      options.body = JSON.stringify(body);
    }
    return client.request.invoke(String(method || 'GET'), url, options);
  }

  function _parse(res) {
    try {
      return typeof res.response === 'string' ? JSON.parse(res.response) : res.response;
    } catch (_) {
      return null;
    }
  }

  function _header(res, name) {
    if (!res || !res.headers) return null;
    return res.headers[name] || res.headers[String(name).toLowerCase()] || null;
  }

  function _httpError(err) {
    if (err && err.status === 401) return 'Autentisering misslyckades.';
    if (err && err.status === 403) return 'Åtkomst nekad.';
    if (err && err.status >= 500)  return 'Serverfel. Försök igen.';
    return 'Kunde inte nå servern.';
  }

  function checkHealth(client) {
    return _iparams(client)
      .then(function (ip) { return _invoke(client, ip, 'GET', HEALTH_PATH, null); })
      .then(function (res) { return { ok: true, data: _parse(res), error: null }; })
      .catch(function (err) { return { ok: false, data: null, error: (err && err.message) || 'health check failed' }; });
  }

  // chat(client, { message, ticket_id, conversation_id, context })
  function chat(client, opts) {
    return _iparams(client).then(function (ip) {
      const body = {
        message:  String(opts.message || ''),
        provider: 'ollama',
        stream:   false
      };
      const tid = Number(opts.ticket_id || 0);
      if (tid > 0)              { body.ticket_id        = tid; }
      if (opts.conversation_id) { body.conversation_id  = String(opts.conversation_id); }
      if (Array.isArray(opts.context) && opts.context.length) { body.context = opts.context; }
      return _invoke(client, ip, 'POST', CHAT_PATH, body);
    }).then(function (res) {
      const data = _parse(res);
      if (!data) {
        return { ok: false, data: null, error: 'Tomt svar från servern.' };
      }
      if (data.type === 'error') {
        return { ok: false, data: data, error: (data.data && data.data.user_message) || 'Fel från servern.' };
      }
      const conv = _header(res, 'X-Conversation-ID');
      if (conv && !data.conversation_id) { data.conversation_id = conv; }
      return { ok: true, data: data, error: null };
    }).catch(function (err) {
      return { ok: false, data: null, error: _httpError(err) };
    });
  }

  // analyzeTicket(client, { ticket_id, subject, description })
  function analyzeTicket(client, opts) {
    return _iparams(client).then(function (ip) {
      const body = {};
      const tid = Number(opts.ticket_id || 0);
      if (tid > 0)        { body.ticket_id   = tid; }
      if (opts.subject)   { body.subject      = String(opts.subject); }
      if (opts.description) { body.description = String(opts.description); }
      return _invoke(client, ip, 'POST', ANALYZE_PATH, body);
    }).then(function (res) {
      const data   = _parse(res);
      const cacheH = _header(res, 'X-Cache') || '';
      if (!data) {
        return { ok: false, data: null, error: 'Tomt svar från servern.', cached: false };
      }
      return { ok: true, data: data, error: null, cached: (cacheH === 'HIT' || cacheH === 'DEDUP') };
    }).catch(function (err) {
      const base = err && err.status === 429
        ? 'För många förfrågningar. Försök igen om en stund.'
        : _httpError(err).replace('nå servern', 'analysera ärendet');
      return { ok: false, data: null, error: base, cached: false };
    });
  }

  return { checkHealth, chat, analyzeTicket };
})();
