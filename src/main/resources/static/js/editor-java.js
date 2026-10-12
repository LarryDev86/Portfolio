/* Editor Java con ejecución REAL mediante POST /api/playground/run. */
(() => {
  'use strict';
  document.querySelectorAll('[data-java-editor]').forEach(root => {
    if (root.dataset.initialized) return;
    root.dataset.initialized = 'true';
    const input = root.querySelector('.pc-input');
    const highlight = root.querySelector('.pc-highlight');
    const gutter = root.querySelector('.pc-gutter');
    const output = root.querySelector('.pc-output-text');
    const position = root.querySelector('[data-position]');
    const runButton = root.querySelector('[data-run]');
    const reset = root.querySelector('[data-reset]');
    const status = root.querySelector('[data-editor-status]');
    const initial = input.value;
    const keywords = /^(public|private|protected|class|static|void|return|new|int|double|float|long|boolean|char|if|else|for|while|switch|case|break|continue|try|catch|throw|throws|final|true|false|null|import)$/;
    let busy = false, allowTabExit = false;
    const escape = s => s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    function colorize(source) {
      const pattern = /\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|@\w+|\b[A-Za-z_$][\w$]*\b|\b\d+(?:\.\d+)?\b/g;
      let html = '', last = 0;
      for (const match of source.matchAll(pattern)) {
        const value = match[0];
        const kind = value.startsWith('//') || value.startsWith('/*') ? 'comment' : /^["']/.test(value) ? 'string' : value.startsWith('@') ? 'annotation' : keywords.test(value) ? 'keyword' : /^\d/.test(value) ? 'string' : /^[A-Z]/.test(value) ? 'type' : /^\s*\(/.test(source.slice(match.index + value.length)) ? 'call' : null;
        html += escape(source.slice(last, match.index)) + (kind ? `<span class="pc-${kind}">${escape(value)}</span>` : escape(value));
        last = match.index + value.length;
      }
      return html + escape(source.slice(last));
    }
    function sync() {
      highlight.scrollTop = input.scrollTop; highlight.scrollLeft = input.scrollLeft;
      gutter.scrollTop = input.scrollTop;
    }
    function updatePosition() {
      const before = input.value.slice(0, input.selectionStart).split('\n');
      position.textContent = `Ln ${before.length}, Col ${before.at(-1).length + 1}`;
    }
    function render() {
      highlight.innerHTML = colorize(input.value) + '\n';
      gutter.textContent = input.value.split('\n').map((_, i) => String(i + 1).padStart(2, '0')).join('\n');
      sync(); updatePosition();
    }
    function insert(text) { input.setRangeText(text, input.selectionStart, input.selectionEnd, 'end'); render(); }
    async function run() {
      if (busy) return;
      if (!input.value.trim()) { output.textContent = 'Escribe un programa Java antes de ejecutarlo.'; return; }
      if (new TextEncoder().encode(input.value).length > 12000) { output.textContent = 'El código supera el límite de 12 KB.'; return; }
      busy = true; runButton.disabled = true; reset.disabled = true;
      runButton.textContent = 'Ejecutando…'; status.textContent = 'Compilando…';
      output.textContent = 'Compilando y ejecutando Main.java…';
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 25000);
      try {
        const headers = {'Content-Type': 'text/plain; charset=UTF-8', 'Accept':'application/json'};
        const token = document.querySelector('meta[name="_csrf"]')?.content;
        const header = document.querySelector('meta[name="_csrf_header"]')?.content;
        if (token && header) headers[header] = token;
        const runUrl = root.dataset.runUrl || '/api/playground/run';
        const tokenResponse = await fetch(runUrl.replace(/\/run$/, '/token'), {
          credentials:'same-origin', cache:'no-store', signal:controller.signal, headers:{Accept:'application/json'}
        });
        if (!tokenResponse.ok || !(tokenResponse.headers.get('Content-Type') || '').includes('application/json')) {
          throw new Error('No se pudo activar el ejecutor local. Arranca Spring Boot con el perfil playground-local y abre http://localhost:8080 (o el puerto que uses).');
        }
        const localToken = await tokenResponse.json();
        if (typeof localToken.token !== 'string') throw new Error('La respuesta del ejecutor local no contiene su token.');
        headers['X-Playground-Token'] = localToken.token;
        const response = await fetch(runUrl, {
          method:'POST', headers, body:input.value, credentials:'same-origin', signal:controller.signal
        });
        const type = response.headers.get('Content-Type') || '';
        if (!type.includes('application/json')) {
          const hint = response.status === 403 ? 'Revisa el token CSRF y los permisos de esta ruta.' : 'Comprueba el controlador, la sesión y la ruta /api/playground/run.';
          throw new Error(`El servidor no devolvió el resultado del ejecutor (HTTP ${response.status}). ${hint}`);
        }
        const result = await response.json();
        if (typeof result.output !== 'string' || typeof result.status !== 'string') throw new Error('La respuesta del ejecutor no tiene el formato esperado.');
        output.textContent = result.output || (result.status === 'OK' ? 'Programa terminado sin salida.' : 'El programa terminó con un error.');
        status.textContent = ({OK:'Finalizado ✓', ERROR:'Error de Java', TIMEOUT:'Tiempo agotado', OUTPUT_LIMIT:'Salida limitada', BUSY:'Espera un momento', UNAVAILABLE:'Ejecutor no disponible', INVALID:'Revisa el código'})[result.status] || 'Revisa el resultado';
      } catch (error) {
        output.textContent = error.name === 'AbortError' ? 'El servidor ha tardado demasiado en responder.' : error.message === 'Failed to fetch' ? 'No se pudo conectar al ejecutor. Abre el portfolio desde Spring Boot, no como archivo local.' : error.message;
        status.textContent = 'No se pudo ejecutar';
      } finally {
        clearTimeout(timeout); busy = false; runButton.disabled = false; reset.disabled = false;
        runButton.textContent = '▶ Ejecutar';
      }
    }
    input.addEventListener('input', render);
    input.addEventListener('scroll', sync);
    ['click','keyup','select'].forEach(name => input.addEventListener(name, updatePosition));
    input.addEventListener('keydown', event => {
      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') { event.preventDefault(); run(); return; }
      if (event.key === 'Escape') { allowTabExit = true; return; }
      if (event.key === 'Tab' && !event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey) {
        if (allowTabExit) { allowTabExit = false; return; }
        event.preventDefault(); insert('  '); return;
      }
      allowTabExit = false;
      if (event.key === 'Enter' && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault();
        const before = input.value.slice(0, input.selectionStart);
        const line = before.slice(before.lastIndexOf('\n') + 1);
        const spaces = line.match(/^\s*/)[0];
        insert('\n' + spaces + (line.trimEnd().endsWith('{') ? '  ' : ''));
      }
    });
    runButton.addEventListener('click', run);
    reset.addEventListener('click', () => {
      input.value = initial; input.scrollTop = input.scrollLeft = 0;
      output.textContent = 'Pulsa Ejecutar para compilar tu programa.'; status.textContent = 'Listo'; render();
    });
    render();
  });
})();
