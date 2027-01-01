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
    },
]

export default productsData;
