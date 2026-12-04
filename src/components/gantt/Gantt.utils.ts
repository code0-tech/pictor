export const getRelativeValue = (value: number): string => {
    const realValue = value > 500_000 ? value / 1_000_000 : value > 500 ? value / 1000 : value
    const label = value > 500_000 ? "s" : value > 500 ? "ms" : "μs"
    const roundedValue = Math.round(realValue * 10) / 10

    return `${roundedValue}${label}`
}
