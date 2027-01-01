'use strict';

/* global describe, it, beforeEach, afterEach */

var assert = require('chai').assert;
var proxyquire = require('proxyquire').noCallThru().noPreserveCache();

function show(product, sitePreference) {
    var data = { product: product };
    var preferences = { enablePulpoAR: sitePreference, pulpoARSlug: 'my-project' };
    var handler;

    module.constructor.prototype.superModule = {};
    proxyquire('../../cartridges/plugin_pulpoar/cartridge/controllers/Product', {
        server: {
            extend: function () {},
            append: function (name, callback) { handler = callback; },
            exports: function () { return {}; }
        },
        'dw/system/Site': { current: { getCustomPreferenceValue: function (id) { return preferences[id]; } } }
    });
    handler({}, { getViewData: function () { return data; }, setViewData: function () {} }, function () {});
    return data;
}

describe('Product-Show', function () {
    beforeEach(function () {
        global.empty = function (value) { return !value; };
    });

    afterEach(function () {
        delete global.empty;
        delete module.constructor.prototype.superModule;
    });

    it('falls back to the popup when the product has no integration style', function () {
        [undefined, null, { value: null }].forEach(function (style) {
            var data = show({ raw: { ID: 'ABC', custom: { pulpoIntegrationStyle: style } } }, { value: 'YES' });
            assert.equal(data.pulpoIntegrationStyle, 'popup');
        });
    });

    it('uses the master ID in the try-on URL when the page is opened with a variant', function () {
        var data = show({ raw: { ID: 'ABC-01', variant: true, masterProduct: { ID: 'ABC' }, custom: {} } }, { value: 'YES' });
        assert.equal(data.pulpoProductId, 'ABC');
        assert.equal(data.pulpoVariantId, 'ABC-01');
    });

    it('uses the master ID for a variation group, without a chosen shade', function () {
        var data = show({ raw: { ID: 'ABC-G', variationGroup: true, masterProduct: { ID: 'ABC' }, custom: {} } }, { value: 'YES' });
        assert.equal(data.pulpoProductId, 'ABC');
        assert.equal(data.pulpoVariantId, '');
    });

    it('stays off for sets and bundles, and without a site preference, a product, or the product flag', function () {
        assert.isFalse(show({ raw: { ID: 'A', productSet: true, custom: {} } }, { value: 'YES' }).enablePulpo);
        assert.isFalse(show({ raw: { ID: 'A', bundle: true, custom: {} } }, { value: 'YES' }).enablePulpo);
        assert.isFalse(show({ raw: { ID: 'A', custom: {} } }, null).enablePulpo);
        assert.isFalse(show(undefined, { value: 'YES' }).enablePulpo);
        assert.isFalse(show({ raw: { ID: 'A', custom: {} } }, { value: 'PRODUCT' }).enablePulpo);
    });
});
