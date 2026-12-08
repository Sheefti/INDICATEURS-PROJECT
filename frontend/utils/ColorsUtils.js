export const generateDistinctColors = (numColors) => {
    const colors = [];
    const step = 360 / numColors;
    for (let i = 0; i < numColors; i++) {
        const hue = (i * step) % 360;
        const saturation = 70 + Math.floor(Math.random() * 21) - 10;
        const lightness = 50 + Math.floor(Math.random() * 21) - 10;
        const hexColor = hslToHex(hue, saturation, lightness);
        colors.push(hexColor);
    }

    return colors;
}

export const generateRedToGreenGradient = (numColors) => {
    const colors = [];
    // On limite la plage de hue entre 0° (rouge) et 120° (vert)
    const startHue = 0;   // Rouge
    const endHue = 120;   // Vert
    const step = (endHue - startHue) / (numColors - 1);
    for (let i = 0; i < numColors; i++) {
        const hue = startHue + (i * step);
        // Saturation et lumière fixes pour un dégradé uniforme
        const saturation = 100;
        const lightness = 50;
        const hexColor = hslToHex(hue, saturation, lightness);
        colors.push(hexColor);
    }

    return colors;
};

export const generateBackgroundRedToGreenGradient = (numColors) => {
    const colors = [];
    // On limite la plage de hue entre 0° (rouge) et 120° (vert)
    const startHue = 0;   // Rouge
    const endHue = 120;   // Vert
    const step = (endHue - startHue) / (numColors - 1);
    for (let i = 0; i < numColors; i++) {
        const hue = startHue + (i * step);
        // Saturation et lumière fixes pour un dégradé uniforme
        const saturation = 100;
        const lightness = 70;
        const hexColor = hslToHex(hue, saturation, lightness);
        colors.push(hexColor);
    }

    return colors;
};

export const generateDistinctBackgroundColors = (numColors) => {
    const colors = [];
    const step = 360 / numColors;
    for (let i = 0; i < numColors; i++) {
        const hue = (i * step) % 360;
        const saturation = 70 + Math.floor(Math.random() * 21) - 10;
        const lightness = 70 + Math.floor(Math.random() * 21) - 10;
        const hexColor = hslToHex(hue, saturation, lightness);
        colors.push(hexColor);
    }

    return colors;
}

function hslToHex(h, s, l) {
    h /= 360;
    s /= 100;
    l /= 100;

    let r, g, b;
    if (s === 0) {
        r = g = b = l; // achromatic
    } else {
        const hue2rgb = (p, q, t) => {
            if (t < 0) t += 1;
            if (t > 1) t -= 1;
            if (t < 1/6) return p + (q - p) * 6 * t;
            if (t < 1/2) return q;
            if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
            return p;
        };
        const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
        const p = 2 * l - q;
        r = hue2rgb(p, q, h + 1/3);
        g = hue2rgb(p, q, h);
        b = hue2rgb(p, q, h - 1/3);
    }

    const toHex = x => {
        const hex = Math.round(x * 255).toString(16);
        return hex.length === 1 ? '0' + hex : hex;
    };
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}