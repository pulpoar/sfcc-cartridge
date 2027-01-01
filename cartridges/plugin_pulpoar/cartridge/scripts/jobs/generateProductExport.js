'use strict';

var File = require('dw/io/File');
var FileWriter = require('dw/io/FileWriter');
var ProductMgr = require('dw/catalog/ProductMgr');
var currentSite = require('dw/system/Site').getCurrent();
var collections = require('*/cartridge/scripts/util/collections');
var prodIter, fileWriter, isFirstProduct;

/**
 * Initializes resources and configurations before processing the product feed.
 * @param {Object} parameters - Configuration parameters for the job.
 */
function beforeStep(params) {
    var fileName = currentSite.ID + '_pulpo' + '.json';
    var writeFolderPath = [File.IMPEX, params.ExportPath].join(File.SEPARATOR);
    var writeFolder = new File(writeFolderPath);

    var writeFilePath = [writeFolderPath, fileName].join(File.SEPARATOR);
    var writeFile = new File(writeFilePath);

    if (!writeFolder.exists()) {
        writeFolder.mkdirs();
    }

    if (writeFile.exists()) {
        writeFile.remove();
    }

    writeFile.createNewFile();

    fileWriter = new FileWriter(writeFile);
    fileWriter.write('{"products":[');
    isFirstProduct = true;

    prodIter = ProductMgr.queryAllSiteProducts();
}

/**
 * Returns the total count of site products.
 * @returns {number} The total number of products.
 */
function getTotalCount() {
    return prodIter.getCount();
}

/**
 * Reads the next product from the site products iterator.
 * @returns {Object|null} The next product or null if no more products are available.
 */
function read() {
    if (prodIter.hasNext()) {
        return prodIter.next();
    }
    return null;
}

/**
 * Processes a given product and returns its enriched representation for the feed.
 * @param {Object} apiProduct - The product.
 * @returns {Object|null} Enriched representation of the product or null if the product is not suitable for the feed.
 */
function process(apiProduct, params) {
    if ((params.ProcessProducts === 'ENABLED' && apiProduct.custom.enablePulpoAR) || params.ProcessProducts === 'ALL') {
        // Variants are exported with their master. Bundles and sets can't be tried on.
        if (!apiProduct.variant && !apiProduct.variationGroup && !apiProduct.bundle && !apiProduct.productSet
            && (apiProduct.master || apiProduct.online)) {
            return apiProduct;
        }
    }
    return {};
}

/**
 * Returns the feed entry of one shade.
 * @param {dw.catalog.Product} product - A variant, or a product without variants.
 * @returns {Object} The PulpoAR variant. Its slug is the ID that the try-on sends back to add to cart.
 */
function getVariant(product) {
    var image = product.getImage('large');
    return {
        id: product.ID,
        name: product.name,
        image: image ? image.absURL.toString() : '',
        thumbnail_color: product.custom.thumbnailColor,
        slug: product.ID,
        custom_slug: product.ID,
        barcode: product.EAN
    };
}

/**
 * Writes the provided products to the XML feed.
 * @param {Object} products - An iterable object containing products.
 * @param {Object} params - Configuration parameters for the export
 */
function write(products, params) {
    collections.forEach(products, function (product) {
        var productObj = {};
        if (product instanceof dw.catalog.Product) {
            var prodImg = product.getImage('large');
            productObj.id = product.ID;
            productObj.name = product.name;
            productObj.image = prodImg ? prodImg.absURL.toString() : '';
            // The try-on iframe URL uses the ID in lower case
            productObj.slug = product.ID.toLowerCase();
            productObj.variants = [];
            if (product.master) {
                collections.forEach(product.variants, function (variantProduct) {
                    if (variantProduct.online) {
                        productObj.variants.push(getVariant(variantProduct));
                    }
                });
            } else {
                // A product without variants is one PulpoAR product with a single shade
                productObj.variants.push(getVariant(product));
            }
            if (productObj.variants.length === 0) {
                return; // No online shade to try on
            }
            productObj.brand = {};
            var brand = product.brand ? product.brand.toLowerCase().trim().replace(/\s+/g, '-') : '';
            productObj.brand.id = brand;
            productObj.brand.name = product.brand;
            productObj.brand.image = product.custom.brandImg ? product.custom.brandImg.absURL.toString() : '';
            productObj.brand.slug = brand;
            productObj.brand.custom_slug = '';
            productObj.category = {};
            productObj.category.id = product.primaryCategory ? product.primaryCategory.ID : '';
            productObj.category.name = product.primaryCategory ? product.primaryCategory.displayName : '';
            productObj.category.image = product.primaryCategory && product.primaryCategory.image ? product.primaryCategory.image.absURL.toString() : '';
            productObj.category.slug = productObj.category.id;
            productObj.category.custom_slug = '';
            // Written one by one: a whole catalog in one string or array can exceed the SFCC quotas
            fileWriter.write((isFirstProduct ? '' : ',') + JSON.stringify(productObj));
            isFirstProduct = false;
        }
    });
}

/**
 * Finalizes the XML product feed after processing.
 * @param {boolean} success - Indicates if the previous step was successful.
 */
function afterStep(success) {
    if (fileWriter) {
        // A failed export stays invalid JSON, so that it can't be imported as a complete catalog
        if (success) {
            fileWriter.write(']}');
        }
        fileWriter.close();
    }

    if (prodIter) {
        prodIter.close();
    }
}

module.exports = {
    beforeStep: beforeStep,
    getTotalCount: getTotalCount,
    read: read,
    process: process,
    write: write,
    afterStep: afterStep
};
