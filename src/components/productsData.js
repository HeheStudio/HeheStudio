// Also read by netlify/functions/checkout.mjs, so keep this file plain JavaScript
const productsData = [
    {
        id: "custom-shelf",
        title: "HEHE Custom Shelf",
        summary: "A made-to-measure shelf you design yourself. Set the size, shelves and materials in 3D, and see the price as you go.",
        mainImage: "/HEHE-Custom-Shelf.png",
        shapediverApp: {
            App_URL: "https://appbuilder.shapediver.com/v1/main/latest/?slug=hehedesign-currentdesigninfo-custom-shelf",
            modelName: "260323 HEHE Custom Shelf",
            checkout: true, // "Add to cart" in the App Builder opens Stripe checkout
        },
        // The "Cutting files" button in the model. Emailed by hand, nothing is posted.
        // Keep the price the same as in the Grasshopper file, or the checkout refuses the order.
        cuttingFilesPrice: 5,
        acceptOrders: true,
    },
    {
        id: "floating-shelf",
        title: "HEHE Floating Shelf",
        summary: "A made-to-measure floating shelf with hidden wall fixings. Choose the length, depth, thickness and material in 3D.",
        mainImage: "/HEHE-Floating-Shelf.png",
        shapediverApp: {
            App_URL: "https://appbuilder.shapediver.com/v1/main/latest/?slug=hehedesign-currentdesigninfo-floating-shelf",
            modelName: "270109 Floating Shelf",
            checkout: true,
        },
        // The model still has test prices. Change to true once the prices are real.
        acceptOrders: false,
    },
]

export default productsData;
