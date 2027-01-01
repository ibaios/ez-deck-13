// The add/edit form of an admin page, in a modal dialog (jokoak.php, hub.php, egitekoak.php).
//   <dialog class="modal" [data-open] [data-return="url"] [data-unsaved]>
//     data-open:    open on page load (editing, or a save that failed)
//     data-return:  editing: the page's URL without ?edit=. Closing the dialog puts it in the
//                   address bar without reloading; the page is only reloaded if a new item
//                   is added next, to get an empty form
//     data-unsaved: the form already has changes that were not saved (failed save)
//   [data-modal-open], [data-modal-close]: buttons that open and close it
// Load it last: it compares the form with how the page's own script left it.
// A page can set the class "restoring" on <html> to stay hidden until the scroll
// position is restored; it is removed here.
(function () {
  var root = document.documentElement;
  var modal = document.querySelector('dialog.modal');
  if (!modal) { root.classList.remove('restoring'); return; }
  var form = modal.querySelector('form');
  var returnUrl = modal.dataset.return;
  var KEY = 'ezdeck13-admin-scroll'; // scroll position, kept across the page's own reloads
  var NEW_KEY = 'ezdeck13-admin-new'; // open the empty form after the reload

  function saveScroll() {
    try { sessionStorage.setItem(KEY, JSON.stringify({ path: location.pathname, y: window.scrollY })); } catch (e) {}
  }
  try {
    var saved = JSON.parse(sessionStorage.getItem(KEY));
    sessionStorage.removeItem(KEY);
    if (saved && saved.path === location.pathname) window.scrollTo(0, saved.y);
  } catch (e) {}
  root.classList.remove('restoring'); // before opening the dialog: hidden fields can't get the focus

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

  document.querySelectorAll('[data-modal-open]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (!returnUrl) { open(); return; }
      // The form still holds the item that was edited: load the page with an empty one
      saveScroll();
      try { sessionStorage.setItem(NEW_KEY, location.pathname); } catch (e) {}
      location.replace(returnUrl);
    });
  });
  modal.querySelectorAll('[data-modal-close]').forEach(function (b) {
    b.addEventListener('click', function () { if (mayClose()) modal.close(); });
  });
  modal.addEventListener('cancel', function (e) { // Escape
    if (e.target === modal && !mayClose()) e.preventDefault();
  });
  modal.addEventListener('close', function () {
    if (returnUrl) history.replaceState(null, '', returnUrl);
  });

  var openNew = false;
  try {
    openNew = sessionStorage.getItem(NEW_KEY) === location.pathname;
    sessionStorage.removeItem(NEW_KEY);
  } catch (e) {}
  if ('open' in modal.dataset || openNew) open();
})();
