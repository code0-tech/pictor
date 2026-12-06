import React from "react";
import {Input, InputProps} from "./Input";
import {IconMinus, IconPlus} from "@tabler/icons-react";
import {Button} from "../button/Button";
import {ButtonGroup} from "../button-group/ButtonGroup";


interface NumberInputProps extends Omit<InputProps<string | null>, "wrapperComponent" | "type" | "left" | "right" | "leftType" | "rightType"> {

}

export const NumberInput: React.FC<NumberInputProps> = (props) => {

    const {
        ref,
        step = 1,
        ...rest
    } = props

    const inputRef = React.useRef<HTMLInputElement>(null)
    React.useImperativeHandle(ref, () => inputRef.current!)

    const countUp = () => {
        if (inputRef.current) {
            if (!inputRef.current.value) inputRef.current.value = "0"
            inputRef.current.value = (Number.parseInt(inputRef.current.value) + (step as number)).toString()
        }
    }

    const countDown = () => {
        if (inputRef.current) {
            if (!inputRef.current.value) inputRef.current.value = "0"
            inputRef.current.value = (Number.parseInt(inputRef.current.value) - (step as number)).toString()
        }
    }

    return <Input
        className={"number-input"}
        right={<ButtonGroup color={"primary"}>
            <Button tabIndex={-1} color={"secondary"} paddingSize={"xxs"} onClick={countUp}><IconPlus size={13}/></Button>
        </ButtonGroup>}
        left={<ButtonGroup color={"primary"}>
            <Button tabIndex={-1} color={"secondary"} paddingSize={"xxs"} onClick={countDown}><IconMinus size={13}/></Button>
        </ButtonGroup>}
        leftType={"action"}
        type={"number"}
        ref={inputRef}
        {...rest}
    />

}