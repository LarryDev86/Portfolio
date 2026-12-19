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