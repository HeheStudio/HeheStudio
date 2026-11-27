import { useEffect, useRef, useState } from "react";
import { connectAppBuilderCheckout } from "../lib/appBuilderCheckout";
import { watchAppBuilderHealth } from "../lib/appBuilderHealth";

// onFailed is called if the model doesn't load (e.g. out of ShapeDiver credits)
const ShapeDiverAppIframe = ({src, onLoad, checkout, onFailed}) => {
    const iframeRef = useRef(null)
    const [loaded, setLoaded] = useState(false)

    // Let the App Builder "Add to cart" button start a Stripe checkout
    useEffect(() => {
        if (!checkout || !loaded) return
        return connectAppBuilderCheckout(iframeRef.current)
    }, [checkout, loaded])

    // Tell the page if the model never starts working
    useEffect(() => {
        if (!onFailed || !loaded) return
        return watchAppBuilderHealth(iframeRef.current, { onFailed })
    }, [onFailed, loaded])

    return (
    <div className="w-full h-full min-h-[500px] rounded-md overflow-hidden">
    <iframe
    ref={iframeRef}
    src={src}
    title="ShapeDiver App"
    onLoad={() => {
        setLoaded(true)
        onLoad?.()
    }}
    referrerPolicy="origin"
    allowFullScreen
    className="w-full h-full border-0"
    style={{border: 0, overflow: "hidden"}}
    />
    </div>
    )
};

export default ShapeDiverAppIframe;
