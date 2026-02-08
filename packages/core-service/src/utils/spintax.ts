export function parseSpintax(text: string): string {
    const spintaxRegex = /\{([^{}]+)\}/g;

    let result = text;
    let match;

    while ((match = spintaxRegex.exec(result)) !== null) {
        const options = match[1].split('|');
        const randomIndex = Math.floor(Math.random() * options.length);
        const chosenOption = options[randomIndex];

        result = result.replace(match[0], chosenOption);
        // Reset regex index to start search from beginning of modified string
        spintaxRegex.lastIndex = 0;
    }

    return result;
}

export function sanitizeJID(number: string): string {
    let cleaned = number.replace(/\D/g, '');

    // UAE number conversion logic: 05X -> 9715X
    if (cleaned.startsWith('05')) {
        cleaned = '971' + cleaned.substring(1);
    }

    // Ensure it doesn't have a '+' prefix as we're building JID
    return `${cleaned}@s.whatsapp.net`;
}

export const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
