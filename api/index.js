const image = require('../utils/image.base64')

// Fixed size + viewBox: without them the SVG has no intrinsic width and
// browsers guess differently (Firefox/Zen stretched it 2x on retina screens).
const WIDTH = 846 // GitHub's README column on desktop
const HEIGHT = 231
const IMAGE_WIDTH = 3696 // the 3584x224 GIF scaled to HEIGHT
const SKY = '#5c94fc' // the GIF's sky, to cover its built-in "MARIO 000000" score
const STAR_OWNERS = ['inlife', 'zpl-c'] // stars add up across these accounts' public repos

// Live numbers for the HUD, or null when GitHub doesn't answer in time.
async function stats() {
    const get = async (url) => {
        const res = await fetch(url, {headers: {'User-Agent': 'inlife-banner'}, signal: AbortSignal.timeout(3000)})
        if (!res.ok) throw new Error(`${res.status} ${url}`)
        return res
    }
    try {
        const [user, page, ...repoLists] = await Promise.all([
            get('https://api.github.com/users/inlife').then((r) => r.json()),
            get('https://github.com/users/inlife/contributions').then((r) => r.text()),
            ...STAR_OWNERS.map((owner) => get(`https://api.github.com/users/${owner}/repos?per_page=100`).then((r) => r.json())),
        ])
        const contributions = page.match(/([\d,]+)\s+contributions?\s+in the last year/)
        if (!contributions) throw new Error('no contribution count on the contributions page')
        return {
            stars: repoLists.flat().filter((repo) => !repo.fork).reduce((sum, repo) => sum + repo.stargazers_count, 0),
            followers: user.followers,
            contributions: Number(contributions[1].replace(/,/g, '')),
        }
    } catch (err) {
        console.error('stats:', err.message)
        return null
    }
}

// 5x7 pixel font, row by row, for the HUD's labels, months and numbers.
const FONT = {
    A: '.###.#...##...#######...##...##...#', B: '####.#...##...#####.#...##...#####.',
    C: '.###.#...##....#....#....#...#.###.', D: '####.#...##...##...##...##...#####.',
    E: '######....#....####.#....#....#####', F: '######....#....####.#....#....#....',
    G: '.###.#...##....#.####...##...#.####', I: '.###...#....#....#....#....#...###.',
    J: '..###...#....#....#....#.#..#..##..', K: '#...##..#.#.#..##...#.#..#..#.#...#',
    L: '#....#....#....#....#....#....#####', M: '#...###.###.#.##.#.##...##...##...#',
    N: '#...##...###..##.#.##..###...##...#', O: '.###.#...##...##...##...##...#.###.',
    P: '####.#...##...#####.#....#....#....', R: '####.#...##...#####.#.#..#..#.#...#',
    S: '.#####....#.....###.....#....#####.', T: '#####..#....#....#....#....#....#..',
    U: '#...##...##...##...##...##...#.###.', V: '#...##...##...##...##...#.#.#...#..',
    W: '#...##...##...##.#.##.#.##.#.#.#.#.', Y: '#...##...#.#.#...#....#....#....#..',
    0: '.###.#...##..###.#.###..##...#.###.', 1: '..#...##....#....#....#....#...###.',
    2: '.###.#...#....#...#...#...#...#####', 3: '####.....#....#.###.....#....#####.',
    4: '...#...##..#.#.#..#.#####...#....#.', 5: '######....####.....#....##...#.###.',
    6: '.###.#....#....####.#...##...#.###.', 7: '#####....#...#...#...#....#....#...',
    8: '.###.#...##...#.###.#...##...#.###.', 9: '.###.#...##...#.####....#....#.###.',
    '×': '..........#...#.#.#...#...#.#.#...#', ' ': '...................................',
}

// Path data for text at (x, y), each font pixel drawn as a 2x2 square.
function pixelText(text, x, y) {
    let d = ''
    ;[...text.toUpperCase()].forEach((ch, i) => {
        const glyph = FONT[ch] || FONT[' ']
        for (let p = 0; p < 35; p++)
            if (glyph[p] === '#') d += `M${x + (i * 6 + (p % 5)) * 2} ${y + Math.floor(p / 5) * 2}h2v2h-2z`
    })
    return d
}

