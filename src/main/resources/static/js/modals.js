// Apertura de los modales
document.querySelectorAll("[data-modal]").forEach(card => {

    const modal = document.getElementById(card.dataset.modal);

    if (!modal) return;

    card.addEventListener("click", event => {

        if (event.target.closest("a, button")) return;

        modal.showModal();

    });

});


// Cierre de los modales
document.querySelectorAll(".project-modal").forEach(modal => {

    const closeButton = modal.querySelector(".modal-close");

    closeButton.addEventListener("click", () => {

        modal.close();

    });

});

// Interacción de las tarjetas en dispositivos táctiles

if (window.matchMedia("(hover: none) and (pointer: coarse)").matches) {

    const cards = document.querySelectorAll(".project-card[data-modal]");

    const observer = new IntersectionObserver(entries => {

        entries.forEach(entry => {

            entry.target.classList.toggle(
                "is-visible",
                entry.isIntersecting
            );

        });

    }, {
        threshold: 0.4
    });

    cards.forEach(card => observer.observe(card));

}