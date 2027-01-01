# plugin\_pulpoar (SFRA)

This is the repository for the plugin\_pulpoar cartridge. This plugin enhances the app\_storefront\_base cartridge by integrating PulpoAR Virtual Try-on.

### Update Site Cartridge Path(s)

The cartridge requires the `app_storefront_base` cartridge from [Storefront Reference Architecture](https://github.com/salesforceCommerceCloud/storefront-reference-architecture).

To update your site cartridge path:

1. Log in to Business Manager.
2. Go to **Administration** > **Sites** > **Manage Sites**.
3. Select the site where you want to use this cartridge. Example site identifier: `RefArch`.
4. Click the **Settings** tab.
5. In the **Cartridges** field, add the new cartridge path: `plugin_pulpoar`. It must be added _before_ the path for `app_storefront_base`. Example path: `plugin_pulpoar:app_storefront_base`
6. Click **Apply**

### Import Custom Metadata

1. Zip the [metadata](./metadata) folder with any zip tool.
2. Log in to Business Manager
3. Go to **Administration** > **Site Development** > **Site Import & Export**
4. Click **Browse**
5. Select the `metadata.zip` file from the root of the repo
6. Click **Upload**
7. Select `instance/metadata.zip`
8. Click **Import**
9. Click **OK**

This import creates the following custom attributes and job definition:

**Product attributes** (under the **Pulpo AR Configs** group):

| Attribute | Type | Description |
| :--- | :--- | :--- |
| `enablePulpoAR` | Boolean | Enables Virtual Try-on for this specific product. Required when the site preference is set to `YES FOR SELECTED PRODUCTS`. |
| `pulpoIntegrationStyle` | Enum (`popup`, `embed`, `image`) | Controls how the Virtual Try-on appears on this product's detail page. Defaults to `popup`. |
| `thumbnailColor` | String | Variant-level color value used in the product export feed. |
| `brandImg` | Image | Brand image used in the product export feed. |

**Site Preferences** (under the **Pulpo AR Configs** group):

| Attribute | Type | Description |
| :--- | :--- | :--- |
| `enablePulpoAR` | Enum | Controls the activation scope. See Configuration Step 1. |
| `pulpoARSlug` | String | Your PulpoAR project slug. |
| `pulpoSDKurl` | String | URL to the PulpoAR plugin SDK script. |

# Upgrading from 0.0.1

Earlier versions sent the variant slug to the basket in upper case, and this README asked for lower-case slugs. They also turned the product ID in the try-on URL into lower case. Both IDs are now used unchanged. Follow this order:

1. In PulpoAR, check both kinds of slug:
   - Variant slug: the exact SFCC variant product ID. For IDs in upper case, the old version keeps working with these slugs.
   - Product slug: the exact SFCC master product ID, or the product's own ID if it has no variants. PulpoAR product URLs are case-sensitive. The old version used lower case, and the variant ID on pages opened with a variant. Products whose slug is a variant ID, or a lower-case copy of an ID with capitals, are no longer found. If you have any, do this for each master (or product without variants) before the upgrade:
     1. Keep the product slugs. Set **Custom slug** in PulpoAR to the exact master product ID (or the product's own ID) on **every** PulpoAR product with shades of that master, including one whose slug is already the master ID. Several products can share one custom slug.
     2. If a shade is in more than one of these products, keep it in the product whose slug is that shade's variant ID, and delete the other copies. Otherwise the try-on shows it twice.
     3. Check the variant slugs again. PulpoAR can refuse a slug that another shade in the project already has, so a copy may have had a different one.

     The old and the new version then both work with these products.
2. If you use only the Page Designer component and **Enable Pulpo AR** is **NO**, set it to **YES FOR PAGE DESIGNER ONLY**. With **NO**, the new version doesn't load the SDK. Do this on every instance, including Production: code replication doesn't copy site preferences.
3. On a sandbox or Staging, prepare a new code version that contains **all** your cartridges, and do steps 4 to 6 there. **Add** in Business Manager creates an empty code version, so upload every cartridge to it. Activating a version without `app_storefront_base` or your other cartridges breaks the whole storefront.
4. If another cartridge has its own copy of `productDetails.isml`, `descriptionAndDetails.isml`, `pulpoModal.isml`, `pulpoEmbed.isml` or `pulpoSDK.isml`, merge the changes from this version into it.
5. Delete `main.js` from this cartridge's `client/default/js` and `static/default/js` folders. If your own `main.js` includes `pulpo`, remove that line, then compile and upload that cartridge again. Otherwise the script runs twice.
6. Upload the new version of this cartridge.
7. Activate the new code version and test it. If you used a sandbox, repeat steps 3 to 7 on Staging. Then replicate the code from Staging to Production.

# Template Conflicts

Each template in the following table is present in multiple cartridges. If the file exists in the app\_storefront\_base cartridge and in this plugin cartridge, the plugin template overrides the base template. The presence of a template file in multiple plugin cartridges indicates a conflict that you have to resolve in a customization cartridge. However, if you are using only one of the conflicting plugin cartridges, no action is necessary.

| Template File | Cartridge | Location |
| :--- | :--- | :--- |
|productDetails.isml|app\_storefront\_base|cartridge/templates/default/product/productDetails.isml|
|productDetails.isml|app\_storefront\_base|cartridge/templates/default/product/components/descriptionAndDetails.isml|

The client script, `cartridge/client/default/js/pulpo.js`, is loaded as its own file by the `app.template.afterFooter` hook. The cartridge doesn't override `main.js`.

> **Note:** All VTO iframes include the `allow="camera https://plugin.pulpoar.com"` attribute, which grants only the embedded PulpoAR experience access to the shopper's camera for live try-on. If you customize any template that contains a VTO iframe, this attribute must be preserved — without it, the browser will block camera access and the try-on will not work.

# Getting Started

1. Clone this repository. (The name of the top-level folder is plugin\_pulpoar.)
2. In the top-level plugin\_pulpoar folder, enter the following command: `npm install`. (This command installs all of the package dependencies required for this plugin.)
3. After you change `pulpo.js`, enter the following command: `npm run compile:js`. (You don't need the Storefront Reference Architecture code for this. `static/default/css/pulpo.css` is plain CSS and isn't compiled.)
4. To run the unit tests, enter the following command: `npm test`
5. Use any WebDav client to upload your cartridge like Prophet or CyberDuck.


# NPM scripts

* Use the provided NPM scripts to compile the cartridge.

## Compiling your application

* npm run compile:js - Compiles all js files and aggregates them.

## Linting your code

* npm run lint - Execute linting for all JavaScript and SCSS files in the project. You should run this command before committing your code.

---

# Configuration

## Step 1: Configure Site Preferences

After importing the metadata, go to **Merchant Tools** > **Site Preferences** > **Custom Preferences** and select the **Pulpo AR Configs** group.

### Enable Pulpo AR

| Value | Behavior |
| :--- | :--- |
| **NO** (default) | Virtual Try-on does not appear on any product detail page, and the SDK is not loaded on any page. |
| **YES FOR ALL PRODUCTS** | Virtual Try-on appears on every product detail page, except product sets and bundles. |
| **YES FOR SELECTED PRODUCTS** | Virtual Try-on appears only on products where the product-level `enablePulpoAR` boolean is `true`. |
| **YES FOR PAGE DESIGNER ONLY** | Virtual Try-on does not appear on product detail pages. The Page Designer component remains available. |

### Pulpo AR Project Slug

Your PulpoAR project identifier. This value is used to build the Virtual Try-on iframe URLs:

```
https://plugin.pulpoar.com/vto/{slug}/product/{productId}
```

**Required.** If empty, the Virtual Try-on button and embeds will not appear on product detail pages — the controller disables VTO when the slug is missing.

### Pulpo AR SDK Url

The URL to the PulpoAR plugin SDK script. The cartridge injects this as a `<script>` tag in the page footer via the `app.template.afterFooter` hook.

> **Note:** The SDK URL is:
> ```
> https://cdn.jsdelivr.net/npm/@pulpoar/plugin-sdk@latest/dist/index.iife.js
> ```
> This is a lightweight ~2KB connector script. It exposes a global `pulpoar` object that the cartridge uses for add-to-cart, product navigation, and variant sync events between the storefront and the AR experience.

**Required for full functionality.** If empty, the SDK script is not loaded. The VTO iframes will still render, but the following features require the SDK:
- Add to cart from within the AR experience
- Color swatch synchronization between the product page and the AR experience

---

## Step 2: Configure Product Attributes

For each product that should display Virtual Try-on, open the product in Business Manager and configure the **Pulpo AR Configs** attribute group.

**Path:** **Merchant Tools** > **Products** > *(select a product)* > **Pulpo AR Configs**

### Enable Pulpo AR (product-level)

Only relevant when the site preference is set to **YES FOR SELECTED PRODUCTS**. Set to `true` on each product that should display VTO.

### Pulpo Integration Style

Controls how the Virtual Try-on experience appears on the product detail page:

| Value | Behavior |
| :--- | :--- |
| **Pop-Up** (`popup`) — default | A "Virtual Try-on" button appears below add-to-cart. Clicking it opens a Bootstrap modal with the VTO iframe (1160×700px on desktop, full screen on tablet and mobile). |
| **Embed to Details** (`embed`) | The VTO iframe is embedded as a collapsible section in the description and details area (100% width, 720px height). |
| **Embed to Images** (`image`) | A "Virtual Try-on" button appears below add-to-cart. Clicking it replaces the product image carousel with the VTO iframe (100% width, 720px height). Click again to toggle back. |

If this attribute has no value on a product, `popup` is used.

---

## Step 3: Product Export Job (Optional)

The cartridge includes a scheduled job that exports product catalog data as a JSON feed for PulpoAR's platform. This job is only needed if PulpoAR requires a catalog sync.

The job definition is included in `metadata/jobs.xml` and is imported with the metadata zip.

**Path:** **Administration** > **Operations** > **Jobs** > **Pulpo Product Export**

### Parameters

| Parameter | Default | Description |
| :--- | :--- | :--- |
| **ExportPath** | `src/export/pulpo` | IMPEX subdirectory for the output file. The file is named `{SiteID}_pulpo.json`. |
| **ProcessProducts** | `ENABLED` | `ENABLED` — export only products where the product-level `enablePulpoAR` is `true`. `ALL` — export the whole catalog. |

### Output format

The job exports master products with their variants, and products without variants as one product with a single variant. Bundles, product sets and products without an online variant are skipped. If the job fails, the file is left as incomplete JSON. For each product, the JSON includes:

- `id`, `name`, `image` (large image URL), `slug` (product ID, as used in the iframe URL)
- `variants[]` — online variants only, each with: `id`, `name`, `image`, `thumbnail_color` (from `thumbnailColor` custom attribute), `slug` and `custom_slug` (SFCC variant product ID), `barcode` (EAN)
- `brand` — `id` (slugified), `name`, `image` (from `brandImg` custom attribute), `slug`
- `category` — primary category `id`, `name`, `image`, `slug`

### Scheduling

The imported job is disabled by default (one-time trigger, not enabled). To run it on a schedule:

1. Open the job in **Administration** > **Operations** > **Jobs** > **Pulpo Product Export**.
2. Go to the **Schedule** tab.
3. Configure a recurring trigger (e.g. daily).

---

## Step 4: Page Designer Component (Optional)

A Page Designer component called **"Pulpo AR"** is available under **Commerce Assets** for placing a standalone Virtual Try-on experience on any content page.

**Path:** **Merchant Tools** > **Page Designer** > edit a page > add component > **Commerce Assets** > **Pulpo AR**

| Component Attribute | Description |
| :--- | :--- |
| **Pulpo AR Project Slug** | Optional. Overrides the site-level `pulpoARSlug` for this component instance. If left empty, the site preference value is used. |

This component renders a project-level VTO experience — it is not tied to a specific product. The iframe URL is `https://plugin.pulpoar.com/vto/{slug}` (without a product ID).

The component is shown whatever the `enablePulpoAR` site preference is, as long as `pulpoARSlug` is set (either at the site level or as a component-level override). Add to cart from the component needs the SDK, so set the preference to any value except **NO**. If the slug is missing, a "Missing project slug" message is displayed instead.

---

# Client-Side Behavior

The cartridge loads a client-side script (`pulpo.js`) that wires up the following behaviors automatically:

| Behavior | How it works |
| :--- | :--- |
| **Add to cart from AR** | The SDK's `onAddToCart` event fires with the shades the shopper adds inside the AR experience. The cartridge posts them to `Cart-AddProduct` one after another, with `pid` set to the variant slug and `quantity: 1`. A success or error alert appears for 5 seconds and the minicart count updates. |
| **Go to product** | The AR experience opens the product's `web_link` in a new tab itself, so the cartridge does nothing. |
| **Shade sync** | When a shopper chooses a shade on the product page, the cartridge calls `pulpoar.applyVariantsWithCatalog()` with the SFCC variant product ID. It uses SFRA's `product:afterAttributeSelect` event, once every attribute is chosen. A page opened with a variant ID applies that shade at the start. |
| **Image toggle** | In **Embed to Images** mode, the "Virtual Try-on" button (id `toggle-pulpo`) toggles visibility between the product image carousel and the VTO iframe. |

> **Note on product ID mapping:** In PulpoAR, set each product's slug to the exact SFCC master product ID, and each variant's slug to the exact SFCC variant product ID that the basket accepts. For a product without variants, use its own ID for both. Upper and lower case must match.

---

# Quick Checklist

- [ ] Cartridge uploaded via WebDAV
- [ ] Cartridge path: `plugin_pulpoar` added before `app_storefront_base`
- [ ] Metadata imported (attributes, job definition)
- [ ] Site preference **Enable Pulpo AR** set to desired mode
- [ ] Site preference **Pulpo AR Project Slug** configured
- [ ] Site preference **Pulpo AR SDK Url** set to `https://cdn.jsdelivr.net/npm/@pulpoar/plugin-sdk@latest/dist/index.iife.js`
- [ ] For **YES FOR SELECTED PRODUCTS** mode: product-level `enablePulpoAR` set to `true` on each product
- [ ] `pulpoIntegrationStyle` set on products that should not use the default `popup`
- [ ] Product export job scheduled if catalog sync is needed
- [ ] No conflicting template overrides from other plugin cartridges
