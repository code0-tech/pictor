import React from "react";
import "./Badge.style.scss"
import {Color, Component, isColor, mergeComponentProps} from "../../utils";

export interface BadgeType extends Component<HTMLSpanElement> {
    children: React.ReactNode
    // defaults to primary
    color?: Color | string
    border?: boolean
}

export const Badge: React.FC<BadgeType> = (props) => {

    const {color = "primary", border = false, children, ...args} = props

    // Named colors are styled via `.badge--<name>`. Any other value is treated as a free
    // CSS color and derived in CSS via `color-mix()`, so server and client render identical markup.
    const isCustomColor = !isColor(color)

    return (
        <span
            {...mergeComponentProps(
                `badge ${isCustomColor ? "badge--custom" : `badge--${color}`} ${!border ? "badge--border" : ""}`,
                {
                    ...args,
                    style: isCustomColor
                        ? {...args.style, "--badge-base": color} as React.CSSProperties
                        : args.style,
                }
            )}
        >
            {children}
        </span>
    )
}
