// Also read by netlify/functions/checkout.mjs, so keep this file plain JavaScript
const productsData = [
    {
        id: "custom-shelf",
        title: "HEHE Custom Shelf",
        summary: "A made-to-measure shelf you design yourself. Set the size, shelves and materials in 3D, and see the price as you go.",
        mainImage: "/models/custom-shelf.webp",
        // The turning model on the home page: a copy saved from ShapeDiver, so it
        // doesn't change when the ShapeDiver model does. Angles are in radians.
        homeModel: { url: "/models/custom-shelf.glb", startAngle: -0.5, tilt: 0.16, floor: true },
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
        mainImage: "/models/floating-shelf.webp",
        homeModel: { url: "/models/floating-shelf.glb", startAngle: -0.45, tilt: 0.28, floor: false },
        shapediverApp: {
            App_URL: "https://appbuilder.shapediver.com/v1/main/latest/?slug=hehedesign-currentdesigninfo-floating-shelf",
            modelName: "270109 Floating Shelf",
            checkout: true,
        },
        cuttingFilesPrice: 5,
        // Small shelves can cost less than MIN_PRICE (see netlify/functions/checkout.mjs)
        minPrice: 5,
        // The model still has test prices, so "test" only takes orders while Stripe is in
        // test mode. Change to true once the prices are real.
        acceptOrders: "test",
    },
]

export default productsData;
