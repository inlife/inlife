const image = require('../utils/image.base64')

// Fixed size + viewBox: without them the SVG has no intrinsic width and
// browsers guess differently (Firefox/Zen stretched it 2x on retina screens).
const WIDTH = 846 // GitHub's README column on desktop
const HEIGHT = 231
const IMAGE_WIDTH = 3696 // the 3584x224 GIF scaled to HEIGHT

function ordinal(n) {
    if (n >= 11 && n <= 13) return n + 'th'
    return n + ({1: 'st', 2: 'nd', 3: 'rd'}[n % 10] || 'th')
}

function today() {
    const now = new Date()
    const part = (options) => now.toLocaleDateString('en-US', {timeZone: 'UTC', ...options})
    return `${part({weekday: 'short'})}, ${part({month: 'short'})}. ${ordinal(now.getUTCDate())}, ${now.getUTCFullYear()}`
}

module.exports = (req, res) => {
    res.statusCode = 200
    res.setHeader('Content-Type', 'image/svg+xml')
    res.setHeader('Cache-Control', 'max-age=3600')
    res.end(/* html */`
        <svg version="1.1"
            baseProfile="full"
            width="${WIDTH}" height="${HEIGHT}"
            viewBox="0 0 ${WIDTH} ${HEIGHT}"
            xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">

            <defs>
                <rect id="rect" x="0" y="0" width="100%" height="99%" rx="6"/>
                <clipPath id="clip">
                    <use xlink:href="#rect"/>
                </clipPath>
                <style type="text/css"><![CDATA[
                    .text { font-family: -apple-system, BlinkMacSystemFont, Segoe UI, Helvetica, Arial, sans-serif,Apple Color Emoji,Segoe UI Emoji; }
                ]]></style>
            </defs>

            <use xlink:href="#rect" stroke-width="2" fill="#fff" stroke="#e1e4e8"/>
            <rect width="100%" height="100%" style="fill:rgb(100,0,255)" clip-path="url(#clip)"/>

            <image
                id="image"
                x="0" y="0"
                width="${IMAGE_WIDTH}" height="100%"
                clip-path="url(#clip)"
                xlink:href="data:image/gif;base64,${image}"
                style="opacity: 1 !important"
            />

            <text class="text" x="50%" y="110" text-anchor="middle" font-size="32px" font-weight="bold" fill="#fff">Hi there 👋</text>
            <text class="text" x="50%" y="138" text-anchor="middle" font-size="18px" style="opacity: 0" fill="#fff" id="name_d1">
                My name is <tspan font-weight="bold" fill="black">Vladyslav Hrytsenko</tspan>.
            </text>
            <text class="text" x="50%" y="160" text-anchor="middle" font-size="18px" style="opacity: 0" fill="#fff" id="name_d2">
                I do software engineering.
            </text>

            <text class="text" x="20" y="32" font-size="12px" fill="#fff">${today()}</text>

            <animate xlink:href="#image" attributeName="x" from="0" to="-2600" dur="80s" repeatCount="1" fill="freeze" />
            <animate xlink:href="#name_d1" attributeType="CSS" attributeName="opacity" from="0" begin="2s" to="1" dur="1s" repeatCount="1" fill="freeze"  />
            <animate xlink:href="#name_d2" attributeType="CSS" attributeName="opacity" from="0" begin="4s" to="1" dur="1s" repeatCount="1" fill="freeze"  />
        </svg>
    `)
}
