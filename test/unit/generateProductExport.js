'use strict';

/* global describe, it, beforeEach, afterEach */

var assert = require('chai').assert;
var proxyquire = require('proxyquire').noCallThru().noPreserveCache();

var JOB = '../../cartridges/plugin_pulpoar/cartridge/scripts/jobs/generateProductExport';

function Product(props) {
    Object.assign(this, { custom: { enablePulpoAR: true }, online: true, getImage: function () { return null; } }, props);
}

function runExport(products, mode) {
    var output = '';
    function File() {}
    File.IMPEX = 'IMPEX';
    File.SEPARATOR = '/';
    File.prototype = { exists: function () { return false; }, mkdirs: function () {}, createNewFile: function () {} };
    function FileWriter() {}
    FileWriter.prototype = { write: function (text) { output += text; }, close: function () {} };

    var job = proxyquire(JOB, {
        'dw/io/File': File,
        'dw/io/FileWriter': FileWriter,
        'dw/catalog/ProductMgr': { queryAllSiteProducts: function () { return { close: function () {} }; } },
        'dw/system/Site': { getCurrent: function () { return { ID: 'Site' }; } },
        '*/cartridge/scripts/util/collections': { forEach: function (list, callback) { list.forEach(callback); } }
    });
    var params = { ExportPath: 'out', ProcessProducts: mode || 'ALL' };

    job.beforeStep(params);
    job.write(products.map(function (product) { return job.process(product, params); }), params);
    job.afterStep(true);
    return JSON.parse(output).products;
}

describe('generateProductExport', function () {
    beforeEach(function () {
        global.dw = { catalog: { Product: Product } };
    });

    afterEach(function () {
        delete global.dw;
    });

    it('uses the SFCC variant ID as the shade slug and exports its barcode', function () {
        var variant = new Product({ ID: 'Red-01', name: 'Red', variant: true, EAN: '869' });
        var offline = new Product({ ID: 'Red-02', variant: true, online: false });
        var products = runExport([new Product({ ID: 'MASTER1', master: true, variants: [variant, offline] }), variant]);

        assert.lengthOf(products, 1);
        assert.equal(products[0].slug, 'master1');
        assert.lengthOf(products[0].variants, 1);
        assert.equal(products[0].variants[0].slug, 'Red-01');
        assert.equal(products[0].variants[0].barcode, '869');
    });

    it('exports a product without variants as one product with one shade', function () {
        var products = runExport([new Product({ ID: 'SINGLE', EAN: '1' }), new Product({ ID: 'OTHER' })]);
        assert.lengthOf(products, 2);

        assert.equal(products[0].slug, 'single');
        assert.deepEqual(products[0].variants.map(function (v) { return v.slug; }), ['SINGLE']);
    });

    it('skips bundles, sets, variation groups, offline single products and products that are not enabled', function () {
        var products = [{ bundle: true }, { productSet: true }, { variationGroup: true }, { custom: {} }, { online: false }].map(function (props) {
            return new Product(props);
        });

        assert.deepEqual(runExport(products, 'ENABLED'), []);
    });

    it('accepts a category without an image and a brand with several words', function () {
        var product = runExport([new Product({ ID: 'A', brand: 'My Own Brand', primaryCategory: { ID: 'lips', displayName: 'Lips', image: null } })])[0];

        assert.equal(product.category.image, '');
        assert.equal(product.brand.slug, 'my-own-brand');
    });
});
