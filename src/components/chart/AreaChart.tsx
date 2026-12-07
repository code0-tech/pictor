"use client"

import * as React from "react"
import * as RechartsPrimitive from "recharts"
import { ChartContainer, ChartConfig, ChartLegendContent, ChartTooltipContent } from "./Chart"
import { Component } from "utils"

export type ChartAreas = Omit<React.ComponentProps<typeof RechartsPrimitive.Area>, "dataKey" | "name" | "ref"> & {
    dataKey: string
    label?: React.ReactNode
    color?: string
    name?: string
}

export type AreaChartProps<TData extends Record<string, unknown>> = Omit<React.ComponentProps<typeof RechartsPrimitive.AreaChart>, "data"> &
    Omit<Component<HTMLDivElement>, "height"> & {
        data: TData[]
        areas: ChartAreas[]
        xKey: string
        config?: ChartConfig
        showDots?: boolean
        stacked?: boolean
        fillOpacity?: number
        curveType?: React.ComponentProps<typeof RechartsPrimitive.Area>["type"]
        containerProps?: Omit<React.ComponentProps<typeof ChartContainer>, "children" | "config">
        grid?: React.ComponentProps<typeof RechartsPrimitive.CartesianGrid> | false
        xAxis?: Omit<React.ComponentProps<typeof RechartsPrimitive.XAxis>, "dataKey">
        yAxis?: React.ComponentProps<typeof RechartsPrimitive.YAxis>
        tooltip?: React.ComponentProps<typeof RechartsPrimitive.Tooltip> | false
        legend?: React.ComponentProps<typeof RechartsPrimitive.Legend> | false
    }

type AreaChartComponent = <TData extends Record<string, unknown>>(props: AreaChartProps<TData>) => React.ReactElement

export const AreaChart: AreaChartComponent = (props) => {
    const { data, areas, xKey, config, showDots, stacked, fillOpacity, curveType, containerProps, grid, xAxis, yAxis, tooltip, legend, ...rest } =
        props

    const areaColor = (area: ChartAreas) =>
        area.color ?? (typeof area.stroke === "string" ? area.stroke : undefined) ?? (typeof area.fill === "string" ? area.fill : undefined)

    const resolvedConfig = React.useMemo<ChartConfig>(
        () =>
            config ??
            areas.reduce((acc, area) => {
                acc[area.dataKey] = { label: area.label ?? area.name ?? area.dataKey, color: areaColor(area) }
                return acc
            }, {} as ChartConfig),
        [config, areas]
    )

    return (
        <ChartContainer config={resolvedConfig} {...containerProps}>
            <RechartsPrimitive.AreaChart data={data} {...rest}>
                <RechartsPrimitive.XAxis dataKey={xKey} {...xAxis} />
                <RechartsPrimitive.YAxis {...yAxis} />
                {grid !== false && <RechartsPrimitive.CartesianGrid strokeDasharray="4 4" {...grid} />}
                {tooltip !== false && <RechartsPrimitive.Tooltip {...tooltip} content={tooltip?.content ?? <ChartTooltipContent />} />}
                {legend !== false && <RechartsPrimitive.Legend {...legend} content={legend?.content ?? <ChartLegendContent />} />}
                {areas.map((area) => {
                    const {
                        dataKey,
                        label,
                        type,
                        strokeWidth,
                        name,
                        dot,
                        stackId,
                        fillOpacity: areaFillOpacity,
                        color: _color,
                        stroke: _stroke,
                        fill: _fill,
                        ...areaProps
                    } = area
                    const resolvedName = typeof label === "string" || typeof label === "number" ? String(label) : (name ?? dataKey)
                    const color = areaColor(area) ?? `var(--color-${dataKey}, currentColor)`

                    return (
                        <RechartsPrimitive.Area
                            key={dataKey}
                            dataKey={dataKey}
                            name={resolvedName}
                            stroke={typeof _stroke === "string" ? _stroke : color}
                            fill={typeof _fill === "string" ? _fill : color}
                            fillOpacity={areaFillOpacity ?? fillOpacity ?? 0.3}
                            type={type ?? curveType ?? "monotone"}
                            strokeWidth={strokeWidth ?? 2}
                            dot={dot ?? showDots}
                            stackId={stackId ?? (stacked ? "stack" : undefined)}
                            {...areaProps}
                        />
                    )
                })}
            </RechartsPrimitive.AreaChart>
        </ChartContainer>
    )
}
