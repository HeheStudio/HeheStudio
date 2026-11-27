const productsData = [
    {
        id: "custom-shelf",
        title: "HEHE Custom Shelf",
        summary: "A made-to-measure shelf you design yourself. Set the size, shelves and materials in 3D, and see the price as you go.",
        mainImage: "/HEHE-Custom-Shelf.png",
        shapediverApp: {
            // One model for each week of the month:
            // days 1-7, 8-14, 15-21, and 22 to the end of the month
            Weekly_App_URLs: [
                "https://appbuilder.shapediver.com/v1/main/latest/?slug=hehedesignshelfcurrentdesigninfo2", // week 1
                "https://appbuilder.shapediver.com/v1/main/latest/?slug=hehedesignshelfcurrentdesigninfo2", // week 2
                "https://appbuilder.shapediver.com/v1/main/latest/?slug=hehedesignshelfcurrentdesigninfo2", // week 3
                "https://appbuilder.shapediver.com/v1/main/latest/?slug=hehedesignshelfcurrentdesigninfo2", // week 4
            ],
            modelName: "260323 HEHE Custom Shelf",
            checkout: true, // "Add to cart" in the App Builder opens Stripe checkout
        },
    },
]

// Picks this week's model: week 1 = days 1-7, week 2 = days 8-14, and so on.
// Days 29-31 count as week 4.
export const appUrlForThisWeek = (urls, date = new Date()) => {
    const week = Math.min(Math.floor((date.getDate() - 1) / 7), 3);
    return urls[week] ?? urls[0];
};

export default productsData;
