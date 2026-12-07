"use client"

import React, {isValidElement} from "react"
import {createPortal} from "react-dom"
import {Component, hashToColor, mergeComponentProps, useIsApplePlatform} from "../../utils"
import {ValidationProps} from "../form"
import CodeMirror, {
    Decoration,
    DecorationSet,
    EditorView,
    Extension,
    keymap,
    Prec,
    RangeSetBuilder,
    ViewPlugin,
    ViewUpdate,
    WidgetType
} from "@uiw/react-codemirror"
import {json, jsonParseLinter} from "@codemirror/lang-json"
import {StreamLanguage, syntaxTree, type TagStyle} from "@codemirror/language"
import {Diagnostic, linter} from "@codemirror/lint"
import prettier from "prettier/standalone"
import parserBabel from "prettier/plugins/babel"
import parserEstree from "prettier/plugins/estree"
import {createTheme} from "@uiw/codemirror-themes"
import {getStyleTags, tags as t} from "@lezer/highlight"
import "./Editor.styles.scss"
import {Badge} from "../badge/Badge";
import {
    IconAlertSquareRounded,
    IconAlertTriangle,
    IconArrowBarToRight,
    IconCornerDownLeft,
    IconExclamationCircle,
    IconInfoCircle,
    IconSpace
} from "@tabler/icons-react";
import {Text} from "../text/Text";
import {Flex} from "../flex/Flex";
import {Tooltip, TooltipArrow, TooltipContent, TooltipPortal, TooltipTrigger} from "../tooltip/Tooltip";
import {ScrollArea, ScrollAreaScrollbar, ScrollAreaThumb, ScrollAreaViewport} from "../scroll-area/ScrollArea";
import {
    acceptCompletion,
    autocompletion,
    CompletionContext,
    CompletionResult,
    startCompletion
} from "@codemirror/autocomplete";
import type {BasicSetupOptions} from "@uiw/codemirror-extensions-basic-setup";

export type EditorTokenizer = (content: string) => string | null

export interface EditorRendererProps {
    content: string
}

export interface EditorTokenHighlights {
    [tokenName: string]: (props: EditorRendererProps) => React.ReactNode
}

export interface EditorProps extends Omit<Component<HTMLDivElement>, 'onChange' | 'defaultValue' | 'value'>, ValidationProps<any> {
    language?: 'json' | StreamLanguage<unknown>
    tokenizer?: EditorTokenizer
    tokenHighlights?: EditorTokenHighlights
    suggestions?: (context: CompletionContext) => CompletionResult | React.ReactNode | null
    customSuggestionComponent?: boolean
    onChange?: (value: any) => void
    extensions?: Extension[]
    disabled?: boolean
    readonly?: boolean
    showTooltips?: boolean
    showValidation?: boolean,
    formatter?: (value: string) => Promise<string>
    basicSetup?: BasicSetupOptions
    tokenStyles?: TagStyle[]
}

class ReactAnchorWidget extends WidgetType {
    constructor(public type: string, public rawValue: string) {
        super()
    }

    toDOM() {
        const span = document.createElement("span")
        span.className = "cm-react-anchor"
        span.dataset.type = this.type
        span.dataset.value = this.rawValue
        span.contentEditable = "false"

        span.style.pointerEvents = "none"

        span.style.verticalAlign = "middle"
        span.style.display = "inline-block"
        return span
    }

    ignoreEvent() {
        return true
    }

    eq(other: ReactAnchorWidget) {
        return other.type === this.type && other.rawValue === this.rawValue
    }
}


// Helper function to check if value is a ReactNode
const isReactNode = (value: unknown): value is React.ReactNode => {
    return isValidElement(value) || typeof value === 'string' || typeof value === 'number' || Array.isArray(value);
}

