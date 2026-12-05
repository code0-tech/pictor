import {Meta} from "@storybook/react-vite";
import React from "react";
import {Badge} from "./Badge";
import {Button} from "../button/Button";
import {IconGitBranch} from "@tabler/icons-react";
import {Colors as BadgeVariants, hashToColor} from "../../utils";

const meta: Meta = {
    title: "Badge",
    component: Badge
}

export const Variants = () => {
    return <>

        {
            BadgeVariants.map(value => {
                return <Badge style={{marginRight: ".5rem"}} color={value}>
                    {value}
                </Badge>
            })
        }

    </>
}

export const CustomColors = () => {
    const colors = [
        hashToColor("gid://sagittarius/Flow/1"),
        hashToColor("gid://sagittarius/Flow/2"),
        hashToColor("gid://sagittarius/Flow/3"),
        "#29BF12",
        "rgb(255, 120, 0)",
    ]

    return <>
        {
            colors.map(value => {
                return <Badge key={value} style={{marginRight: ".5rem"}} color={value}>
                    {value}
                </Badge>
            })
        }
    </>
}

export const ButtonExample = () => {
    return <Button color={"primary"}>
        <IconGitBranch size={16}/>
        Merge Branch
        <Badge style={{marginLeft: ".5rem"}} color={"secondary"}>
            Badge
        </Badge>
    </Button>
}

export default meta