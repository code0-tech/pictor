import React from "react";
import {Input, InputProps} from "./Input";
import {IconX} from "@tabler/icons-react";
import {Button} from "../button/Button";
import {clearInputElement} from "./Input.utils";


export interface TextAreaInputProps extends Omit<InputProps<string | null>, "wrapperComponent" | "type"> {
    //defaults to false
    clearable?: boolean
    onClear?: (event: React.MouseEvent<HTMLButtonElement>) => void
}

export const TextAreaInput: React.FC<TextAreaInputProps> = (props) => {

    const {
        ref,
        clearable = false,
        right,
        ...rest
    } = props

    const inputRef = React.useRef<HTMLInputElement>(null)
    React.useImperativeHandle(ref, () => inputRef.current!)

    const toClearable = (event: React.MouseEvent<HTMLButtonElement>) => {
        clearInputElement(inputRef.current)
        if (props.onClear) props.onClear(event)
    }

    const rightAction = [right]
    clearable && rightAction.push(<Button variant={"none"} onClick={(event) => toClearable(event)}><IconX size={13}/></Button>)

    const rightActions = rightAction.filter(Boolean)


    return <Input
        right={rightActions.length > 0 ? rightActions : undefined}
        type={"textarea"}
        ref={inputRef}
        {...rest}
    />

}
