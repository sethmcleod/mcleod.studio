// shorthand for document ready
$(() => {
  // handle mobile menu toggle
  $(document).on('click', '#header .mobile-btn button', () => {
    $('body').addClass('show-menu');
  });
  $(document).on('click', '#menu .close', () => {
    $('body').removeClass('show-menu');
  });
});
