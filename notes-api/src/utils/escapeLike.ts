export const escapeLike = (str: string): string => {
    return str.replace(/[\\%_]/g, '\\$&')
}