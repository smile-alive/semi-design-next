/**
 * `smart` alignment of a virtual list row: scroll the least when the row is within one viewport of the current
 * position, otherwise center it. `atStart` and `atEnd` are the scroll offsets that align the row to the start and end.
 */
export function resolveSmartAlign({ offset, viewport, atStart, atEnd }: { offset: number; viewport: number; atStart: number; atEnd: number }): 'auto' | 'center' {
    return offset >= atEnd - viewport && offset <= atStart + viewport ? 'auto' : 'center';
}
