/* =========================================================================
   Contact.js — feedback form wiring for contact.html.
   Reuses the shared validation engine from validation.js. There's no
   backend for this static build, so a successful submit stores the entry
   locally (so the author card feels honest about where feedback "goes")
   and shows an inline success state — never a browser alert().
   ========================================================================= */

document.addEventListener('DOMContentLoaded', function () {
  var form = document.getElementById('feedback-form');
  var status = document.getElementById('feedback-status');

  var nameInput = document.getElementById('cf-name');
  var emailInput = document.getElementById('cf-email');
  var typeSelect = document.getElementById('cf-type');
  var messageInput = document.getElementById('cf-message');

  attachFieldValidation(nameInput, AlchemyValidators.name);
  attachFieldValidation(emailInput, AlchemyValidators.email);
  attachFieldValidation(messageInput, AlchemyValidators.minLength(15));

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var allValid = validateAllFields([nameInput, emailInput, messageInput]);

    if (!allValid) {
      status.textContent = 'Please fix the highlighted fields before sending.';
      status.className = 'form-status-banner error is-visible';
      return;
    }

    var submitBtn = document.getElementById('feedback-submit');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending.';

    // Simulated send — replace with a real endpoint when one exists.
    setTimeout(function () {
      var entry = {
        name: nameInput.value.trim(),
        email: emailInput.value.trim(),
        type: typeSelect.value,
        message: messageInput.value.trim(),
        submittedAt: new Date().toISOString()
      };
      var log = [];
      try { log = JSON.parse(localStorage.getItem('alchemineer_feedback') || '[]'); } catch (err) { log = []; }
      log.push(entry);
      localStorage.setItem('alchemineer_feedback', JSON.stringify(log));

      status.textContent = 'Thank you. Your feedback has been recorded in this browser.';
      status.className = 'form-status-banner success is-visible';
      form.reset();
      [nameInput, emailInput, messageInput].forEach(function (el) {
        var wrapper = el.closest('.field');
        wrapper.classList.remove('is-valid', 'is-invalid');
        wrapper.querySelector('.error-message').textContent = '';
      });

      submitBtn.disabled = false;
      submitBtn.textContent = 'Send feedback';
    }, 600);
  });
});