const COIN = ['.ooo.', 'oyyyo', 'oywyo', 'oywyo', 'oywyo', 'oyyyo', '.ooo.']
const COIN_COLORS = {o: '#7a4a00', y: '#f8b800', w: '#fff1a8'}

function coin(x, y) {
    return COIN.map((row, r) => [...row].map((k, c) => COIN_COLORS[k]
        ? `<rect x="${x + c * 2}" y="${y + r * 2}" width="2" height="2" fill="${COIN_COLORS[k]}"/>` : '').join('')).join('')
}

// Game-style score bar: white pixel text with a dark outline, readable over clouds.
function hud({stars, followers, contributions}, now) {
    const month = now.toLocaleDateString('en-US', {timeZone: 'UTC', month: 'short'})
    const columns = [
        ['STARS', String(stars).padStart(6, '0')],
        ['FOLLOWERS', '×' + followers, true],
        ['CONTRIBS', String(contributions)],
        ['WORLD', 'KYIV'],
        ['TIME', `${month} ${now.getUTCDate()}`],
    ]
    const step = (WIDTH - 48) / columns.length
    let d = '', coins = ''
    columns.forEach(([label, value, withCoin], i) => {
        const x = Math.round(24 + i * step)
        d += pixelText(label, x, 10)
        if (withCoin) coins += coin(x, 26)
        d += pixelText(value, withCoin ? x + 12 : x, 26)
    })
    const outline = [[-2, 0], [2, 0], [0, -2], [0, 2], [2, 2]]
        .map(([x, y]) => `<use xlink:href="#hud" fill="#0b1b3f" opacity="0.5" transform="translate(${x} ${y})"/>`).join('')
    return `
            <rect width="${WIDTH}" height="24" fill="${SKY}" clip-path="url(#clip)"/>
            <g shape-rendering="crispEdges">
                <defs><path id="hud" d="${d}"/></defs>
                ${outline}<use xlink:href="#hud" fill="#fff"/>${coins}
            </g>`
}

function ordinal(n) {
    if (n >= 11 && n <= 13) return n + 'th'
    return n + ({1: 'st', 2: 'nd', 3: 'rd'}[n % 10] || 'th')
}

function dateText(now) {
    const part = (options) => now.toLocaleDateString('en-US', {timeZone: 'UTC', ...options})
    const date = `${part({weekday: 'short'})}, ${part({month: 'short'})}. ${ordinal(now.getUTCDate())}, ${now.getUTCFullYear()}`
    return `<text class="text" x="20" y="32" font-size="12px" fill="#fff">${date}</text>`
}

module.exports = async (req, res) => {
    const now = new Date()
    const numbers = await stats()
    // Without numbers, keep the plain banner and try GitHub again in a few minutes.
    const ttl = numbers ? 3600 : 300
    res.statusCode = 200
    res.setHeader('Content-Type', 'image/svg+xml')
    res.setHeader('Cache-Control', `public, max-age=${ttl}, s-maxage=${ttl}`)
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

            ${numbers ? hud(numbers, now) : dateText(now)}

            <text class="text" x="50%" y="110" text-anchor="middle" font-size="32px" font-weight="bold" fill="#fff">Hi there 👋</text>
            <text class="text" x="50%" y="138" text-anchor="middle" font-size="18px" style="opacity: 0" fill="#fff" id="name_d1">
                My name is <tspan font-weight="bold" fill="black">Vladyslav Hrytsenko</tspan>.
            </text>
            <text class="text" x="50%" y="160" text-anchor="middle" font-size="18px" style="opacity: 0" fill="#fff" id="name_d2">
                I do software engineering.
            </text>

            <animate xlink:href="#image" attributeName="x" from="0" to="-2600" dur="80s" repeatCount="1" fill="freeze" />
            <animate xlink:href="#name_d1" attributeType="CSS" attributeName="opacity" from="0" begin="2s" to="1" dur="1s" repeatCount="1" fill="freeze"  />
            <animate xlink:href="#name_d2" attributeType="CSS" attributeName="opacity" from="0" begin="4s" to="1" dur="1s" repeatCount="1" fill="freeze"  />
        </svg>
    `)
}
