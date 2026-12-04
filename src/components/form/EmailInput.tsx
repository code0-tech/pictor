"use client"

import React, {ReactElement, RefObject} from "react";
import {Input, InputProps} from "./Input";
import {IconX} from "@tabler/icons-react";
import {Button, ButtonProps} from "../button/Button";
import {clearInputElement} from "./Input.utils";
import {ButtonGroup} from "../button-group/ButtonGroup";


interface EmailInputProps extends Omit<InputProps<string | null>, "wrapperComponent" | "type"> {
    //defaults to false
    clearable?: boolean
}

export const EmailInput: React.ForwardRefExoticComponent<EmailInputProps> = React.forwardRef((props, ref: RefObject<HTMLElement>) => {

    ref = ref || React.useRef<HTMLElement>(null)

    const {
        clearable = false,
        right,
        ...rest
    } = props

    const toClearable = () => {
        clearInputElement(ref.current)
    }

    const rightAction: ReactElement<ButtonProps>[] = [right as ReactElement<ButtonProps>]
    clearable && rightAction.push(<Button color={"secondary"} paddingSize={"xxs"} onClick={toClearable}><IconX size={13}/></Button>)

    const rightActions = rightAction.filter(Boolean)


    return <Input
        right={rightActions.length > 0 ? <ButtonGroup color={"primary"}>
            {rightActions}
        </ButtonGroup> : undefined}
        type={"email"}
        ref={ref as RefObject<HTMLInputElement>}
        {...rest}
    />

})
