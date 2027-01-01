'use strict';

/**
 * Renders the Pulpo AR SDK and the storefront script
 * @returns {void}
 */
exports.afterFooter = function () {
    var Site = require('dw/system/Site');

    var pulpoSDKurl = Site.current.getCustomPreferenceValue('pulpoSDKurl');
    var sitePreference = Site.current.getCustomPreferenceValue('enablePulpoAR');

    if (!sitePreference || !sitePreference.value || sitePreference.value === 'NO') {
        return;
    }

    var ISML = require('dw/template/ISML');
    var URLUtils = require('dw/web/URLUtils');
    var addToCartUrl = URLUtils.url('Cart-AddProduct');

    ISML.renderTemplate('pulpoSDK', {
        pulpoSDKurl: pulpoSDKurl,
        addToCartUrl: addToCartUrl
    });
};
