var server = require('server');

server.extend(module.superModule);

server.append('Show', function (req, res, next) {
    var Site = require('dw/system/Site');
    var data = res.getViewData();

    var pulpoARSlug = Site.current.getCustomPreferenceValue('pulpoARSlug');
    var sitePreference = Site.current.getCustomPreferenceValue('enablePulpoAR');
    var enablePulpoSite = sitePreference && sitePreference.value;
    var apiProduct = data.product && data.product.raw;
    var enablePulpoProduct = apiProduct && apiProduct.custom.enablePulpoAR;

    if (apiProduct && (enablePulpoSite === 'YES' || (enablePulpoSite === 'PRODUCT' && enablePulpoProduct)) && !empty(pulpoARSlug)) {
        data.enablePulpo = true;
        data.pulpoARSlug = pulpoARSlug;
        var integrationStyle = apiProduct.custom.pulpoIntegrationStyle;
        data.pulpoIntegrationStyle = (integrationStyle && integrationStyle.value) || 'popup';
        // PulpoAR products are SFCC masters, but the page can be opened with a variant ID
        data.pulpoProductId = (apiProduct.variant || apiProduct.variationGroup ? apiProduct.masterProduct : apiProduct).ID.toLowerCase();
        data.pulpoVariantId = apiProduct.variant ? apiProduct.ID : '';
    } else {
        data.enablePulpo = false;
    }

    res.setViewData(data);

    next();
});

module.exports = server.exports();
