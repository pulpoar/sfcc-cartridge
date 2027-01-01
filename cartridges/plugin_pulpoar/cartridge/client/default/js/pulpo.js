'use strict';

/* global pulpoar */

/**
 * Shows an alert at the top of the page for 5 seconds
 * @param {boolean} isError - true for an error, false for a success message
 * @param {string} message - text to show
 */
function showMessage(isError, message) {
    if ($('.add-to-cart-messages').length === 0) {
        $('body').append('<div class="add-to-cart-messages"></div>');
    }

    var $alert = $('<div class="alert add-to-basket-alert text-center" role="alert"></div>')
        .addClass(isError ? 'alert-danger' : 'alert-success')
        .text(message);

    $('.add-to-cart-messages').append($alert);

    setTimeout(function () {
        $alert.remove();
    }, 5000);
}

var pendingVariants = [];
var isAdding = false;

/**
 * Adds the next waiting shade to the basket. One request at a time: parallel requests would edit the same basket at once.
 */
function addNextToCart() {
    isAdding = false;
    if (pendingVariants.length === 0) {
        return;
    }

    var $sdk = $('.pulpo-sdk');
    var errorMessage = $sdk.attr('data-add-to-cart-error');
    // The slug of a PulpoAR variant is the SFCC variant product ID
    var variant = pendingVariants.shift();
    var pid = variant && variant.slug;

    if (!pid) {
        showMessage(true, errorMessage);
        addNextToCart();
        return;
    }

    isAdding = true;
    var request;
    try {
        request = $.ajax({
            url: $sdk.attr('data-add-to-cart-url'),
            method: 'POST',
            data: { pid: pid, quantity: 1 },
            // Without a limit, one hanging request would block every later shade
            timeout: 30000
        });
    } catch (e) {
        // A store's own Ajax handler failed: show the error and go on with the next shade
        console.error(e); // eslint-disable-line no-console
        request = $.Deferred().reject();
    }

    request.done(function (response) {
        // First, so that an error in a store's own event handler can't stop the queue
        addNextToCart();
        $('.minicart').trigger('count:update', response);
        if (!response.error) {
            // Makes SFRA reload the mini-cart contents
            $('body').trigger('product:afterAddToCart', response);
        }
        showMessage(response.error, response.message);
    }).fail(function () {
        // Unlike the "error" option, this also runs when a store's "beforeSend" cancels the request
        addNextToCart();
        showMessage(true, errorMessage);
    });
}

$(function () {
    $(document).on('click', '#toggle-pulpo', function () {
        $('#pulpo-image-embed').toggleClass('d-none');
        $('.primary-images').toggleClass('d-none');
    });

    // The SDK script can be missing: no URL configured, blocked or offline
    if (typeof pulpoar === 'undefined') {
        return;
    }

    pulpoar.onAddToCart(function (variants) {
        pendingVariants = pendingVariants.concat(variants);
        if (!isAdding) {
            addNextToCart();
        }
    });

    // Page opened with a shade already chosen. The SDK holds the call until the try-on is ready.
    var currentVariant = $('[data-pulpo-variant]').attr('data-pulpo-variant');
    if (currentVariant) {
        pulpoar.applyVariantsWithCatalog([currentVariant]);
    }

    // SFRA event. It also fires for quantity changes, which must not reset a shade chosen in the try-on.
    $('body').on('product:afterAttributeSelect', function (e, response) {
        var product = response.data.product;
        // Quick views show another product
        if (response.container.closest('.modal').length > 0) {
            return;
        }
        // Until every attribute is chosen this is still the master
        if (product.productType === 'variant' && product.id !== currentVariant) {
            pulpoar.applyVariantsWithCatalog([product.id]);
        }
        // Also remembers the master, so that a shade can be cleared and chosen again
        currentVariant = product.id;
    });
});
