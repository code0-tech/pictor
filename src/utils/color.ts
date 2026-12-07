import {md5} from "js-md5";

export type Color = "primary" | "secondary" | "tertiary" | "info" | "success" | "warning" | "error";

export const Colors: Color[] = ["primary", "secondary", "info", "success", "warning", "error"]

const NAMED_COLORS: ReadonlySet<string> = new Set<Color>(["primary", "secondary", "tertiary", "info", "success", "warning", "error"])

/** Returns true if `value` is one of the predefined named {@link Color}s. */
export const isColor = (value: unknown): value is Color =>
    typeof value === "string" && NAMED_COLORS.has(value)

type RGBA = {
    r: number
    g: number
    b: number
    a: number
}

const GOLDEN_ANGLE = 137.50776405003785

const extractIdNumber = (s: string) => {
    const m = s.match(/\/(\d+)\s*$/)
    return m ? Number(m[1]) : null
}

export const hashToColor = (s: string, from: number = 25, to: number = 320): string => {
    const range = to - from;
    const n = extractIdNumber(s);
    if (n != null) {
        const hue = from + ((n * GOLDEN_ANGLE) % range);
        return `hsl(${hue}, 100%, 72%)`;
    }

    const h = md5(md5(s));
    const a = parseInt(h.slice(0, 8), 16);
    return `hsl(${from + (a % range)}, 100%, 72%)`;
}



const clamp01 = (v: number) => Math.min(Math.max(v, 0), 1)
const clamp255 = (v: number) => Math.min(Math.max(Math.round(v), 0), 255)

/** Parses a channel like `128`, `50%` (of `max`). */
const parseChannel = (value: string, max: number): number =>
    value.endsWith("%") ? (parseFloat(value) / 100) * max : parseFloat(value)

/** Parses an alpha value like `0.5` or `50%`. */
const parseAlpha = (value: string | undefined): number =>
    value === undefined ? 1 : clamp01(value.endsWith("%") ? parseFloat(value) / 100 : parseFloat(value))

/** Parses a hue like `120`, `120deg`, `0.5turn`, `3.14rad`, `200grad`. */
const parseHue = (value: string): number => {
    const n = parseFloat(value)
    if (value.endsWith("turn")) return n * 360
    if (value.endsWith("grad")) return n * 0.9
    if (value.endsWith("rad")) return (n * 180) / Math.PI
    return n
}

const hslToRgb = (h: number, s: number, l: number): [number, number, number] => {
    h = ((h % 360) + 360) % 360
    const k = (n: number) => (n + h / 30) % 12
    const a = s * Math.min(l, 1 - l)
    const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
    return [f(0) * 255, f(8) * 255, f(4) * 255]
}

/** Splits function arguments, supporting both legacy (`a, b, c, d`) and modern (`a b c / d`) syntax. */
const splitArgs = (args: string): [string[], string | undefined] => {
    const [main, slashAlpha] = args.split("/").map(part => part.trim())
    const parts = main.split(/[\s,]+/).filter(Boolean)
    return [parts.slice(0, 3), slashAlpha ?? parts[3]]
}

/**
 * Parses a CSS color string into RGBA without touching the DOM.
 * Supports hex (#rgb, #rgba, #rrggbb, #rrggbbaa), rgb()/rgba(), hsl()/hsla(),
 * and `transparent`. Returns `null` for anything else (e.g. named colors like `red`).
 */
export const parseColor = (color: string): RGBA | null => {
    const value = color.trim().toLowerCase()

    if (value === "transparent") return {r: 0, g: 0, b: 0, a: 0}

    if (value.startsWith("#")) {
        let hex = value.slice(1)
        if (!/^[0-9a-f]+$/.test(hex) || ![3, 4, 6, 8].includes(hex.length)) return null
        if (hex.length <= 4) hex = hex.split("").map(c => c + c).join("")
        return {
            r: parseInt(hex.slice(0, 2), 16),
            g: parseInt(hex.slice(2, 4), 16),
            b: parseInt(hex.slice(4, 6), 16),
            a: hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1,
        }
    }

    const fn = value.match(/^(rgba?|hsla?)\(\s*([^)]*)\)$/)
    if (!fn) return null

    const [channels, alpha] = splitArgs(fn[2])
    if (channels.length !== 3) return null

    let rgb: [number, number, number]
    if (fn[1].startsWith("rgb")) {
        rgb = [parseChannel(channels[0], 255), parseChannel(channels[1], 255), parseChannel(channels[2], 255)]
    } else {
        rgb = hslToRgb(parseHue(channels[0]), clamp01(parseFloat(channels[1]) / 100), clamp01(parseFloat(channels[2]) / 100))
    }

    const a = parseAlpha(alpha)
    if ([...rgb, a].some(Number.isNaN)) return null

    return {r: clamp255(rgb[0]), g: clamp255(rgb[1]), b: clamp255(rgb[2]), a}
}

const FALLBACK_RGBA: RGBA = {r: 0, g: 0, b: 0, a: 1}

/** Returns `color` with the given alpha as `rgba(...)`. SSR-safe (no DOM access). */
export const withAlpha = (color: string, alpha: number) => {
    const c = parseColor(color) ?? FALLBACK_RGBA
    return `rgba(${c.r}, ${c.g}, ${c.b}, ${clamp01(alpha)})`
}

/**
 * Mixes `color` with `base` like CSS `color-mix(in srgb, color weight, base)` and returns `rgb(...)`.
 * SSR-safe (no DOM access).
 */
export const mixColor = (color: string, base: string, weight: number) => {
    const c1 = parseColor(color) ?? FALLBACK_RGBA
    const c2 = parseColor(base) ?? FALLBACK_RGBA
    const w = clamp01(weight)
    const mix = (a: number, b: number) => Math.round(a * w + b * (1 - w))
    return `rgb(${mix(c1.r, c2.r)}, ${mix(c1.g, c2.g)}, ${mix(c1.b, c2.b)})`
}
