/* Demostración visual local: no hace peticiones HTTP. */
(() => {
    'use strict';

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const initialResponse = '{\n  <span class="backend-key">"developer"</span>: <span class="backend-value">"Alfonso"</span>,\n  <span class="backend-key">"focus"</span>: <span class="backend-value">"Java &amp; Spring Boot"</span>\n}';
    const finalResponse = '{\n  <span class="backend-key">"developer"</span>: <span class="backend-value">"Alfonso"</span>,\n  <span class="backend-key">"focus"</span>: <span class="backend-value">"Java &amp; Spring Boot"</span>,\n  <span class="backend-key">"status"</span>: <span class="backend-value">"ready_to_build"</span>\n}';

    document.querySelectorAll('[data-backend-demo]').forEach(root => {
        const demo = root.querySelector('.backend-demo');
        const button = root.querySelector('[data-api-send]');
        const label = button.querySelector('span');
        const nodes = Array.from(root.querySelectorAll('[data-api-node]'));
        const details = nodes.map(node => node.querySelector('[data-api-detail]'));
        const packet = root.querySelector('[data-api-packet]');
        const status = root.querySelector('[data-api-status]');
        const response = root.querySelector('[data-api-response]');
        const restingDetails = details.map(detail => detail.textContent);
        const completedDetails = ['Ruta resuelta', 'Lógica aplicada', 'Datos recuperados'];
        let busy = false;
        let started = false;
        let previewTimer = null;
        let observer = null;

        const pause = ms => new Promise(resolve => window.setTimeout(resolve, reducedMotion.matches ? 0 : ms));

        async function runRequest() {
            if (busy) return;
            busy = true;
            started = true;
            if (previewTimer !== null) window.clearTimeout(previewTimer);
            if (observer) observer.disconnect();

            button.disabled = true;
            label.textContent = 'Procesando…';
            demo.classList.remove('is-complete');
            status.textContent = 'Procesando petición…';
            response.innerHTML = initialResponse;
            nodes.forEach((node, index) => {
                node.classList.remove('is-active', 'is-done');
                details[index].textContent = restingDetails[index];
            });
            packet.style.opacity = '0';
            packet.style.left = '16.6667%';
            // Allow the packet to reset before starting another run.
            await pause(80);
            packet.style.opacity = '1';

            try {
                for (let index = 0; index < nodes.length; index++) {
                    nodes[index].classList.add('is-active');
                    details[index].textContent = 'Procesando';
                    packet.style.left = `${(index + .5) / nodes.length * 100}%`;
                    await pause(540);
                    nodes[index].classList.remove('is-active');
                    nodes[index].classList.add('is-done');
                    details[index].textContent = completedDetails[index];
                }

                packet.style.opacity = '0';
                response.innerHTML = finalResponse;
                status.textContent = '200 OK · Respuesta lista';
                demo.classList.add('is-complete');
                label.textContent = 'Repetir petición';
            } finally {
                packet.style.opacity = '0';
                button.disabled = false;
                busy = false;
            }
        }

        button.hidden = false;
        button.addEventListener('click', runRequest);

        // A single entrance demonstration; the button allows further runs.
        // Reduced-motion visitors start with the static view instead.
        if ('IntersectionObserver' in window && !reducedMotion.matches) {
            observer = new IntersectionObserver(entries => {
                const visible = entries.some(entry => entry.isIntersecting);
                if (!visible && previewTimer !== null) {
                    window.clearTimeout(previewTimer);
                    previewTimer = null;
                }
                if (visible && !started && previewTimer === null) {
                    previewTimer = window.setTimeout(() => {
                        previewTimer = null;
                        if (!document.hidden && !reducedMotion.matches) runRequest();
                    }, 850);
                }
            }, { threshold: .4 });
            observer.observe(root);
        }
    });
})();
