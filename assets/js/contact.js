/*
 * Contact form submissions are sent through EmailJS (https://www.emailjs.com).
 * The EmailJS template receives the form fields: {{name}}, {{email}},
 * {{subject}}, {{message}}. Fill in the three IDs below from the dashboard.
 */
(function () {
    'use strict';

    var EMAILJS = {
        publicKey: 'igbhuOFZ7bXVoV7PX',  // Account > General > Public Key
        serviceId: 'service_edp1gpc',  // Email Services > Service ID
        templateId: 'template_suh3bun'  // Email Templates > Template ID
    };

    var TO = 'ahossamnaggar@gmail.com';
    var form = document.getElementById('contactForm');
    if (!form) return;

    var status = form.querySelector('.contact__status');
    var submitButton = form.querySelector('[type="submit"]');
    var submitLabel = submitButton.querySelector('span');
    var originalLabel = submitLabel.textContent;
    var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    function fieldError(input, message) {
        var field = input.closest('.contact__field');
        field.classList.toggle('has-error', !!message);
        input.setAttribute('aria-invalid', message ? 'true' : 'false');
    }

    function validate() {
        var firstBad = null;
        form.querySelectorAll('.contact__field input, .contact__field textarea').forEach(function (input) {
            var value = input.value.trim();
            var bad = !value || (input.type === 'email' && !EMAIL_RE.test(value));
            fieldError(input, bad);
            if (bad && !firstBad) firstBad = input;
        });
        return firstBad;
    }

    // Clear an error as soon as the field is fixed
    form.addEventListener('input', function (e) {
        var field = e.target.closest('.contact__field');
        if (field && field.classList.contains('has-error')) validate();
    });

    form.addEventListener('submit', function (e) {
        e.preventDefault();

        var firstBad = validate();
        if (firstBad) {
            status.textContent = 'Please fill in all fields with a valid email.';
            status.className = 'contact__status is-error';
            firstBad.focus();
            return;
        }

        status.textContent = '';
        status.className = 'contact__status';
        submitButton.disabled = true;
        submitLabel.textContent = 'Sending...';

        var send = window.emailjs
            ? window.emailjs.sendForm(EMAILJS.serviceId, EMAILJS.templateId, form, { publicKey: EMAILJS.publicKey })
            : Promise.reject(new Error('EmailJS SDK failed to load.'));

        send
            .then(function () {
                status.textContent = 'Message sent successfully! I’ll get back to you soon.';
                status.className = 'contact__status is-ok';
                form.reset();
                form.querySelectorAll('.contact__field').forEach(function (field) {
                    field.classList.remove('has-error');
                    var input = field.querySelector('input, textarea');
                    if (input) input.setAttribute('aria-invalid', 'false');
                });
            })
            .catch(function (error) {
                console.error('Contact form submission failed:', error);
                status.textContent = 'Unable to send your message. Please try again or email ' + TO + ' directly.';
                status.className = 'contact__status is-error';
            })
            .then(function () {
                submitButton.disabled = false;
                submitLabel.textContent = originalLabel;
            });
    });
})();
