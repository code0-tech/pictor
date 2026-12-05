import React from "react";
import "./Badge.style.scss"
import {Color, Component, isColor, mergeComponentProps, mixColor, withAlpha} from "../../utils";

export interface BadgeType extends Component<HTMLSpanElement> {
    children: React.ReactNode
    // defaults to primary
    color?: Color | string
    border?: boolean
}

export const Badge: React.FC<BadgeType> = (props) => {

    const {color = "primary", border = false, children, ...args} = props

    // Named colors are styled via `.badge--<name>`. Any other value is treated as a free
    // CSS color; its variants are computed by pure (DOM-free) parsing, so server and client
    // render identical markup without relying on `color-mix()` browser support.
    const isCustomColor = !isColor(color)

    return (
        <span
            {...mergeComponentProps(
                `badge ${isCustomColor ? "badge--custom" : `badge--${color}`} ${!border ? "badge--border" : ""}`,
                {
                    ...args,
                    style: isCustomColor
                        ? {
                            ...args.style,
                            "--badge-color-background": mixColor(color, "#070514", 0.1),
                            "--badge-color-border": withAlpha(color, 0.1),
                            "--badge-color": withAlpha(color, 0.75),
                        } as React.CSSProperties
                        : args.style,
                }
            )}
        >
            {children}
        </span>
    )
}
