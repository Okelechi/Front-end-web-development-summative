/* =========================================================================
   validation.js — shared real-time validation engine.
   No alert()/confirm() anywhere: every result is written into a
   .error-message <small> beneath the field, and the field wrapper gets
   .is-valid / .is-invalid so CSS can colour the border in real time.
   Used by: landing page (preliminary details) + contact page (feedback).
   ========================================================================= */

/* -------------------------------------------------------------------------
   REGEX LIBRARY
   Kept centralised so every page validates identically.
   ---------------------------------------------------------------------- */
var AlchemyValidators = {

  /* Name fields: letters, spaces, hyphens and apostrophes only — no digits
     or symbols, per brief. 2–60 chars. Covers names like "Kelechi Oparaji"
     or "Anne-Marie D'Souza". */
  name: {
    test: function (value) {
      return /^[A-Za-z][A-Za-z\s'-]{1,59}$/.test(value.trim());
    },
    message: 'Use letters only (no numbers or symbols), at least 2 characters.'
  },

  /* Student email: one initial, a dot, then the surname, at alustudent.com.
     Example: o.ojukwu@alustudent.com */
  email: {
    institutional: /^[a-z]\.[a-z]+(?:-[a-z]+)*@alustudent\.com$/i,
    test: function (value) {
      return this.institutional.test(value.trim());
    },
    isInstitutional: function (value) {
      return this.institutional.test(value.trim());
    },
    message: 'Use your student email, e.g. o.ojukwu@alustudent.com'
  },

  /* Contact form: any well-formed address, so non-students can send feedback. */
  generalEmail: {
    test: function (value) {
      return /^[a-zA-Z0-9](?:[a-zA-Z0-9._%+-]*[a-zA-Z0-9])?@(?:[a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}$/.test(value.trim());
    },
    message: 'Enter a valid email address.'
  },

  /* Student ID: e.g. SE2025-0142 / ALC2025118 — 2-5 letters, a 4-digit
     year, optional hyphen, 3-5 digit sequence number. */
  studentId: {
    test: function (value) {
      return /^[A-Za-z]{2,5}-?\d{4}-?\d{3,5}$/.test(value.trim());
    },
    message: 'Use a format such as SE2025-0142: letters, intake year, then your number.'
  },

  /* Mauritius-style phone number: optional +230 prefix, 8 local digits
     starting 5-9 (mobile ranges), optional space after the 4th digit. */
  phone: {
    test: function (value) {
      return /^(\+230[\s-]?)?[5-9]\d{3}[\s-]?\d{4}$/.test(value.trim());
    },
    message: 'Use a Mauritius mobile number, e.g. +230 5712 3456.'
  },

  /* Generic "required, at least N chars" for message/textarea fields */
  minLength: function (n) {
    return {
      test: function (value) { return value.trim().length >= n; },
      message: 'Please write at least ' + n + ' characters.'
    };
  },

  required: {
    test: function (value) { return value.trim().length > 0; },
    message: 'This field is required.'
  }
};

/* -------------------------------------------------------------------------
   attachFieldValidation
   Wires one input/select/textarea to a validator and renders results into
   its sibling .error-message element. Validates on 'input' (for instant
   feedback once the user starts typing) AND 'blur' (to catch fields the
   user skipped straight past).
   ---------------------------------------------------------------------- */
function attachFieldValidation(inputEl, validator, options) {
  options = options || {};
  var fieldWrapper = inputEl.closest('.field');
  var errorEl = fieldWrapper ? fieldWrapper.querySelector('.error-message') : null;
  var optional = options.optional === true;

  function runValidation(showEmptyAsNeutral) {
    var value = inputEl.value;

    // Optional field left empty: neutral state, no error, not "valid" either
    if (optional && value.trim() === '') {
      fieldWrapper.classList.remove('is-valid', 'is-invalid');
      if (errorEl) errorEl.textContent = '';
      return true;
    }

    // Empty required field before first interaction: stay neutral rather
    // than shouting "required" the instant the page loads.
    if (!optional && value.trim() === '' && showEmptyAsNeutral) {
      fieldWrapper.classList.remove('is-valid', 'is-invalid');
      if (errorEl) errorEl.textContent = '';
      return false;
    }

    var valid = validator.test(value);
    if (valid) {
      fieldWrapper.classList.add('is-valid');
      fieldWrapper.classList.remove('is-invalid');
      if (errorEl) errorEl.textContent = '';
      if (options.onValid) options.onValid(value);
    } else {
      fieldWrapper.classList.add('is-invalid');
      fieldWrapper.classList.remove('is-valid');
      if (errorEl) errorEl.textContent = validator.message;
    }
    return valid;
  }

  inputEl.addEventListener('input', function () { runValidation(true); });
  inputEl.addEventListener('blur', function () { runValidation(false); });

  // Expose a manual trigger so the enclosing form can force-validate
  // every field on submit (returns current validity).
  inputEl._alchemyValidate = function () { return runValidation(false); };

  return inputEl;
}

/* Validates every field in a form that has been wired with
   attachFieldValidation, returns true only if all pass. Used on submit. */
function validateAllFields(inputEls) {
  var allValid = true;
  inputEls.forEach(function (el) {
    var result = el._alchemyValidate ? el._alchemyValidate() : true;
    if (!result) allValid = false;
  });
  return allValid;
}
