// Blocks copying, the right-click menu, text selection and some keyboard shortcuts (including print)
// on the featured tours page only. Meron's decision, 30/11/2026 (docs/architecture.md section 11).
// Tour pages must NOT load this file: buyers copy the meeting point and print the page.
// It only discourages casual copying: it does nothing when JavaScript is turned off.
(function(){
  document.addEventListener('copy',        function(e){ e.preventDefault(); });
  document.addEventListener('cut',         function(e){ e.preventDefault(); });
  document.addEventListener('contextmenu', function(e){ e.preventDefault(); });
  document.addEventListener('keydown', function(e){
    var k = e.key ? e.key.toLowerCase() : '';
    if ((e.ctrlKey || e.metaKey) && ['c','x','a','u','s','p'].includes(k)) e.preventDefault();
    if (e.key === 'F12') e.preventDefault();
  });
  document.body.style.userSelect = 'none';
  document.body.style.webkitUserSelect = 'none';
})();
