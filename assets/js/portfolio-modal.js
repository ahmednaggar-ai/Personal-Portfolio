/*
 * Screenshot preview: clicking any .portfolio-item with data-image opens the
 * image in a full-screen modal. Styles live in assets/css/theme.css.
 */
(function () {
    'use strict';

    var modal = document.createElement('div');
    modal.className = 'portfolio-modal';
    modal.id = 'portfolioModal';
    modal.innerHTML = '<div class="portfolio-modal-content"><span class="portfolio-modal-close">&times;</span><img id="portfolioModalImage" src="" alt="Portfolio Image"></div>';
    document.body.appendChild(modal);

    var modalImg = modal.querySelector('#portfolioModalImage');
    var closeBtn = modal.querySelector('.portfolio-modal-close');

    function close() {
        modal.classList.remove('active');
        document.body.style.overflow = '';
    }

    document.addEventListener('click', function (e) {
        var item = e.target.closest('.portfolio-item');
        if (!item) return;
        var imageUrl = item.getAttribute('data-image');
        if (!imageUrl) return;
        modalImg.src = imageUrl;
        modalImg.alt = item.getAttribute('data-title') || 'Portfolio Image';
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
    });

    closeBtn.addEventListener('click', close);
    modal.addEventListener('click', function (e) {
        if (e.target === modal) close();
    });
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && modal.classList.contains('active')) close();
    });
})();
