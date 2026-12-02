/*
 * Site search: live results in the header search popup (.arlo_fn_searchpopup).
 * The popup's open/close animation comes from the theme (assets/js/arlo/init.js);
 * this file builds an index from the page itself and renders the results, so
 * new projects, skills or jobs added to index.html are searchable automatically.
 *
 * Searches: projects (title, tech, URL), skills, experience (company, role,
 * stack, bullet points), education & certifications, and the page sections.
 * Shortcuts: "/" or Ctrl/Cmd+K opens the search, arrows move, Enter opens, Esc closes.
 */
(function () {
    'use strict';

    var popup = document.querySelector('.arlo_fn_searchpopup');
    if (!popup) return;

    var form = popup.querySelector('form');
    var input = popup.querySelector('input[type="text"]');
    var closer = popup.querySelector('.search_closer');
    var opener = document.querySelector('.arlo_fn_search_nav a');
    var MAX_RESULTS = 8;

    // ---------- Build the index from the page ----------
    function text(el) {
        return el ? el.textContent.replace(/\s+/g, ' ').trim() : '';
    }
    function norm(s) {
        return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    }

    var entries = [];
    function add(type, title, sub, keywords, run) {
        if (!title) return;
        entries.push({
            type: type,
            title: title,
            sub: sub,
            nTitle: norm(title),
            nAll: norm(title + ' ' + sub + ' ' + keywords),
            run: run
        });
    }
    function goTo(el) {
        return function () {
            close();
            // wait for the popup to slide away before scrolling
            window.setTimeout(function () {
                el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                el.classList.remove('search-hit');
                void el.offsetWidth; // restart the highlight animation
                el.classList.add('search-hit');
                window.setTimeout(function () { el.classList.remove('search-hit'); }, 2200);
            }, 250);
        };
    }

    document.querySelectorAll('.works__item').forEach(function (item) {
        var card = item.querySelector('.works__card');
        if (!card) return;
        var isLink = card.tagName === 'A';
        var isStatic = card.classList.contains('works__card--static');
        add('Project',
            text(item.querySelector('.works__title')),
            text(item.querySelector('.works__tag')),
            (item.getAttribute('data-category') || '') + ' ' + text(item.querySelector('.works__url')) + ' project work portfolio',
            isStatic ? goTo(item) : function () { // static cards have nothing to open, so just scroll to them
                if (isLink) {
                    close();
                    window.open(card.href, '_blank', 'noopener');
                } else {
                    close();
                    card.click(); // opens the screenshot preview (portfolio-modal.js)
                }
            });
    });

    document.querySelectorAll('.sk__item').forEach(function (item) {
        // nearest ancestor that holds a group heading ("Frontend Core", ...)
        var el = item.parentElement;
        while (el && el.id !== 'skills' && !el.querySelector('.sk__title')) el = el.parentElement;
        var groupTitle = el && el.id !== 'skills' ? text(el.querySelector('.sk__title')) : '';
        add('Skill',
            text(item.querySelector('.sk__name')),
            [groupTitle, text(item.querySelector('.sk__pct'))].filter(Boolean).join(' · '),
            'skill',
            goTo(item));
    });

    document.querySelectorAll('.xp__item').forEach(function (item) {
        var stack = [].map.call(item.querySelectorAll('.xp__stack span'), text).join(' ');
        add('Experience',
            text(item.querySelector('.xp__company')),
            [text(item.querySelector('.xp__role')), text(item.querySelector('.xp__date'))].filter(Boolean).join(' · '),
            stack + ' ' + text(item.querySelector('.xp__points')) + ' ' + text(item.querySelector('.xp__mode')) + ' experience job work',
            goTo(item.querySelector('.xp__card') || item));
    });

    var edu = document.getElementById('education');
    if (edu) {
        edu.querySelectorAll('.edu__degree-title, .edu__cert-title').forEach(function (h) {
            var box = h.parentElement;
            // climb to the card that also holds the provider / tags
            while (box && box !== edu && !box.querySelector('.edu__provider, .edu__year') ) box = box.parentElement;
            if (!box || box === edu) box = h.parentElement;
            add('Education',
                text(h),
                text(box.querySelector('.edu__provider')) || text(box.querySelector('.edu__year')),
                text(box) + ' education certificate course degree',
                goTo(box));
        });
    }

    document.querySelectorAll('#menu-main-menu a[href^="#"]').forEach(function (a) {
        var target = document.querySelector(a.getAttribute('href'));
        if (!target) return;
        add('Section', text(a), 'Go to section', a.getAttribute('href').slice(1), function () {
            close();
            window.setTimeout(function () { target.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 250);
        });
    });

    // ---------- Matching ----------
    function search(query) {
        var words = norm(query).split(/\s+/).filter(Boolean);
        if (!words.length) return [];
        var q = words.join(' ');
        var found = [];
        entries.forEach(function (e) {
            for (var i = 0; i < words.length; i++) {
                if (e.nAll.indexOf(words[i]) === -1) return;
            }
            var score = e.nTitle === q ? 0
                : e.nTitle.indexOf(q) === 0 ? 1
                : e.nTitle.indexOf(q) !== -1 ? 2
                : 3;
            found.push({ e: e, score: score });
        });
        found.sort(function (a, b) { return a.score - b.score; });
        return found.slice(0, MAX_RESULTS).map(function (f) { return f.e; });
    }

    // ---------- Results UI ----------
    var list = document.createElement('ul');
    list.className = 'site-search__results';
    list.id = 'site-search-results';
    list.setAttribute('role', 'listbox');
    list.hidden = true;
    var status = document.createElement('p');
    status.className = 'site-search__status';
    status.setAttribute('aria-live', 'polite');
    var box = popup.querySelector('.search_box');
    box.parentNode.insertBefore(list, box.nextSibling);
    list.parentNode.insertBefore(status, list.nextSibling);

    input.setAttribute('placeholder', 'Search projects, skills, experience...');
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-controls', list.id);
    input.setAttribute('aria-expanded', 'false');
    input.setAttribute('aria-autocomplete', 'list');

    var results = [];
    var active = -1;

    function escapeHtml(s) {
        return s.replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }
    function highlight(s, query) {
        var out = escapeHtml(s);
        norm(query).split(/\s+/).filter(Boolean).forEach(function (w) {
            var re = new RegExp('(' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig');
            out = out.replace(re, '<mark>$1</mark>');
        });
        return out;
    }

    function render() {
        var query = input.value.trim();
        results = search(query);
        active = results.length ? 0 : -1;
        list.innerHTML = results.map(function (r, i) {
            return '<li class="site-search__item" role="option" id="site-search-opt-' + i + '" data-index="' + i + '">' +
                '<span class="site-search__type">' + r.type + '</span>' +
                '<span class="site-search__text"><span class="site-search__title">' + highlight(r.title, query) + '</span>' +
                (r.sub ? '<span class="site-search__sub">' + escapeHtml(r.sub) + '</span>' : '') + '</span></li>';
        }).join('');
        list.hidden = !results.length;
        input.setAttribute('aria-expanded', String(!!results.length));
        status.textContent = query && !results.length ? 'No results for "' + query + '"' : '';
        markActive();
    }

    function markActive() {
        [].forEach.call(list.children, function (li, i) {
            li.classList.toggle('is-active', i === active);
            li.setAttribute('aria-selected', String(i === active));
        });
        if (active > -1) {
            input.setAttribute('aria-activedescendant', 'site-search-opt-' + active);
            list.children[active].scrollIntoView({ block: 'nearest' });
        } else {
            input.removeAttribute('aria-activedescendant');
        }
    }

    function choose(i) {
        if (results[i]) results[i].run();
    }

    function isOpen() {
        return document.body.classList.contains('open_search_popup');
    }
    function close() {
        if (isOpen() && closer) closer.click();
    }
    function open() {
        if (!isOpen() && opener) opener.click();
    }

    // Place the popup right under whichever header is on screen
    function place() {
        if (!isOpen()) return;
        var sticky = document.querySelector('.arlo_fn_header_sticky.opened');
        var header = document.querySelector('.arlo_fn_one_line');
        var top = sticky ? sticky.getBoundingClientRect().bottom
            : Math.max(0, (header ? header.offsetHeight : 0) - window.scrollY);
        popup.style.marginTop = Math.round(top) + 'px';
    }

    input.addEventListener('input', render);
    input.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown' && results.length) {
            e.preventDefault();
            active = (active + 1) % results.length;
            markActive();
        } else if (e.key === 'ArrowUp' && results.length) {
            e.preventDefault();
            active = (active - 1 + results.length) % results.length;
            markActive();
        } else if (e.key === 'Escape') {
            close();
        }
    });
    form.addEventListener('submit', function (e) {
        e.preventDefault();
        choose(active > -1 ? active : 0);
    });
    list.addEventListener('click', function (e) {
        var li = e.target.closest('.site-search__item');
        if (li) {
            e.stopPropagation();
            choose(+li.getAttribute('data-index'));
        }
    });
    list.addEventListener('mousemove', function (e) {
        var li = e.target.closest('.site-search__item');
        if (li && +li.getAttribute('data-index') !== active) {
            active = +li.getAttribute('data-index');
            markActive();
        }
    });

    // Keep the popup in view when it is opened after scrolling down.
    // This runs before the theme's own click handler, so wait until it has opened the popup.
    if (opener) {
        opener.addEventListener('click', function () { window.setTimeout(place, 0); });
    }

    // Search button in the sticky header (shown once you scroll down)
    document.querySelectorAll('.sticky-search').forEach(function (btn) {
        btn.addEventListener('click', function () {
            if (isOpen()) close();
            else open();
        });
    });

    // "/" or Ctrl/Cmd+K opens the search from anywhere on the page
    document.addEventListener('keydown', function (e) {
        var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) || document.activeElement.isContentEditable;
        if ((e.key === '/' && !typing) || (e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey))) {
            e.preventDefault();
            open();
            window.setTimeout(function () { input.focus(); }, 50);
        } else if (e.key === 'Escape' && isOpen()) {
            close();
        }
    });
})();
