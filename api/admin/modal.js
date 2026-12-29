// The add/edit form of an admin page, in a modal dialog (jokoak.php, hub.php, egitekoak.php).
//   <dialog class="modal" [data-open] [data-return="url"] [data-unsaved]>
//     data-open:    open on page load (editing, or a save that failed)
//     data-return:  editing: closing the dialog goes to this URL (the page without ?edit=)
//     data-unsaved: the form already has changes that were not saved (failed save)
//   [data-modal-open], [data-modal-close]: buttons that open and close it
// Load it last: it compares the form with how the page's own script left it.
(function () {
  var modal = document.querySelector('dialog.modal');
  if (!modal) return;
  var form = modal.querySelector('form');
  var returnUrl = modal.dataset.return;
  var KEY = 'ezdeck13-admin-scroll'; // scroll position, kept across the page's own reloads

  function saveScroll() {
    try { sessionStorage.setItem(KEY, JSON.stringify({ path: location.pathname, y: window.scrollY })); } catch (e) {}
  }
  try {
    var saved = JSON.parse(sessionStorage.getItem(KEY));
    sessionStorage.removeItem(KEY);
    if (saved && saved.path === location.pathname) window.scrollTo(0, saved.y);
  } catch (e) {}

  document.addEventListener('submit', function (e) { if (!e.defaultPrevented) saveScroll(); });
  document.addEventListener('click', function (e) { if (e.target.closest('a[href*="edit="]')) saveScroll(); });

  function formState() { return new URLSearchParams(new FormData(form)).toString(); }
  var initial = formState();

  // A new item's form keeps its contents when closed; an edited one's are lost
  function mayClose() {
    if (!returnUrl) return true;
    if (!('unsaved' in modal.dataset) && formState() === initial) return true;
    return confirm('Gorde gabeko aldaketak galduko dira. Itxi nahi duzu?');
  }

  function open() {
    modal.showModal();
    modal.dispatchEvent(new Event('modal-open'));
  }

  document.querySelectorAll('[data-modal-open]').forEach(function (b) { b.addEventListener('click', open); });
  modal.querySelectorAll('[data-modal-close]').forEach(function (b) {
    b.addEventListener('click', function () { if (mayClose()) modal.close(); });
  });
  modal.addEventListener('cancel', function (e) { // Escape
    if (e.target === modal && !mayClose()) e.preventDefault();
  });
  modal.addEventListener('close', function () {
    if (!returnUrl) return;
    saveScroll();
    location.replace(returnUrl);
  });

  if ('open' in modal.dataset) open();
})();
