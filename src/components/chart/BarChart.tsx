"use client"

import * as React from "react"
import * as RechartsPrimitive from "recharts"
import { ChartContainer, ChartConfig, ChartLegendContent, ChartTooltipContent } from "./Chart"
import { Component } from "utils"

export type ChartBars = Omit<React.ComponentProps<typeof RechartsPrimitive.Bar>, "dataKey" | "name" | "ref"> & {
    dataKey: string
    label?: React.ReactNode
    color?: string
    name?: string
}

export type BarChartProps<TData extends Record<string, unknown>> = Omit<React.ComponentProps<typeof RechartsPrimitive.BarChart>, "data"> &
    Omit<Component<HTMLDivElement>, "height"> & {
        data: TData[]
        bars: ChartBars[]
        xKey: string
        config?: ChartConfig
        stacked?: boolean
        radius?: React.ComponentProps<typeof RechartsPrimitive.Bar>["radius"]
        containerProps?: Omit<React.ComponentProps<typeof ChartContainer>, "children" | "config">
        grid?: React.ComponentProps<typeof RechartsPrimitive.CartesianGrid> | false
        xAxis?: Omit<React.ComponentProps<typeof RechartsPrimitive.XAxis>, "dataKey">
        yAxis?: React.ComponentProps<typeof RechartsPrimitive.YAxis>
        tooltip?: React.ComponentProps<typeof RechartsPrimitive.Tooltip> | false
        legend?: React.ComponentProps<typeof RechartsPrimitive.Legend> | false
    }

type RadiusTuple = [number, number, number, number]

const toRadiusTuple = (radius: React.ComponentProps<typeof RechartsPrimitive.Bar>["radius"]): RadiusTuple =>
    Array.isArray(radius) ? radius : [radius ?? 0, radius ?? 0, radius ?? 0, radius ?? 0]

const hasValue = (value: unknown) => typeof value === "number" && value !== 0

/**
 * Only rounds the outer ends of a stack: the segment at the stack's end gets the end corners,
 * the segment at the stack's start gets the start corners. Empty segments (0 / null) are skipped,
 * so the visible outermost segment of every data point is rounded.
 */
const stackedRadius = (radius: RadiusTuple, isEnd: boolean, isStart: boolean, vertical: boolean): RadiusTuple => {
    const [tl, tr, br, bl] = radius
    // corner order: top-left, top-right, bottom-right, bottom-left
    return vertical
        ? [isStart ? tl : 0, isEnd ? tr : 0, isEnd ? br : 0, isStart ? bl : 0]
        : [isEnd ? tl : 0, isEnd ? tr : 0, isStart ? br : 0, isStart ? bl : 0]
}

type BarChartComponent = <TData extends Record<string, unknown>>(props: BarChartProps<TData>) => React.ReactElement

export const BarChart: BarChartComponent = (props) => {
    const { data, bars, xKey, config, stacked, radius, containerProps, grid, xAxis, yAxis, tooltip, legend, ...rest } = props

    const barColor = (bar: ChartBars) => bar.color ?? (typeof bar.fill === "string" ? bar.fill : undefined)
    const vertical = rest.layout === "vertical"

    const resolvedConfig = React.useMemo<ChartConfig>(
        () =>
            config ??
            bars.reduce((acc, bar) => {
                acc[bar.dataKey] = { label: bar.label ?? bar.name ?? bar.dataKey, color: barColor(bar) }
                return acc
            }, {} as ChartConfig),
        [config, bars]
    )

    return (
        <ChartContainer config={resolvedConfig} {...containerProps}>
            <RechartsPrimitive.BarChart data={data} {...rest}>
                {vertical ? (
                    <>
                        <RechartsPrimitive.XAxis type="number" {...xAxis} />
                        <RechartsPrimitive.YAxis dataKey={xKey} type="category" {...yAxis} />
                    </>
                ) : (
                    <>
                        <RechartsPrimitive.XAxis dataKey={xKey} {...xAxis} />
                        <RechartsPrimitive.YAxis {...yAxis} />
                    </>
                )}
                {grid !== false && <RechartsPrimitive.CartesianGrid strokeDasharray="4 4" vertical={vertical} horizontal={!vertical} {...grid} />}
                {tooltip !== false && <RechartsPrimitive.Tooltip {...tooltip} content={tooltip?.content ?? <ChartTooltipContent />} />}
                {legend !== false && <RechartsPrimitive.Legend {...legend} content={legend?.content ?? <ChartLegendContent />} />}
                {bars.map((bar) => {
                    const { dataKey, label, name, stackId, radius: barRadius, shape, color: _color, fill: _fill, ...barProps } = bar
                    const resolvedName = typeof label === "string" || typeof label === "number" ? String(label) : (name ?? dataKey)
                    const resolvedStackId = stackId ?? (stacked ? "stack" : undefined)
                    const resolvedRadius = barRadius ?? radius ?? 4

                    const stackKeys =
                        resolvedStackId === undefined
                            ? []
                            : bars.filter((other) => (other.stackId ?? (stacked ? "stack" : undefined)) === resolvedStackId).map((other) => other.dataKey)
                    const stackIndex = stackKeys.indexOf(dataKey)

                    const stackedShape =
                        shape === undefined && stackKeys.length > 1
                            ? (shapeProps: RechartsPrimitive.BarShapeProps) => {
                                  const row = data[shapeProps.originalDataIndex ?? shapeProps.index] as Record<string, unknown> | undefined
                                  const isEnd = !stackKeys.slice(stackIndex + 1).some((key) => hasValue(row?.[key]))
                                  const isStart = !stackKeys.slice(0, stackIndex).some((key) => hasValue(row?.[key]))
                                  return (
                                      <RechartsPrimitive.Rectangle
                                          {...shapeProps}
                                          radius={stackedRadius(toRadiusTuple(resolvedRadius), isEnd, isStart, vertical)}
                                      />
                                  )
                              }
                            : shape

                    return (
                        <RechartsPrimitive.Bar
                            key={dataKey}
                            dataKey={dataKey}
                            name={resolvedName}
                            fill={barColor(bar) ?? `var(--color-${dataKey}, currentColor)`}
                            stackId={resolvedStackId}
                            radius={resolvedRadius}
                            shape={stackedShape}
                            {...barProps}
                        />
                    )
                })}
            </RechartsPrimitive.BarChart>
        </ChartContainer>
    )
}
