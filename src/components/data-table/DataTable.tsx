"use client"

import React from "react";
import "./DataTable.style.scss"
import {Component, mergeComponentProps} from "../../utils";
import {Flex} from "../flex/Flex";
import {DataTableHeader} from "./DataTableHeader";
import {DataTablePaginationContext} from "./DataTablePagination";

export type DataTableFilterOperator = "isOneOf" | "isNotOneOf"

export interface DataTableFilterProps {
    [key: string]: {
        operator: DataTableFilterOperator
        value: string | string[]
    }
}

export interface DataTableSortProps {
    [key: string]: 'asc' | 'desc' | undefined
}

export type DataTableRowRenderer<T> = (item: T, index: number) => React.ReactNode

export interface DataTableProps<T> extends Omit<Component<HTMLTableElement>, 'data' | 'children' | 'onSelect'> {
    data: Array<T>
    sort?: DataTableSortProps
    filter?: DataTableFilterProps
    limit?: number
    //when enabled the table splits its rows into pages of `limit` (default 10) and creates the pagination context
    pagination?: boolean
    loading?: boolean
    loadingComponent?: React.ReactNode
    emptyComponent?: React.ReactNode
    onSelect?: (item: T | undefined) => void
    //the row renderer (function child) plus an optional <DataTableHeader/> and any pagination controls, e.g. <DataTablePagination/>, to render below the table
    children?: DataTableRowRenderer<T> | React.ReactNode | Array<DataTableRowRenderer<T> | React.ReactNode>
}

const getNestedValue = (obj: any, path: string): any => {
    return path.split('.').reduce((acc, part) => {
        if (acc === null || acc === undefined) return undefined;

        if (Array.isArray(acc)) {
            return acc.map(item => item?.[part]).filter(val => val !== undefined);
        }

        return acc[part];
    }, obj);
};


export const DataTable = <T, >(props: DataTableProps<T>) => {

    const {
        data,
        sort,
        filter,
        limit,
        pagination,
        loading,
        loadingComponent,
        emptyComponent,
        onSelect,
        children,
        ...rest
    } = props

    const [page, setPage] = React.useState(0)

    // children may hold the row renderer (a function), an optional <DataTableHeader/> and pagination controls (elements)
    const childArray: Array<DataTableRowRenderer<T> | React.ReactNode> = Array.isArray(children) ? children : [children]
    const renderRow = childArray.find((child): child is DataTableRowRenderer<T> => typeof child === "function")
    const headerNode = childArray.find((child) => React.isValidElement(child) && child.type === DataTableHeader) as React.ReactNode

    const footerNodes = childArray.filter((child) => typeof child !== "function" && child !== headerNode
        && child !== null && child !== undefined && typeof child !== "boolean") as React.ReactNode[]

    const filteredData = data.filter(item => {
        return Object.entries(filter || {}).every(([key, {operator, value}]) => {

            const itemValue = getNestedValue(item, key);
            const itemValues: unknown[] = Array.isArray(itemValue) ? itemValue : [itemValue]
            const filterValues: unknown[] = Array.isArray(value) ? value : [value]
            const isOneOf = filterValues.some(val => itemValues.includes(val))

            if (operator === "isOneOf") return isOneOf
            if (operator === "isNotOneOf") return !isOneOf

            return false

        })
    })

    const sortedData = React.useMemo(() => {
        if (!sort) return filteredData

        return [...filteredData].sort((a, b) => {
            for (const [key, direction] of Object.entries(sort)) {
                const aValue = getNestedValue(a, key);
                const bValue = getNestedValue(b, key);

                if (aValue < bValue) return direction === 'asc' ? -1 : 1;
                if (aValue > bValue) return direction === 'asc' ? 1 : -1;
            }
            return 0;
        })
    }, [filteredData, sort])

    const pageSize = typeof limit === "number" ? limit : 10
    const pageCount = pagination ? Math.max(1, Math.ceil(sortedData.length / pageSize)) : 1
    // clamp: filtering/sorting can shrink the data below the current page
    const currentPage = Math.min(page, pageCount - 1)

    React.useEffect(() => {
        if (page !== currentPage) setPage(currentPage)
    }, [page, currentPage])

    const visibleData = pagination
        ? sortedData.slice(currentPage * pageSize, currentPage * pageSize + pageSize)
        : typeof limit === "number" ? sortedData.slice(0, limit) : sortedData

    const selectable = !!onSelect
    
    const [selectedItem, setSelectedItem] = React.useState<T | undefined>(undefined)
    const selectedIndex = selectable ? visibleData.indexOf(selectedItem as T) : -1

    const selectItem = (item: T | undefined) => {
        setSelectedItem(item)
        onSelect?.(item)
    }

    const handleRowKeyDown = (event: React.KeyboardEvent<HTMLTableRowElement>, item: T) => {
        if (event.target !== event.currentTarget) return

        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault()
            selectItem(item)
            return
        }

        const row = event.currentTarget
        const target = event.key === "ArrowDown" ? row.nextElementSibling
            : event.key === "ArrowUp" ? row.previousElementSibling
                : event.key === "Home" ? row.parentElement?.firstElementChild
                    : event.key === "End" ? row.parentElement?.lastElementChild
                        : undefined

        if (target === undefined) return
        event.preventDefault()
        if (target instanceof HTMLElement && target.hasAttribute("tabindex")) target.focus()
    }

    // @ts-ignore
    const table = <table {...mergeComponentProps("data-table", {...(selectable ? {role: "grid"} : {}), ...rest})}>
        {headerNode}
        <tbody>
        {visibleData.map((item, i) => {
            if (!selectable) return <tr key={i} className={"data-table__row"}>
                {renderRow?.(item, i)}
            </tr>

            const isSelected = i === selectedIndex
            // roving tabindex: only one row is in the tab order, arrow keys move between rows
            const inTabOrder = selectedIndex === -1 ? i === 0 : isSelected

            return <tr key={i}
                       className={"data-table__row data-table__row--selectable"}
                       tabIndex={inTabOrder ? 0 : -1}
                       aria-selected={isSelected}
                       onClick={() => selectItem(item)}
                       onKeyDown={event => handleRowKeyDown(event, item)}>
                {renderRow?.(item, i)}
            </tr>
        })}
        {sortedData.length === 0 && !loading && emptyComponent ? (
            <tr className={"data-table__row"} onClick={() => selectItem(undefined)}>
                {emptyComponent}
            </tr>
        ) : null}
        </tbody>
    </table>

    const withFooter = <Flex style={{flexDirection: "column", gap: "0.5rem"}}>
        {table}
        {footerNodes.map((node, i) => <React.Fragment key={i}>{node}</React.Fragment>)}
    </Flex>

    // Without footer content the table is returned bare, so the markup of a plain
    // table stays exactly as before.
    if (!pagination) return footerNodes.length ? withFooter : table

    // DataTable owns the pagination state and provides the context that the controls
    // (e.g. a <DataTablePagination/> placed as a child) read from.
    return <DataTablePaginationContext.Provider value={{page: currentPage, pageCount, setPage}}>
        {withFooter}
    </DataTablePaginationContext.Provider>
}