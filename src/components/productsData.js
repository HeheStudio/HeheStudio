// Also read by netlify/functions/checkout.mjs, so keep this file plain JavaScript
const allProducts = [
    {
        id: "custom-shelf",
        title: "HEHE Custom Shelf",
        summary: "A made-to-measure shelf you design yourself. Set the size, shelves and materials in 3D, and see the price as you go.",
        mainImage: "/HEHE-Custom-Shelf.png",
        shapediverApp: {
            // One model for each week of the month:
            // days 1-7, 8-14, 15-21, and 22 to the end of the month
            Weekly_App_URLs: [
                "https://appbuilder.shapediver.com/v1/main/latest/?slug=hehedesignshelfcurrentdesigninfo", // week 1
                "https://appbuilder.shapediver.com/v1/main/latest/?slug=hehedesignshelfcurrentdesigninfo2", // week 2
                "https://appbuilder.shapediver.com/v1/main/latest/?slug=hehedesignshelfcurrentdesigninfo2", // week 3
                "https://appbuilder.shapediver.com/v1/main/latest/?slug=hehedesignshelfcurrentdesigninfo2", // week 4
            ],
            modelName: "260323 HEHE Custom Shelf",
            checkout: true, // "Add to cart" in the App Builder opens Stripe checkout
        },
        acceptOrders: true,
    },
    {
        id: "floating-shelf",
        title: "HEHE Floating Shelf",
        summary: "A made-to-measure floating shelf with hidden wall fixings. Choose the length, depth, thickness and material in 3D.",
        mainImage: "/HEHE-Floating-Shelf.png",
        shapediverApp: {
            // Paste the App Builder link here. The shelf stays off the site until there is one.
            // A single link is used every week; add up to four to change model each week.
            Weekly_App_URLs: [],
            modelName: "270109 Floating Shelf",
            checkout: true,
        },
        // The model still has test prices. Change to true once the prices are real.
        acceptOrders: false,
    },
]

// Products without an App Builder link are hidden
const productsData = allProducts.filter((product) => product.shapediverApp.Weekly_App_URLs.length > 0)

// Picks this week's model: week 1 = days 1-7, week 2 = days 8-14, and so on.
// Days 29-31 count as week 4.
export const appUrlForThisWeek = (urls, date = new Date()) => {
    const week = Math.min(Math.floor((date.getDate() - 1) / 7), 3);
    return urls[week] ?? urls[0];
};

export default productsData;
