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

/**
 * Adds the shades to the basket one after another: parallel requests would edit the same basket at once
 * @param {Object[]} variants - PulpoAR variants, whose slug is the SFCC variant product ID
 */
function addToCart(variants) {
    if (variants.length === 0) {
        return;
    }

    var $sdk = $('.pulpo-sdk');
    var errorMessage = $sdk.attr('data-add-to-cart-error');
    var next = function () {
        addToCart(variants.slice(1));
    };

    if (!variants[0].slug) {
        showMessage(true, errorMessage);
        next();
        return;
    }

    $.ajax({
        url: $sdk.attr('data-add-to-cart-url'),
        method: 'POST',
        data: { pid: variants[0].slug, quantity: 1 },
        success: function (response) {
            $('.minicart').trigger('count:update', response);
            if (!response.error) {
                // Makes SFRA reload the mini-cart contents
                $('body').trigger('product:afterAddToCart', response);
            }
            showMessage(response.error, response.message);
        },
        error: function () {
            showMessage(true, errorMessage);
        },
        complete: next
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

    pulpoar.onAddToCart(addToCart);

    // Page opened with a shade already chosen. The SDK holds the call until the try-on is ready.
    var currentVariant = $('[data-pulpo-variant]').attr('data-pulpo-variant');
    if (currentVariant) {
        pulpoar.applyVariantsWithCatalog([currentVariant]);
    }

    // SFRA event. It also fires for quantity changes, which must not reset a shade chosen in the try-on.
    $('body').on('product:afterAttributeSelect', function (e, response) {
        var product = response.data.product;
        // Until every attribute is chosen this is still the master. Quick views show another product.
        if (product.productType === 'variant' && product.id !== currentVariant && response.container.closest('.modal').length === 0) {
            currentVariant = product.id;
            pulpoar.applyVariantsWithCatalog([currentVariant]);
        }
    });
});
