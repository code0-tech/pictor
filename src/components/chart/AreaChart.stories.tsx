import { Meta } from "@storybook/react-vite"
import React from "react"
import { Card } from "../card/Card"
import { AreaChart } from "./AreaChart"

export default {
    title: "AreaChart",
    component: AreaChart,
} as Meta

const sampleData: Array<Record<string, unknown>> = [
    { name: "Jan", revenue: 4200, users: 2400 },
    { name: "Feb", revenue: 3800, users: 2210 },
    { name: "Mar", revenue: 5100, users: 2290 },
    { name: "Apr", revenue: 6100, users: 2000 },
    { name: "May", revenue: 5700, users: 2780 },
    { name: "Jun", revenue: 6900, users: 3200 },
]

export const AreaChartExample = () => {
    return (
        <Card color={"primary"} w={"640px"}>
            <AreaChart
                data={sampleData as any}
                xKey={"name"}
                areas={[
                    { dataKey: "revenue", label: "Revenue", color: "#70ffb2" },
                    { dataKey: "users", label: "Active Users", color: "#FFBE0B" },
                ]}
                yAxis={{ width: 40 }}
                xAxis={{ hide: true }}
                legend={{ verticalAlign: "top" }}
                showDots={false}
                grid={false}
            />
        </Card>
    )
}

export const StackedAreaChartExample = () => {
    return (
        <Card color={"primary"} w={"640px"}>
            <AreaChart
                data={sampleData as any}
                xKey={"name"}
                areas={[
                    { dataKey: "revenue", label: "Revenue", color: "#70ffb2" },
                    { dataKey: "users", label: "Active Users", color: "#FFBE0B" },
                ]}
                yAxis={{ width: 40 }}
                legend={{ verticalAlign: "top" }}
                stacked
            />
        </Card>
    )
}
