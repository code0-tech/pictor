"use client"

import React from "react";
import {Checkbox, CheckboxIndicator, CheckboxProps, CheckedState} from "@radix-ui/react-checkbox"
import {InputProps} from "./Input";
import {InputLabel} from "./InputLabel";
import {InputDescription} from "./InputDescription";
import {mergeComponentProps} from "../../utils";
import {InputMessage} from "./InputMessage";
import "./Input.style.scss"
import {IconCheck, IconMinus} from "@tabler/icons-react";

export type CheckboxInputProps =
    Omit<InputProps<CheckedState>, "wrapperComponent" | "type" | "left" | "right" | "leftType" | "rightType" | "ref">
    & Omit<CheckboxProps, 'defaultChecked' | 'value' | 'defaultValue'>
    // the rendered Radix checkbox is a <button>
    & React.RefAttributes<HTMLButtonElement>

export const CheckboxInput: React.FC<CheckboxInputProps> = (props) => {

    const {
        title,
        description,
        formValidation = {
            valid: true,
            notValidMessage: null,
            setValue: (value: CheckedState) => undefined,
        },
        // form values are kept in local state; Radix' own `value` is the submit value
        value: _value,
        initialValue: _initialValue,
        defaultValue: _defaultValue,
        ...rest
    } = props

    const [checked, setChecked] = React.useState<CheckedState>(props.initialValue ?? "indeterminate");

    React.useEffect(() => {
        formValidation.setValue?.(checked)
    }, [checked])

    return <>
        {!!title ? <InputLabel children={title}/> : null}
        {!!description ? <InputDescription children={description}/> : null}

        <div {...mergeComponentProps(`input ${!formValidation?.valid ? "input--not-valid" : ""} checkbox-input`, {})}
             onClick={() => setChecked(prevState => !prevState)}>

            <Checkbox checked={checked}
                      defaultChecked={checked} {...mergeComponentProps("checkbox-input__button", rest)}>
                <CheckboxIndicator className={"checkbox-input__indicator"}>
                    {checked === "indeterminate" && <IconMinus size={16}/>}
                    {checked === true && <IconCheck size={16}/>}
                </CheckboxIndicator>
            </Checkbox>

            <div className={"input__right input__right--action"}>
                {props.label}
            </div>
        </div>

        {!formValidation?.valid && formValidation?.notValidMessage ?
            <InputMessage children={formValidation.notValidMessage}/> : null}

    </>
}