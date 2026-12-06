import React from "react";
import {Input, InputProps} from "./Input";


interface SwitchInputProps extends Omit<InputProps<boolean | null>, "wrapperComponent" | "type" | "left" | "leftType"> {

}

export const SwitchInput: React.FC<SwitchInputProps> = (props) => {

    const {
        ref,
        value,
        initialValue,
        ...rest
    } = props


    return <Input
        wrapperComponent={{
            className: "switch-input"
        }}
        type={"checkbox"}
        right={null}
        left={null}
        ref={ref}
        value={value}
        {...(!!initialValue ? {defaultChecked: true} : {})}
        {...rest}
    />

}