export const Editor: React.FC<EditorProps> = (props) => {
    const isApplePlatform = useIsApplePlatform()
    const {
        language,
        tokenizer,
        tokenHighlights,
        tokenStyles = [],
        suggestions,
        onChange,
        extensions = [],
        formatter,
        initialValue,
        formValidation,
        disabled,
        showTooltips = true,
        showValidation = true,
        readonly,
        basicSetup,
        customSuggestionComponent = false,
        ...rest
    } = props

    const [formatted, setFormatted] = React.useState<string>()
    const ref = React.useRef<HTMLDivElement>(null)
    const [anchors, setAnchors] = React.useState<Map<HTMLElement, { type: string, value: string }>>(new Map())
    const [diagnostics, setDiagnostics] = React.useState<readonly Diagnostic[]>([])
    const [selection, setSelection] = React.useState<{ from: number, to: number } | null>(null)
    const [customSuggestion, setCustomSuggestion] = React.useState<{
        component: React.ReactNode;
        position: { top: number; left: number };
    } | null>(null)
    const containerRef = React.useRef<HTMLDivElement>(null)

    React.useEffect(() => {
        (async () => {
            try {
                const pretty = formatter ? await formatter(initialValue) : language === "json" ? await prettier.format(JSON.stringify(initialValue), {
                    parser: "json",
                    plugins: [parserBabel, parserEstree],
                    printWidth: 1
                }) : initialValue
                setFormatted(pretty)
            } catch (e) {
                setFormatted(language == "json" ? JSON.stringify(initialValue) : initialValue)
            }
        })()
    }, [])

    const internalExtensions = React.useMemo(() => {
        const internExtensions: Extension[] = [...extensions]

        if (suggestions) {
            // Wrapper function to handle both CompletionResult and ReactNode
            const suggestionWrapper = (context: CompletionContext): CompletionResult | null => {
                const result = suggestions(context)

                // Check if result is a ReactNode
                if (result && isReactNode(result)) {
                    // Get cursor coordinates
                    const coords = context.view?.coordsAtPos(context.pos)

                    if (coords) {
                        setCustomSuggestion({
                            component: result,
                            position: {
                                top: coords.bottom,
                                left: coords.left
                            }
                        })
                    }

                    // Return null to prevent standard autocomplete
                    return null
                }

                // Clear custom suggestion if CompletionResult is returned
                setCustomSuggestion(null)

                // Return CompletionResult or null
                return result as CompletionResult | null
            }

            internExtensions.push(autocompletion({...(customSuggestionComponent ? {override: [suggestionWrapper]} : {override: [(context: CompletionContext) => suggestions(context) as CompletionResult | null]})}))
            internExtensions.push(Prec.highest(keymap.of([{key: "Tab", run: acceptCompletion}])))

            // Add ArrowUp/ArrowDown handlers for custom suggestion component
            if (customSuggestionComponent) {
                internExtensions.push(Prec.highest(keymap.of([
                    {
                        key: "ArrowUp",
                        run: (view) => {
                            if (!customSuggestion) {
                                startCompletion(view)
                                return true
                            }
                            return true
                        }
                    },
                    {
                        key: "ArrowDown",
                        run: (view) => {
                            if (!customSuggestion) {
                                startCompletion(view)
                                return true
                            }
                            ref?.current?.querySelector<HTMLElement>('[tabindex]')?.focus()
                            return true
                        }
                    }
                ])))
            }
        }

        if (language === "json") {
            internExtensions.push(json())
            internExtensions.push(linter(jsonParseLinter(), {
                markerFilter: (diagnosticsArray) => {
                    setDiagnostics(diagnosticsArray)
                    return []
                }
            }))
        } else if (language) {
            internExtensions.push(language)
        }

        const badgePlugin = ViewPlugin.fromClass(class {
            decorations: DecorationSet

            constructor(view: EditorView) {
                this.decorations = this.build(view)
            }

            update(update: ViewUpdate) {
                if (update.docChanged || update.viewportChanged) {
                    this.decorations = this.build(update.view)
                }
            }

            build(view: EditorView) {
                const builder = new RangeSetBuilder<Decoration>()
                const renderKeys = Object.keys(tokenHighlights || {})

                syntaxTree(view.state).iterate({
                    enter: (node) => {

                        const rawText = view.state.doc.sliceString(node.from, node.to)

                        if (rawText.includes('\n')) return

                        const userTag = tokenizer?.(rawText)
                        const tags = getStyleTags(node)?.tags.map(tag => "name" in tag ? tag.name : undefined)

                        const foundKey = renderKeys.find(key => {
                            return tags?.includes(key)
                        })

                        if (foundKey && !userTag) {
                            const renderFn = tokenHighlights?.[foundKey]({content: rawText})
                            if (!!renderFn) {
                                builder.add(node.from, node.to, Decoration.replace({
                                    widget: new ReactAnchorWidget(foundKey, rawText),
                                    point: true
                                }))
                            }
                        } else if (userTag) {
                            builder.add(node.from, node.to, Decoration.replace({
                                widget: new ReactAnchorWidget(userTag, rawText),
                                point: true
                            }))
                        }
                    }
                })
                return builder.finish()
            }
        }, {decorations: v => v.decorations})

        internExtensions.push(badgePlugin)

        internExtensions.push(EditorView.atomicRanges.of(view => {
            return view.plugin(badgePlugin)?.decorations || Decoration.none
        }))

        return internExtensions
    }, [ref])


    const handleUpdate = React.useCallback((viewUpdate: ViewUpdate) => {
        if (viewUpdate.docChanged || viewUpdate.viewportChanged || viewUpdate.selectionSet) {

            if (viewUpdate.view) {
                const {from, to} = viewUpdate.state?.selection?.main ?? {from: 0, to: 0}

                let nodeCount = 0;
                syntaxTree(viewUpdate.state).iterate({
                    from: from,
                    to: to,
                    enter: (node) => {
                        if (node.from >= from && node.to <= to) {
                            nodeCount++;
                        }
                    }
                })

                if (viewUpdate.selectionSet && nodeCount < 2) {
                    if (from === to && from !== selection?.from) {
                        setCustomSuggestion(null)
                    } else if (from === to && from === selection?.from && from != 0) {
                        setCustomSuggestion(prevState => prevState)
                    } else if (from === to && from === selection?.from && from == 0) {
                        setCustomSuggestion(null)
                    }
                    startCompletion(viewUpdate.view)
                } else if (viewUpdate.selectionSet && nodeCount >= 2) {
                    setCustomSuggestion(null)
                }
                setSelection({from, to})
            } else if (viewUpdate.selectionSet) {
                setCustomSuggestion(null)
                startCompletion(viewUpdate.view)
            }


            const foundNodes = containerRef.current?.querySelectorAll<HTMLElement>('.cm-react-anchor')
            const newAnchors = new Map()

            foundNodes?.forEach((node) => {
                newAnchors.set(node, {
                    type: node.dataset.type,
                    value: node.dataset.value
                })
            })

            setAnchors(newAnchors)
        }
    }, [selection])

    const myTheme = React.useMemo(
        () => createTheme({
            theme: 'light',
            settings: {
                background: 'transparent',
                backgroundImage: '',
                foreground: 'rgba(255,255,255, 0.75)',
                caret: 'gray',
                selection: 'rgba(112,179,255,0.25)',
                selectionMatch: 'rgba(112,179,255,0.1)',
                fontSize: "0.8rem",
                gutterBackground: 'transparent',
                gutterForeground: 'rgba(255,255,255, 0.5)',
                gutterBorder: 'transparent',
                gutterActiveForeground: 'rgba(255,255,255, 1)',
                lineHighlight: 'rgba(255,255,255, 0.1)',
            },
            styles: [
                {tag: t.squareBracket, color: hashToColor("squareBracket")},
                {tag: t.bracket, color: hashToColor("bracket")},
                {tag: t.string, color: hashToColor("Text")},
                {tag: t.bool, color: hashToColor("Boolean")},
                {tag: t.number, color: hashToColor("Number")},
                ...tokenStyles
            ]
        }),
        [tokenStyles]
    )

    return (
        <ScrollArea h={"100%"} type={"scroll"}>
            {showValidation && (
                <div className={"editor__diagnostics"}>
                    <Flex style={{gap: "0.35rem", textWrap: "nowrap"}} align={"center"}>
                        {diagnostics.filter(d => d.severity == "error").length > 0 ? (
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Badge color={"red"}>
                                        <IconExclamationCircle size={13}/>
                                        <Text>{diagnostics.filter(d => d.severity == "error").length}</Text>
                                    </Badge>
                                </TooltipTrigger>
                                <TooltipPortal>
                                    <TooltipContent side={"bottom"}>
                                        <TooltipArrow/>
                                        {diagnostics.filter(d => d.severity == "error").map(d => {
                                            return <Text size={"xs"} key={d.message}>{d.message}</Text>
                                        })}
                                    </TooltipContent>
                                </TooltipPortal>
                            </Tooltip>
                        ) : null}
                        {diagnostics.filter(d => d.severity == "warning").length > 0 ? (
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Badge color={"orange"}>
                                        <IconAlertTriangle size={13}/>
                                        <Text>{diagnostics.filter(d => d.severity == "warning").length}</Text>
                                    </Badge>
                                </TooltipTrigger>
                                <TooltipPortal>
                                    <TooltipContent side={"bottom"}>
                                        <TooltipArrow/>
                                        {diagnostics.filter(d => d.severity == "warning").map(d => {
                                            return <Text size={"xs"} key={d.message}>{d.message}</Text>
                                        })}
                                    </TooltipContent>
                                </TooltipPortal>
                            </Tooltip>
                        ) : null}
                        {diagnostics.filter(d => d.severity == "info").length > 0 ? (
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Badge color={"#9ca3af"}>
                                        <IconAlertSquareRounded size={13}/>
                                        <Text>{diagnostics.filter(d => d.severity == "info").length}</Text>
                                    </Badge>
                                </TooltipTrigger>
                                <TooltipPortal>
                                    <TooltipContent side={"bottom"}>
                                        <TooltipArrow/>
                                        {diagnostics.filter(d => d.severity == "info").map(d => {
                                            return <Text size={"xs"} key={d.message}>{d.message}</Text>
                                        })}
                                    </TooltipContent>
                                </TooltipPortal>
                            </Tooltip>
                        ) : null}
                        {diagnostics.filter(d => d.severity == "hint").length > 0 ? (
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Badge color={"#3b82f6"}>
                                        <IconInfoCircle size={13}/>
                                        <Text>{diagnostics.filter(d => d.severity == "hint").length}</Text>
                                    </Badge>
                                </TooltipTrigger>
                                <TooltipPortal>
                                    <TooltipContent side={"bottom"}>
                                        <TooltipArrow/>
                                        {diagnostics.filter(d => d.severity == "hint").map(d => {
                                            return <Text size={"xs"} key={d.message}>{d.message}</Text>
                                        })}
                                    </TooltipContent>
                                </TooltipPortal>
                            </Tooltip>
                        ) : null}
                    </Flex>
                </div>

            )}
            {showTooltips && (
                <div className={"editor__tools"}>
                    <Flex style={{gap: "0.35rem", textWrap: "nowrap"}} align={"center"}>
                        <Flex style={{gap: "0.35rem"}} align={"center"}>
                            <Badge color={"secondary"} border>
                                <Text>{isApplePlatform ? "⌃" : "strg"}</Text>
                                <Text>+</Text>
                                <IconSpace size={13}/>
                            </Badge>
                            <Text>to show</Text>
                        </Flex>
                        <Text>and</Text>
                        <Flex style={{gap: "0.35rem"}} align={"center"}>
                            <Badge color={"secondary"} border>
                                <IconArrowBarToRight size={13}/>
                                <Text>or</Text>
                                <IconCornerDownLeft size={13}/>
                            </Badge>
                            <Text>to select</Text>
                        </Flex>
                        <Text>suggestions</Text>
                    </Flex>
                </div>
            )}
            <ScrollAreaViewport asChild>
                <div ref={containerRef} {...mergeComponentProps(`editor`, rest)}>
                    <CodeMirror
                        width="100%"
                        height="100%"
                        value={formatted}
                        theme={myTheme}
                        readOnly={disabled || readonly}
                        editable={!disabled}
                        extensions={internalExtensions}
                        aria-disabled={disabled}
                        className={"editor__control"}
                        onChange={(val) => {
                            setFormatted(val)
                            if (language === "json") {
                                try {
                                    const json = JSON.parse(val)
                                    onChange?.(json)
                                    formValidation?.setValue?.(json)
                                } catch (e) {
                                }
                            } else {
                                onChange?.(val)
                            }
                        }}
                        onUpdate={handleUpdate}
                        basicSetup={basicSetup}
                    />


                    {tokenHighlights && Array.from(anchors.entries()).map(([anchor, data]) => {
                        const renderFn = tokenHighlights[data.type]
                        if (!renderFn) return null

                        return createPortal(
                            <div key={anchor.outerHTML + data.value} style={{display: 'contents'}}>
                                {renderFn({content: data.value})}
                            </div>,
                            anchor
                        )
                    })}

                    {customSuggestion && createPortal(
                        <div key={customSuggestion.position.top + '-' + customSuggestion.position.left} ref={ref}
                             style={{
                                 position: 'fixed',
                                 top: customSuggestion.position.top,
                                 left: customSuggestion.position.left,
                                 zIndex: 9999,
                             }}
                        >
                            {customSuggestion.component}
                        </div>,
                        document.body
                    )}

                </div>
            </ScrollAreaViewport>
            <ScrollAreaScrollbar orientation={"vertical"}>
                <ScrollAreaThumb/>
            </ScrollAreaScrollbar>
            <ScrollAreaScrollbar orientation={"horizontal"}>
                <ScrollAreaThumb/>
            </ScrollAreaScrollbar>
        </ScrollArea>
    )
}
