/**
 * Lead forms on /implant-10999 and /aligners-24999 (the form under the hero and the popup).
 *
 * Each form names its sheet tab and treatment: data-sheet-tab, data-treatment.
 * Same endpoint, attribution and `form_submitted` event as the other pages. The event fires only after the sheet confirms the lead, and the
 * visitor then goes to /thank-you.
 */
(function () {
  var WEB_APP_URL =
    "https://script.google.com/macros/s/AKfycbxWHqGy8bvnsq6V5cZ92GlygtiHhWpxB3cRyrAmLt2jCz1lNstZtgFbWflVC82_vS6R/exec";
  var THANK_YOU_URL = "https://dentaloffers.avmsmiles.com/thank-you";
  var UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"];

  // Autofill can deliver "+91 98765 43210" into a field that already shows +91.
  function tenDigits(raw) {
    var digits = raw.replace(/^\s*\+\s*91/, "").replace(/\D/g, "");
    if (digits.length >= 12 && digits.indexOf("91") === 0) digits = digits.slice(2);
    if (digits.length >= 11 && digits.charAt(0) === "0") digits = digits.slice(1);
    return digits.slice(0, 10);
  }

  // Returns the first problem as [field name, message], or null.
  function problem(v) {
    if (!v.firstName) return ["firstName", "Please enter your first name."];
    if (v.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) return ["email", "Please enter a valid email address."];
    if (!/^[6-9]\d{9}$/.test(v.phone)) return ["phone", "Please enter a valid 10-digit mobile number."];
    if (!/^[1-9]\d{5}$/.test(v.pincode)) return ["pincode", "Please enter a valid 6-digit PIN code."];
    if (!v.consent) return ["consent", "Please accept the privacy policy and consent to be contacted."];
    return null;
  }

  function postLead(v, form) {
    var params = new URLSearchParams(location.search);
    var body = new URLSearchParams();
    ["firstName", "lastName", "email", "phone", "pincode"].forEach(function (k) { body.append(k, v[k]); });
    body.append("consent", "yes");
    body.append("date", new Date().toISOString());
    body.append("sheet_tab", form.dataset.sheetTab);
    body.append("treatment", form.dataset.treatment);
    UTM_KEYS.forEach(function (k) { body.append(k, params.get(k) || ""); });
    if (window.AVMAttribution) {
      var ids = window.AVMAttribution.get();
      window.AVMAttribution.keys.forEach(function (k) { body.append(k, ids[k] || ""); });
    }
    return fetch(WEB_APP_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
      body: body.toString()
    }).then(function (res) {
      return res.text().then(function (text) {
        if (!res.ok || text.trim().toLowerCase() !== "ok") throw new Error("Lead not saved");
      });
    });
  }

  function init(form) {
    var errorEl = form.querySelector("[data-form-error]");
    var button = form.querySelector('button[type="submit"]');
    var label = form.querySelector("[data-btn-label]");
    var idleLabel = label.textContent;
    var busy = false;

    function field(name) { return form.querySelector('[name="' + name + '"]'); }
    function value(name) { return field(name).value.trim(); }

    function setBusy(on) {
      busy = on;
      button.disabled = on;
      label.textContent = on ? "Sending..." : idleLabel;
    }
    function showError(message) {
      errorEl.textContent = message;
      errorEl.classList.remove("hidden");
      errorEl.classList.add("flex");
    }
    function clearError() {
      errorEl.classList.add("hidden");
      errorEl.classList.remove("flex");
      form.querySelectorAll('[aria-invalid="true"]').forEach(function (el) { el.removeAttribute("aria-invalid"); });
    }

    function tidyPhone() {
      var input = field("phone");
      if (/^\s*\+\s*9?$/.test(input.value)) return; // "+91" still being typed
      var next = tenDigits(input.value);
      if (next !== input.value) input.value = next;
    }
    field("phone").addEventListener("input", tidyPhone);
    field("phone").addEventListener("change", tidyPhone);

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (busy) return;
      clearError();
      tidyPhone();

      var values = {
        firstName: value("firstName"),
        lastName: value("lastName"),
        email: value("email"),
        phone: value("phone"),
        pincode: value("pincode"),
        consent: field("consent").checked
      };
      var bad = problem(values);
      if (bad) {
        showError(bad[1]);
        field(bad[0]).setAttribute("aria-invalid", "true");
        field(bad[0]).focus();
        return;
      }
      if (value("hp_leave_blank")) return; // hidden field: only a bot fills it

      setBusy(true);
      postLead(values, form)
        .then(function () {
          form.dataset.submitted = ""; // tells the popup not to open by itself again
          if (!window.AVMTracking) return;
          // The lead is saved, so a tracking failure must not show as an error.
          return window.AVMTracking.formSubmitted(form, {
            form_name: "lead form",
            form_location: form.dataset.location,
            treatment: form.dataset.treatment,
            values: values
          }).catch(function () {});
        })
        .then(function () { location.href = THANK_YOU_URL; })
        .catch(function () {
          setBusy(false);
          showError("Something went wrong. Please try again, or call us on +91 93729 52158.");
        });
    });

    // Back from /thank-you can restore the page with the button still "Sending...".
    window.addEventListener("pageshow", function (event) {
      if (event.persisted) setBusy(false);
    });
  }

  document.querySelectorAll("form[data-lead-form]").forEach(init);
})();
