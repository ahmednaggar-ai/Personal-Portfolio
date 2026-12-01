/*
 * Creative Works: category filter for the project cards.
 *
 * Options on the .works element:
 *   data-limit="6"            show at most this many cards per filter; when a
 *                             filter has more, the .works__more link is shown
 *   data-source="index.html"  load the cards and filter buttons from that
 *                             page (projects.html uses this, so the project
 *                             list lives only in index.html)
 *
 * A card can belong to several filters: data-category="angular nodejs".
 * ?filter=<name> in the URL preselects a filter.
 * Clicking a preview card opens the screenshot through portfolio-modal.js
 * (it listens for .portfolio-item clicks).
 */
(function () {
    'use strict';

    var root = document.querySelector('.works');
    if (!root) return;

    var grid = root.querySelector('.works__grid');
    var source = root.getAttribute('data-source');

    if (source) {
        fetch(source)
            .then(function (res) {
                if (!res.ok) throw new Error(res.status);
                return res.text();
            })
            .then(function (html) {
                var doc = new DOMParser().parseFromString(html, 'text/html');
                var srcGrid = doc.querySelector('.works__grid');
                if (!srcGrid) throw new Error('no grid');
                grid.innerHTML = srcGrid.innerHTML;
                var srcFilters = doc.querySelector('.works__filters');
                var filterBar = root.querySelector('.works__filters');
                if (srcFilters && filterBar) filterBar.innerHTML = srcFilters.innerHTML;
                init();
            })
            .catch(function () {
                var empty = root.querySelector('.works__empty');
                if (empty) {
                    empty.textContent = 'Could not load the projects. Please try again later.';
                    empty.hidden = false;
                }
            })
            .then(ready);
    } else {
        init();
        ready();
    }

    // Lets the page know the cards are in place (projects.html hides its preloader on this)
    function ready() {
        root.dispatchEvent(new CustomEvent('works:ready', { bubbles: true }));
    }

    function init() {
        var filters = root.querySelectorAll('.works__filter');
        var items = root.querySelectorAll('.works__item');
        var empty = root.querySelector('.works__empty');
        var more = root.querySelector('.works__more');
        var moreHref = more ? more.getAttribute('href') : '';
        var limit = parseInt(root.getAttribute('data-limit'), 10) || Infinity;
        var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        var hideTimer;

        function matches(item, filter) {
            if (filter === 'all') return true;
            return (' ' + item.getAttribute('data-category') + ' ').indexOf(' ' + filter + ' ') !== -1;
        }

        function countFor(filter) {
            var n = 0;
            items.forEach(function (item) { if (matches(item, filter)) n++; });
            return n;
        }

        // Show how many projects each filter has, and hide filters with none
        filters.forEach(function (btn) {
            var n = countFor(btn.getAttribute('data-filter'));
            btn.querySelector('.works__count').textContent = n;
            if (n === 0) btn.hidden = true;
        });

        function apply(filter) {
            var total = 0;
            window.clearTimeout(hideTimer);

            items.forEach(function (item) {
                var show = matches(item, filter) && total < limit;
                if (matches(item, filter)) total++;
                if (show) {
                    item.hidden = false;
                    // next frame so the fade-in transition runs after un-hiding
                    window.requestAnimationFrame(function () { item.classList.remove('is-out'); });
                } else {
                    item.classList.add('is-out');
                }
            });

            // Remove filtered-out cards from the layout once they have faded
            hideTimer = window.setTimeout(function () {
                items.forEach(function (item) {
                    if (item.classList.contains('is-out')) item.hidden = true;
                });
            }, reduceMotion ? 0 : 250);

            if (empty) empty.hidden = total > 0;

            if (more) {
                more.hidden = total <= limit;
                more.href = filter === 'all' ? moreHref : moreHref + '?filter=' + encodeURIComponent(filter);
                var label = more.querySelector('.works__more-count');
                if (label) label.textContent = total;
            }
        }

        function select(btn) {
            filters.forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
            apply(btn.getAttribute('data-filter'));
        }

        filters.forEach(function (btn) {
            btn.addEventListener('click', function () { select(btn); });
        });

        // Preselect ?filter=... when it names a visible filter
        var wanted = new URLSearchParams(window.location.search).get('filter');
        var start = null;
        filters.forEach(function (btn) {
            if (!btn.hidden && btn.getAttribute('data-filter') === wanted) start = btn;
        });
        select(start || root.querySelector('.works__filter[aria-pressed="true"]') || filters[0]);
    }
})();
