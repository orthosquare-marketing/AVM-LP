/*
 * WhatsApp booking message for the clinic's Wati number, added 2026-11-30.
 * Kept at the site root because /assets/* is rewritten to another domain
 * (see vercel.json).
 *
 * Every WhatsApp link on the site points to wa.me/15559763684 with the message
 * below, written into the page so it works even without this script. Wati has
 * a rule matching "book my FREE dental consultation" that labels the chat
 * lead_source=Website, routes it to Customer Support and replies, so keep that
 * phrase in the message.
 *
 * On click, this fills Name, Phone and PIN into the message: from a form the
 * visitor has typed into on the page, or else from the last form they sent
 * (saved when the form is submitted, so it is there on the thank-you page).
 * Nothing leaves the browser except through WhatsApp, which the visitor sees
 * before sending.
 */
(function () {
  var NUMBER = '15559763684';
  var KEY = 'avm_wa_lead';

  function text(d) {
    d = d || {};
    function line(label, v) { return label + ':' + (v ? ' ' + v : ''); }
    return [
      'Hi there! \uD83D\uDC4B',
      'I want to book my FREE dental consultation + X-ray/3D scan \uD83E\uDDB7',
      '',
      'My Details:',
      line('Name', d.name),
      line('Phone Number', d.phone),
      line('Area & PIN Code', d.pin),
      line('Dental Concern (if any)'),
      line('Preferred Date & Time'),
      '',
      // Tells the team answering the shared WhatsApp that this chat is an
      // AVMSmiles website lead, and from which page.
      'Source: AVMSmiles website (' + location.hostname + location.pathname + ')'
    ].join('\n');
  }

  function href(d) { return 'https://wa.me/' + NUMBER + '?text=' + encodeURIComponent(text(d)); }

  function first(root, names) {
    for (var i = 0; i < names.length; i++) {
      var els = root.querySelectorAll('input[name="' + names[i] + '"]');
      for (var j = 0; j < els.length; j++) {
        var v = (els[j].value || '').trim();
        if (v) return v;
      }
    }
    return '';
  }

  function read(root) {
    var name = (first(root, ['firstName', 'desktopFirstName', 'mobileFirstName']) + ' ' +
      first(root, ['lastName', 'desktopLastName', 'mobileLastName'])).trim();
    var phone = first(root, ['phone', 'phoneNumber', 'desktopPhoneNumber', 'mobilePhoneNumber'])
      .replace(/\D/g, '').slice(-10);
    var pin = first(root, ['pincode', 'pinCode', 'pincode_desktop', 'pincode_mobile', 'desktopPinCode', 'mobilePinCode'])
      .replace(/\D/g, '');
    return { name: name, phone: phone.length === 10 ? phone : '', pin: pin.length === 6 ? pin : '' };
  }

  function saved() {
    try { return JSON.parse(sessionStorage.getItem(KEY) || '{}'); } catch (e) { return {}; }
  }

  // Remember the details of a lead form when it is sent.
  document.addEventListener('submit', function (e) {
    var d = read(e.target);
    if (!d.phone && !d.name) return;
    try { sessionStorage.setItem(KEY, JSON.stringify(d)); } catch (err) { /* storage blocked */ }
  }, true);

  function fill(e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href*="wa.me/' + NUMBER + '"]') : null;
    if (!a) return;
    var now = read(document), last = saved();
    a.href = href({ name: now.name || last.name, phone: now.phone || last.phone, pin: now.pin || last.pin });
  }
  // Capture, so the link is updated before the browser follows it.
  document.addEventListener('click', fill, true);
  document.addEventListener('auxclick', fill, true);
})();
