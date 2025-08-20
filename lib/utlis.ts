export function cn(...classes: string[]){
    return classes.filter(Boolean).join(' ')
}

export function validateRequired(value: string | string[]): Boolean {
    if (Array.isArray(value)) return value.length > 0 
    return value.trim().length > 0
}